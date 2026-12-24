/** Port of api/Blueprint.Api/Generation/RuleBasedBlueprintGenerator.cs */

import {
  DependencySpec,
  EndpointSpec,
  EntitySpec,
  GenerateBlueprintRequest,
  ModuleSpec
} from '../models/blueprint.model';
import { PACKS } from './catalog';
import { ArchetypePack, EntityTemplate, ModuleTemplate } from './types';
import {
  AUDIT_KEY,
  IDENTITY_KEY,
  NOTIFICATIONS_KEY,
  REPORTING_KEY,
  auditModule,
  identityModule,
  notificationsModule,
  platformEndpoints,
  reportingModule,
  resolveScale
} from './platform';
import { resource } from './naming';
import { assemble } from './assembler';

export const GENERATOR_KEY = 'rule-based';

/**
 * المحرك الافتراضي: بيقرأ الوصف، يختار نوع المشروع بالكلمات المفتاحية،
 * ويبني الـ blueprint من كتالوج القوالب — كله جوه المتصفح.
 */
export function generateBlueprint(request: GenerateBlueprintRequest): ReturnType<typeof assemble> {
  const description = (request.description ?? '').trim();
  if (description.length < 15) {
    throw new Error('الوصف لازم يكون بين 15 و 4000 حرف.');
  }

  if (description.length > 4000) {
    throw new Error('الوصف لازم يكون بين 15 و 4000 حرف.');
  }

  const title = (request.title ?? '').trim();
  if (title.length > 120) {
    throw new Error('الاسم أطول من 120 حرف.');
  }

  const normalized: GenerateBlueprintRequest = {
    description,
    projectType: request.projectType,
    scale: request.scale,
    title: title.length > 0 ? title : undefined
  };

  const pack = selectPack(normalized);
  const scale = resolveScale(normalized.scale);

  const modules: ModuleSpec[] = [];
  for (const template of pack.modules) {
    modules.push(toModule(template));
  }

  modules.push(identityModule());
  modules.push(notificationsModule());

  const entities = pack.entities.map(template => toEntity(template, modules));

  if (scale.key !== 'small' || entities.length >= 6) {
    modules.push(reportingModule());
  }

  if (scale.key === 'large') {
    modules.push(auditModule());
  }

  const endpoints = buildEndpoints(pack, modules);
  const dependencies = buildDependencies(pack, modules);

  return assemble(normalized, pack, pack.label, scale, modules, entities, endpoints, dependencies, defaultAssumptions());
}

export function selectPack(request: GenerateBlueprintRequest): ArchetypePack {
  const requested = (request.projectType ?? '').trim().toLowerCase();
  if (requested.length > 0 && requested !== 'auto') {
    const chosen = PACKS.find(pack => pack.key.toLowerCase() === requested);
    if (chosen) {
      return chosen;
    }
  }

  const text = request.description.toLowerCase();
  let best = PACKS.find(pack => pack.key === 'generic') ?? PACKS[0];
  let bestScore = 0;

  for (const pack of PACKS) {
    const score = pack.keywords.reduce((total, keyword) => total + countOccurrences(text, keyword.toLowerCase()), 0);
    if (score > bestScore) {
      bestScore = score;
      best = pack;
    }
  }

  return best;
}

function countOccurrences(text: string, keyword: string): number {
  if (!keyword) {
    return 0;
  }

  let count = 0;
  let index = 0;
  while ((index = text.indexOf(keyword, index)) >= 0) {
    count++;
    index += keyword.length;
  }

  return count;
}

function toModule(template: ModuleTemplate): ModuleSpec {
  return {
    key: template.key,
    name: template.name,
    nameAr: template.nameAr,
    layer: template.layer,
    purpose: template.purpose,
    responsibilities: [...template.responsibilities]
  };
}

function toEntity(template: EntityTemplate, modules: ModuleSpec[]): EntitySpec {
  const module = modules.find(item => item.key === template.moduleKey);
  return {
    name: template.name,
    moduleKey: template.moduleKey,
    moduleName: module ? module.name : template.moduleKey,
    description: template.description,
    properties: template.properties.map(property => ({
      name: property.name,
      type: property.type,
      note: property.note,
      isKey: property.isKey,
      required: property.required
    })),
    relationships: template.relationships.map(relationship => ({
      kind: relationship.kind,
      target: relationship.target,
      description: relationship.description
    }))
  };
}

