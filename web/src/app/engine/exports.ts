/** Port of api/Blueprint.Api/Export/{SqlSchemaExporter,OpenApiExporter,MermaidExporter,ExportBundleBuilder}.cs */

import { Blueprint, EndpointSpec, EntitySpec, PropertySpec } from '../models/blueprint.model';
import { resource, table } from './naming';

export function slug(document: Blueprint): string {
  return `blueprint-${document.id.slice(0, 8)}`;
}

function formatUtc(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
  );
}

function mapSqlType(type: string): string {
  switch (type.replace(/\?+$/, '')) {
    case 'Guid':
    case 'string':
      return 'TEXT';
    case 'int':
    case 'long':
    case 'bool':
      return 'INTEGER';
    case 'decimal':
    case 'double':
    case 'float':
      return 'REAL';
    case 'DateTime':
    case 'DateTimeOffset':
    case 'DateOnly':
    case 'TimeSpan':
      return 'TEXT';
    default:
      return 'TEXT';
  }
}

/** جداول الـ database كـ CREATE TABLE statements. */
export function buildSqlSchema(document: Blueprint): string {
  const lines: string[] = [];
  lines.push(`-- Blueprint: ${document.title}`);
  lines.push(`-- Project type: ${document.projectTypeLabel} | Scale: ${document.scaleLabel}`);
  lines.push(`-- Generated: ${formatUtc(document.createdAt)} UTC`);
  lines.push('-- Dialect: SQLite (نفس الـ entities تشتغل على SQL Server بتغيير الـ types فقط)');
  lines.push('PRAGMA foreign_keys = ON;');
  lines.push('');

  const entityNames = new Set(document.entities.map(entity => entity.name.toLowerCase()));

  for (const entity of document.entities) {
    const tableName = table(entity.name);
    const bodyLines: string[] = [];

    for (const property of entity.properties) {
      let column = '';
      if (property.note && property.note.trim().length > 0) {
        column += `    -- ${property.note}\n`;
      }

      column += `    "${property.name}" ${mapSqlType(property.type)}`;
      if (property.isKey) {
        column += ' NOT NULL PRIMARY KEY';
      } else {
        column += property.required && !property.type.endsWith('?') ? ' NOT NULL' : ' NULL';
      }

      bodyLines.push(column);
    }

    const foreignKeys: { column: string; constraint: string }[] = [];
    for (const relationship of entity.relationships.filter(
      item => (item.kind === 'many-to-one' || item.kind === 'one-to-one') && entityNames.has(item.target.toLowerCase())
    )) {
      const column = entity.properties.find(
        property => property.name.toLowerCase() === `${relationship.target}Id`.toLowerCase()
      );

      if (!column) {
        continue;
      }

      const targetTable = table(relationship.target);
      foreignKeys.push({
        column: column.name,
        constraint:
          `    CONSTRAINT "FK_${tableName}_${targetTable}_${column.name}" FOREIGN KEY ("${column.name}") ` +
          `REFERENCES "${targetTable}" ("Id") ON DELETE SET NULL`
      });
    }

    bodyLines.push(...foreignKeys.map(foreignKey => foreignKey.constraint));

    lines.push(`-- ${entity.description} (module: ${entity.moduleName})`);
    lines.push(`CREATE TABLE "${tableName}" (`);
    lines.push(bodyLines.join(',\n'));
    lines.push(');');

    for (const foreignKey of foreignKeys) {
      lines.push(`CREATE INDEX "IX_${tableName}_${foreignKey.column}" ON "${tableName}" ("${foreignKey.column}");`);
    }

    lines.push('');
  }

  return lines.join('\n').replace(/\s+$/, '') + '\n';
}

type Json = Record<string, unknown>;

function camelCase(value: string): string {
  return value.length === 0 ? value : value.charAt(0).toLowerCase() + value.slice(1);
}

function ref(schemaName: string): Json {
  return { $ref: `#/components/schemas/${schemaName}` };
}

