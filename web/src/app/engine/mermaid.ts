/** Port of api/Blueprint.Api/Generation/MermaidBuilder.cs */

import { Blueprint } from '../models/blueprint.model';
import { identifier } from './naming';
import { REPORTING_KEY } from './platform';

function nodeId(key: string): string {
  return `M_${identifier(key)}`;
}

function entityId(name: string): string {
  return identifier(name).toUpperCase();
}

export function buildArchitecture(document: Blueprint): string {
  const lines: string[] = [];
  lines.push('flowchart TD');
  lines.push('    classDef client fill:#1e3a8a,stroke:#60a5fa,color:#f8fafc');
  lines.push('    classDef api fill:#0f766e,stroke:#2dd4bf,color:#f8fafc');
  lines.push('    classDef domain fill:#4338ca,stroke:#a5b4fc,color:#f8fafc');
  lines.push('    classDef platform fill:#9a3412,stroke:#fb923c,color:#f8fafc');
  lines.push('    classDef data fill:#334155,stroke:#94a3b8,color:#f8fafc');
  lines.push('');

  lines.push('    subgraph CLIENT["Client"]');
  lines.push('        SPA["Angular SPA"]');
  lines.push('    end');
  lines.push('');
  lines.push('    subgraph API["API Layer"]');
  lines.push('        REST["ASP.NET Core Web API"]');
  lines.push('        AUTH["JWT Bearer"]');
  lines.push('    end');
  lines.push('');

  const domainModules = document.modules.filter(module => module.layer === 'domain');
  const platformModules = document.modules.filter(module => module.layer !== 'domain');

  lines.push('    subgraph DOMAIN["Domain Modules"]');
  for (const module of domainModules) {
    lines.push(`        ${nodeId(module.key)}["${module.name}"]`);
  }

  lines.push('    end');
  lines.push('');

  if (platformModules.length > 0) {
    lines.push('    subgraph PLATFORM["Cross-cutting"]');
    for (const module of platformModules) {
      lines.push(`        ${nodeId(module.key)}["${module.name}"]`);
    }

    lines.push('    end');
    lines.push('');
  }

  lines.push('    subgraph DATA["Data"]');
  lines.push('        DB[("SQLite + EF Core")]');
  lines.push('    end');
  lines.push('');

  lines.push('    SPA --> REST');
  lines.push('    REST --> AUTH');
  for (const module of domainModules) {
    lines.push(`    REST --> ${nodeId(module.key)}`);
  }

  if (platformModules.some(module => module.key === REPORTING_KEY)) {
    lines.push(`    REST --> ${nodeId(REPORTING_KEY)}`);
  }

  const domainKeys = new Set(domainModules.map(module => module.key));
  for (const dependency of document.dependencies.filter(
    item => domainKeys.has(item.fromKey) && domainKeys.has(item.toKey)
  )) {
    const arrow = dependency.kind === 'event' ? '-.->' : dependency.kind === 'read-model' ? '==>' : '-->';
    lines.push(`    ${nodeId(dependency.fromKey)} ${arrow}|${dependency.kind}| ${nodeId(dependency.toKey)}`);
  }

  if (domainModules.length > 0) {
    lines.push('    DOMAIN -.-> DB');
  }

  lines.push('');
  lines.push('    class SPA client');
  lines.push('    class REST,AUTH api');
  lines.push('    class DB data');
  if (domainModules.length > 0) {
    lines.push(`    class ${domainModules.map(module => nodeId(module.key)).join(',')} domain`);
  }

  if (platformModules.length > 0) {
    lines.push(`    class ${platformModules.map(module => nodeId(module.key)).join(',')} platform`);
  }

  return lines.join('\n').replace(/\s+$/, '');
}

export function buildEntityRelationship(document: Blueprint): string {
  const lines: string[] = [];
  lines.push('erDiagram');
  const entityNames = new Set(document.entities.map(entity => entity.name.toLowerCase()));
  const emitted = new Set<string>();

  for (const entity of document.entities) {
    for (const relationship of entity.relationships) {
      if (!entityNames.has(relationship.target.toLowerCase())) {
        continue;
      }

      const from = entityId(entity.name);
      const to = entityId(relationship.target);
      const key = `${from}|${to}|${relationship.kind}`;
      if (emitted.has(key)) {
        continue;
      }

      emitted.add(key);

      const arrow =
        relationship.kind === 'many-to-one'
          ? '}o--||'
          : relationship.kind === 'one-to-one'
            ? '||--||'
            : relationship.kind === 'many-to-many'
              ? '}o--o{'
              : '||--o{';

      const label =
        relationship.kind === 'many-to-one'
          ? 'تابع لـ'
          : relationship.kind === 'one-to-one'
            ? 'واحد لواحد'
            : relationship.kind === 'many-to-many'
              ? 'متعدد'
              : 'له';

      lines.push(`    ${from} ${arrow} ${to} : "${label}"`);
    }
  }

  return lines.join('\n').replace(/\s+$/, '');
}
