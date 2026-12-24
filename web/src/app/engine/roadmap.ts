/** Port of api/Blueprint.Api/Generation/RoadmapBuilder.cs */

import { EntitySpec, EndpointSpec, ModuleSpec, RoadmapPhase } from '../models/blueprint.model';
import { AUDIT_KEY, NOTIFICATIONS_KEY, REPORTING_KEY } from './platform';

export function buildRoadmap(
  modules: ModuleSpec[],
  entities: EntitySpec[],
  endpoints: EndpointSpec[],
  scaleKey: string
): RoadmapPhase[] {
  const domainModules = modules.filter(module => module.layer === 'domain');
  const platformKeys = new Set(modules.filter(module => module.layer === 'platform').map(module => module.key));

  const [foundationWeeks, domainWeeks, closeWeeks] =
    scaleKey === 'large' ? [2, 5, 2] : scaleKey === 'small' ? [1, 2, 1] : [2, 3, 2];

  const phases: RoadmapPhase[] = [];

  phases.push({
    order: 1,
    title: 'الأساس التقني (Foundation)',
    titleEn: 'Foundation',
    durationWeeks: foundationWeeks,
    goals: [
      'تجهيز solution .NET 8 Web API + مشروع Angular، وربطهم بـ environment واحد',
      'تصميم الـ database وتوليد أول migration بـ EF Core',
      'تنفيذ module `Identity & Access` (تسجيل، دخول، أدوار)',
      'CI بيبني ويشغل الاختبارات على كل push'
    ],
    deliverables: ['API شغال على /swagger', 'database متولدة من الـ entities', 'pipeline أخضر']
  });

  const chunks = splitIntoChunks(domainModules, domainModules.length <= 2 ? 1 : 2);
  for (let index = 0; index < chunks.length; index++) {
    const chunk = chunks[index];
    const chunkEntityCount = entities.filter(entity => chunk.some(module => module.key === entity.moduleKey)).length;
    const chunkEndpointCount = endpoints.filter(endpoint => chunk.some(module => module.key === endpoint.moduleKey)).length;

    phases.push({
      order: phases.length + 1,
      title: chunks.length === 1 ? 'الـ Domain Modules' : `الـ Domain Modules — الجزء ${index + 1}`,
      titleEn: 'Domain Modules',
      durationWeeks: chunks.length === 1 ? domainWeeks : Math.max(1, Math.ceil(domainWeeks / 2)),
      goals: chunk.map(module => `تنفيذ module \`${module.name}\` (${module.nameAr}): ${module.purpose}`),
      deliverables: [
        `${chunkEntityCount} entities بـ EF Core configurations`,
        `${chunkEndpointCount} endpoints متغطية باختبارات`,
        'CRUD كامل + validation لكل module'
      ]
    });
  }

  const crossCutting: string[] = [];
  if (platformKeys.has(NOTIFICATIONS_KEY)) {
    crossCutting.push('module `Notifications` مربوط بأحداث الـ domain (events)');
  }

  if (platformKeys.has(REPORTING_KEY)) {
    crossCutting.push('module `Reporting & Analytics` بيقرأ من الـ domain modules');
  }

  if (platformKeys.has(AUDIT_KEY)) {
    crossCutting.push('module `Audit & Logging` بيسجل كل تغيير');
  }

  phases.push({
    order: phases.length + 1,
    title: 'الـ Cross-cutting والـ Integrations',
    titleEn: 'Cross-cutting',
    durationWeeks: Math.max(1, closeWeeks - 1),
    goals: crossCutting.length > 0 ? crossCutting : ['تحسين الأداء وإضافة الـ logging'],
    deliverables: [
      'events داخلية بين الـ modules',
      'إشعارات شغالة على الأحداث الأساسية',
      'تقارير أولية (لو موجودة في الـ blueprint)'
    ]
  });

  phases.push({
    order: phases.length + 1,
    title: 'التجهيز للنشر (Hardening & Release)',
    titleEn: 'Release',
    durationWeeks: 1,
    goals: [
      'تغطية اختبارات معقولة للـ endpoints الأساسية',
      'Docker + docker-compose وتجربة deploy كامل',
      'مراجعة الـ validation والـ error handling والـ logs',
      'README و Swagger جاهزين لحد تاني يشتغل على المشروع'
    ],
    deliverables: [
      'image للـ API و image للـ frontend',
      'environment variables موثقة',
      'نسخة منشورة على سيرفر تجريبي'
    ]
  });

  return phases;
}

function splitIntoChunks(modules: ModuleSpec[], chunkCount: number): ModuleSpec[][] {
  if (modules.length === 0) {
    return [[]];
  }

  if (chunkCount <= 1) {
    return [modules];
  }

  const size = Math.ceil(modules.length / chunkCount);
  const chunks: ModuleSpec[][] = [];
  modules.forEach((module, index) => {
    const bucket = Math.floor(index / size);
    if (!chunks[bucket]) {
      chunks[bucket] = [];
    }

    chunks[bucket].push(module);
  });

  return chunks;
}