function jsonContent(schema: unknown): Json {
  return { 'application/json': { schema } };
}

function problemResponse(description: string): Json {
  return { description, content: jsonContent({ type: 'object' }) };
}

function propertySchema(property: PropertySpec): Json {
  let schema: Json;
  switch (property.type.replace(/\?+$/, '')) {
    case 'Guid':
      schema = { type: 'string', format: 'uuid' };
      break;
    case 'int':
      schema = { type: 'integer', format: 'int32' };
      break;
    case 'long':
      schema = { type: 'integer', format: 'int64' };
      break;
    case 'decimal':
    case 'double':
    case 'float':
      schema = { type: 'number' };
      break;
    case 'bool':
      schema = { type: 'boolean' };
      break;
    case 'DateTime':
    case 'DateTimeOffset':
      schema = { type: 'string', format: 'date-time' };
      break;
    case 'DateOnly':
      schema = { type: 'string', format: 'date' };
      break;
    default:
      schema = { type: 'string' };
  }

  if (property.note && property.note.trim().length > 0) {
    schema['description'] = property.note;
  }

  if (property.type.endsWith('?')) {
    schema['nullable'] = true;
  }

  return schema;
}

function buildSchema(entity: EntitySpec): Json {
  const properties: Json = {};
  for (const property of entity.properties) {
    properties[camelCase(property.name)] = propertySchema(property);
  }

  return {
    type: 'object',
    description: entity.description,
    properties,
    required: entity.properties
      .filter(property => property.required && !property.type.endsWith('?') && !property.isKey)
      .map(property => camelCase(property.name))
  };
}