function buildEndpoints(pack: ArchetypePack, modules: ModuleSpec[]): EndpointSpec[] {
  const names = new Map(modules.map(module => [module.key.toLowerCase(), module.name]));
  const endpoints: EndpointSpec[] = [];

  for (const template of pack.entities.filter(entity => entity.isAggregate)) {
    const path = resource(template.name);
    const moduleName = names.get(template.moduleKey.toLowerCase()) ?? template.moduleKey;

    endpoints.push({
      moduleKey: template.moduleKey,
      moduleName,
      method: 'GET',
      path: `/api/${path}`,
      summary: `عرض قائمة ${template.name} مع pagination وفلترة`,
      authRequired: false
    });
    endpoints.push({
      moduleKey: template.moduleKey,
      moduleName,
      method: 'GET',
      path: `/api/${path}/{id}`,
      summary: `عرض ${template.name} واحد بالـ Id`,
      authRequired: false
    });
    endpoints.push({
      moduleKey: template.moduleKey,
      moduleName,
      method: 'POST',
      path: `/api/${path}`,
      summary: `إنشاء ${template.name} جديد`,
      authRequired: true
    });
    endpoints.push({
      moduleKey: template.moduleKey,
      moduleName,
      method: 'PUT',
      path: `/api/${path}/{id}`,
      summary: `تعديل بيانات ${template.name}`,
      authRequired: true
    });
    endpoints.push({
      moduleKey: template.moduleKey,
      moduleName,
      method: 'DELETE',
      path: `/api/${path}/{id}`,
      summary: `حذف ${template.name}`,
      authRequired: true
    });
  }

  for (const extra of pack.extraEndpoints) {
    endpoints.push({
      moduleKey: extra.moduleKey,
      moduleName: names.get(extra.moduleKey.toLowerCase()) ?? extra.moduleKey,
      method: extra.method,
      path: extra.path,
      summary: extra.summary,
      authRequired: extra.authRequired
    });
  }

  const presentKeys = new Set(modules.map(module => module.key.toLowerCase()));
  for (const endpoint of platformEndpoints()) {
    if (presentKeys.has(endpoint.moduleKey.toLowerCase())) {
      endpoints.push(endpoint);
    }
  }

  return endpoints;
}

function buildDependencies(pack: ArchetypePack, modules: ModuleSpec[]): DependencySpec[] {
  const names = new Map(modules.map(module => [module.key.toLowerCase(), module.name]));
  const dependencies: DependencySpec[] = [];

  const add = (from: string, to: string, kind: string, reason: string): void => {
    if (from.toLowerCase() === to.toLowerCase()) {
      return;
    }

    if (!names.has(from.toLowerCase()) || !names.has(to.toLowerCase())) {
      return;
    }

    if (dependencies.some(item => item.fromKey === from && item.toKey === to)) {
      return;
    }

    dependencies.push({
      fromKey: from,
      from: names.get(from.toLowerCase()) as string,
      toKey: to,
      to: names.get(to.toLowerCase()) as string,
      kind,
      reason
    });
  };

  for (const template of pack.dependencies) {
    add(template.from, template.to, template.kind, template.reason);
  }

  const domainKeys = pack.modules.map(module => module.key);
  for (const key of domainKeys) {
    add(key, IDENTITY_KEY, 'sync', 'أي عملية محتاجة تتأكد من المستخدم وصلاحياته الأول');
    add(key, NOTIFICATIONS_KEY, 'event', 'نشر event عشان الإشعارات توصل للمستخدم');
  }

  if (names.has(REPORTING_KEY.toLowerCase())) {
    for (const key of domainKeys) {
      add(REPORTING_KEY, key, 'read-model', 'التقارير بتقرأ من بيانات الـ module');
    }
  }

  if (names.has(AUDIT_KEY.toLowerCase())) {
    for (const key of domainKeys) {
      add(key, AUDIT_KEY, 'event', 'تسجيل كل تغيير مهم في الـ audit log');
    }
  }

  return dependencies;
}

function defaultAssumptions(): string[] {
  return [
    'الـ blueprint مبني على تحليل كلمات الوصف + القوالب الجاهزة لكل نوع مشروع، مش على تحليل عميق للنطاق. راجع كل module قبل التنفيذ.',
    'الـ IDs من نوع Guid، والـ API بيرجع JSON، والمصادقة بـ JWT Bearer.',
    'الـ database المقترحة SQLite في التطوير، ونفس الـ entities تشتغل على SQL Server بدون تغيير.',
    'كل GET بيرجع list مفترض فيه pagination وفلترة، والتفاصيل الدقيقة بتتحدد وقت التنفيذ.'
  ];
}