function operationId(endpoint: EndpointSpec): string {
  const path = endpoint.path
    .replace(/\/api\//gi, '')
    .replace(/\{id\}/gi, 'by-id')
    .replace(/\//g, '-')
    .replace(/\{/g, '-')
    .replace(/\}/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');

  return `${endpoint.method.toLowerCase()}-${path}`;
}

function findEntity(path: string, resourceToEntity: Map<string, EntitySpec>): EntitySpec | null {
  const segments = path.replace(/^\/+/, '').split('/');
  if (segments.length < 2 || segments[0].toLowerCase() !== 'api') {
    return null;
  }

  return resourceToEntity.get(segments[1].toLowerCase()) ?? null;
}

function buildResponses(endpoint: EndpointSpec, entity: EntitySpec | null): Json {
  const responses: Json = {};
  const hasId = endpoint.path.toLowerCase().includes('{id}');

  switch (endpoint.method) {
    case 'POST':
      responses['201'] = {
        description: 'تم الإنشاء',
        content: jsonContent(entity ? ref(entity.name) : { type: 'object' })
      };
      break;
    case 'DELETE':
      responses['204'] = { description: 'تم الحذف' };
      break;
    case 'GET':
      if (hasId) {
        responses['200'] = {
          description: 'العنصر المطلوب',
          content: jsonContent(entity ? ref(entity.name) : { type: 'object' })
        };
        responses['404'] = problemResponse('مش موجود');
      } else {
        responses['200'] = {
          description: 'قائمة العناصر',
          content: jsonContent({
            type: 'array',
            items: entity ? ref(entity.name) : { type: 'object' }
          })
        };
      }
      break;
    default:
      responses['200'] = {
        description: 'تم التنفيذ',
        content: jsonContent(entity ? ref(entity.name) : { type: 'object' })
      };
      break;
  }

  responses['400'] = problemResponse('البيانات المرسلة غير صحيحة');
  if (endpoint.authRequired) {
    responses['401'] = problemResponse('مش مصرح');
  }

  return responses;
}

function buildOperation(endpoint: EndpointSpec, entity: EntitySpec | null): Json {
  const operation: Json = {
    tags: [endpoint.moduleName],
    summary: endpoint.summary,
    operationId: operationId(endpoint),
    security: endpoint.authRequired ? [{ bearerAuth: [] }] : [],
    responses: buildResponses(endpoint, entity)
  };

  if (endpoint.path.toLowerCase().includes('{id}')) {
    operation['parameters'] = [
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' }
      }
    ];
  }

  if ((endpoint.method === 'POST' || endpoint.method === 'PUT' || endpoint.method === 'PATCH') && entity) {
    operation['requestBody'] = {
      required: true,
      content: jsonContent(ref(entity.name))
    };
  }

  return operation;
}

/** OpenAPI 3.0 spec لكل الـ endpoints. */
export function buildOpenApi(document: Blueprint): string {
  const resourceToEntity = new Map<string, EntitySpec>();
  for (const entity of document.entities) {
    const key = resource(entity.name).toLowerCase();
    if (!resourceToEntity.has(key)) {
      resourceToEntity.set(key, entity);
    }
  }

  const paths: Json = {};
  for (const endpoint of document.endpoints) {
    const existing = paths[endpoint.path];
    const operations = (existing as Json | undefined) ?? {};
    operations[endpoint.method.toLowerCase()] = buildOperation(endpoint, findEntity(endpoint.path, resourceToEntity));
    paths[endpoint.path] = operations;
  }

  const schemas: Json = {};
  for (const entity of document.entities) {
    schemas[entity.name] = buildSchema(entity);
  }

  const root = {
    openapi: '3.0.3',
    info: {
      title: document.title,
      description: `OpenAPI spec متولد من Blueprint. ${document.projectTypeLabel} — ${document.scaleLabel}.`,
      version: '1.0.0'
    },
    servers: [{ url: 'http://localhost:5080', description: 'Local development' }],
    tags: document.modules.map(module => ({ name: module.name, description: module.purpose })),
    paths,
    components: {
      schemas,
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      }
    }
  };

  return JSON.stringify(root, null, 2);
}

export function buildMermaidArchitecture(document: Blueprint): string {
  return `%% Architecture diagram — ${document.title}\n${document.diagrams.architecture}\n`;
}

export function buildMermaidErd(document: Blueprint): string {
  return `%% Entity relationship diagram — ${document.title}\n${document.diagrams.entityRelationship}\n`;
}

function buildReadme(document: Blueprint): string {
  return [
    `Blueprint: ${document.title}`,
    `النوع: ${document.projectTypeLabel} | الحجم: ${document.scaleLabel}`,
    `اتولد في: ${formatUtc(document.createdAt)} UTC`,
    '',
    'الملفات:',
    '- *-schema.sql        : جداول الـ database بكل الـ keys والعلاقات (SQLite dialect).',
    '- *-openapi.json      : OpenAPI 3.0 spec لكل الـ endpoints المقترحة.',
    '- *-architecture.mmd  : كود Mermaid للـ architecture diagram.',
    '- *-erd.mmd           : كود Mermaid للـ entity relationship diagram.',
    '',
    'إزاي تستخدمهم:',
    '1. الـ SQL: افتح SQLite أو حوّله لـ SQL Server وشغّله، أو استخدمه كمرجع وأنت بتكتب الـ entities في .NET.',
    '2. الـ OpenAPI: ارفعه على https://editor.swagger.io أو استخدمه لتوليد client.',
    '3. الـ Mermaid: الصقه في https://mermaid.live أو في أي markdown viewer بيدعم Mermaid.',
    ''
  ].join('\n');
}

/** كل الملفات اللي بتتحط في الـ zip. */
export function bundleFiles(document: Blueprint): { name: string; content: string }[] {
  const prefix = slug(document);
  return [
    { name: `${prefix}-schema.sql`, content: buildSqlSchema(document) },
    { name: `${prefix}-openapi.json`, content: buildOpenApi(document) },
    { name: `${prefix}-architecture.mmd`, content: buildMermaidArchitecture(document) },
    { name: `${prefix}-erd.mmd`, content: buildMermaidErd(document) },
    { name: 'README.txt', content: buildReadme(document) }
  ];
}
