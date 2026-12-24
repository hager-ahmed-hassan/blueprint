/** Port of api/Blueprint.Api/Generation/GapAnalyzer.cs */

import { DependencySpec, EntitySpec, GapFinding, ModuleSpec } from '../models/blueprint.model';
import { GenerateBlueprintRequest } from '../models/blueprint.model';
import { REPORTING_KEY, resolveScale } from './platform';

const AUTH_KEYWORDS = ['تسجيل الدخول', 'دخول', 'login', 'auth', 'صلاحيات', 'permission', 'roles', 'أدوار', 'jwt', 'حساب'];
const PAYMENT_KEYWORDS = ['دفع', 'payment', 'pay', 'فوري', 'فيزا', 'visa', 'checkout', 'عربون', 'محفظة', 'wallet', 'استرجاع', 'refund'];
const SEARCH_KEYWORDS = ['بحث', 'فلترة', 'filter', 'search', 'ترتيب', 'sort', 'pagination'];
const REPORTING_KEYWORDS = ['تقرير', 'تقارير', 'dashboard', 'report', 'analytics', 'إحصائيات', 'احصائيات'];

function containsAny(text: string, keywords: string[]): boolean {
  return keywords.some(keyword => text.includes(keyword));
}

export function analyzeGaps(
  request: GenerateBlueprintRequest,
  modules: ModuleSpec[],
  entities: EntitySpec[],
  dependencies: DependencySpec[],
  scaleKey: string
): GapFinding[] {
  const gaps: GapFinding[] = [];
  const text = request.description.toLowerCase();
  const entityNames = new Set(entities.map(entity => entity.name.toLowerCase()));
  const moduleByKey = new Map(modules.map(module => [module.key.toLowerCase(), module]));
  const trimmedLength = request.description.trim().length;

  if (trimmedLength < 120) {
    gaps.push({
      severity: 'high',
      title: 'الوصف قصير، والـ blueprint مبني على استنتاجات',
      detail:
        `الوصف اللي اتكتب ${trimmedLength} حرف. الـ modules والـ entities اتولدت من نوع المشروع وأقل تفاصيل متاحة، ` +
        'فلازم تراجع كل module قبل التنفيذ وتضيف اللي ناقص (مين المستخدمين؟ إيه أهم سيناريو؟).',
      relatedTo: 'الوصف'
    });
  }

  if (!containsAny(text, AUTH_KEYWORDS)) {
    gaps.push({
      severity: 'high',
      title: 'مفيش أي ذكر لتسجيل الدخول أو الصلاحيات',
      detail:
        'الوصف مبيقولش مين المستخدمين ولا إيه صلاحياتهم، لكن اتضاف module `Identity & Access` كافتراضي. ' +
        'لو النظام مش محتاج تسجيل دخول (أداة داخلية مثلاً)، امسح الـ module ده من الـ roadmap.',
      relatedTo: 'Identity & Access'
    });
  }

  const hasPaymentsModule = modules.some(module => module.key === 'payments');
  if (hasPaymentsModule && !containsAny(text, PAYMENT_KEYWORDS)) {
    gaps.push({
      severity: 'medium',
      title: 'module المدفوعات موجود من غير تفاصيل عن الدفع',
      detail:
        'فيه module `Payments` في الخريطة، بس الوصف مبيقولش بوابة الدفع إيه، ولا لو فيه عربون أو دفع كامل، ولا سياسة الاسترجاع. ' +
        'دي قرارات بتأثر على الـ endpoints والـ webhooks.',
      relatedTo: 'Payments'
    });
  }

  for (const entity of entities.filter(item => item.relationships.length === 0).slice(0, 3)) {
    const moduleName = moduleByKey.get(entity.moduleKey.toLowerCase())?.name ?? entity.moduleKey;
    gaps.push({
      severity: 'medium',
      title: `Entity \`${entity.name}\` مش مربوط بأي entity تاني`,
      detail:
        `\`${entity.name}\` موجود في module \`${moduleName}\` لكن مالوش أي relationship. ` +
        'يا إما ناقص foreign key لجدول تاني، يا إما هو جدول مرجعي مستقل ومش محتاج علاقة (وقتها الملاحظة دي مش مشكلة).',
      relatedTo: entity.name
    });
  }

  const emptyModules = modules
    .filter(module => module.layer === 'domain' && entities.every(entity => entity.moduleKey !== module.key))
    .slice(0, 2);
  for (const module of emptyModules) {
    gaps.push({
      severity: 'low',
      title: `Module \`${module.name}\` مالوش أي entities`,
      detail:
        `الـ module ده موجود في الخريطة (${module.purpose}) لكن مفيش entity متولدة جواه، ` +
        'فمش واضح هيخزن إيه. ممكن يكون module منطقي بس (زي Search)، أو محتاج entities ناقصة.',
      relatedTo: module.name
    });
  }

  if (entities.length >= 4 && !containsAny(text, SEARCH_KEYWORDS)) {
    gaps.push({
      severity: 'low',
      title: 'مفيش بحث أو فلترة في الوصف',
      detail:
        `مع ${entities.length} entities، أي شاشة list هتحتاج search وفلترة وpagination. ` +
        'الـ GET endpoints اتولدت بـ pagination افتراضي، لكن معايير الفلترة لكل entity لسه محتاجة تتحدد.',
      relatedTo: 'Endpoints'
    });
  }

  const hasReporting = modules.some(module => module.key === REPORTING_KEY);
  if (!hasReporting && scaleKey !== 'small') {
    gaps.push({
      severity: 'low',
      title: 'مفيش تقارير في الـ blueprint',
      detail:
        `حجم المشروع ${resolveScale(scaleKey).label} وعدد الـ entities ${entities.length}، ` +
        'والأغلب إن صاحب المشروع هيحتاج شاشة تقارير. ضيف module `Reporting & Analytics` لو محتاجها.',
      relatedTo: 'Reporting'
    });
  }

  if (containsAny(text, REPORTING_KEYWORDS) && !hasReporting) {
    gaps.push({
      severity: 'high',
      title: 'الوصف بيطلب تقارير والـ blueprint مفيهاش module تقارير',
      detail:
        'الوصف فيه ذكر لتقارير أو إحصائيات، لكن الـ blueprint اتولد من غير module `Reporting & Analytics`. ' +
        'ده تعارض بين الطلب والنتيجة ولازم يتصلح.',
      relatedTo: 'Reporting'
    });
  }

  for (const entity of entities) {
    for (const relationship of entity.relationships.filter(item => !entityNames.has(item.target.toLowerCase()))) {
      gaps.push({
        severity: 'high',
        title: `Relationship من \`${entity.name}\` لـ \`${relationship.target}\` من غير entity`,
        detail:
          `الـ relationship معرّفة في الـ blueprint لكن \`${relationship.target}\` مش موجود في قائمة الـ entities. ` +
          'ده gap في التوليد نفسه ولازم يتصلح قبل ما الكود يتكتب.',
        relatedTo: entity.name
      });
    }
  }

  for (const entity of entities) {
    for (const relationship of entity.relationships.filter(item => entityNames.has(item.target.toLowerCase()))) {
      const target = entities.find(item => item.name.toLowerCase() === relationship.target.toLowerCase());
      if (!target || target.moduleKey === entity.moduleKey) {
        continue;
      }

      const hasDependency = dependencies.some(
        dependency =>
          (dependency.fromKey === entity.moduleKey && dependency.toKey === target.moduleKey) ||
          (dependency.fromKey === target.moduleKey && dependency.toKey === entity.moduleKey)
      );

      if (!hasDependency) {
        gaps.push({
          severity: 'medium',
          title: `علاقة بين \`${entity.name}\` و\`${target.name}\` من غير dependency بين الـ modules`,
          detail:
            `\`${entity.name}\` في module \`${entity.moduleKey}\` و\`${target.name}\` في module \`${target.moduleKey}\`، ` +
            'فيه relationship بينهم بس مفيش dependency مسجلة بين الـ modules. يا إما الـ dependency ناقصة، ' +
            'يا إما العلاقة المفروض تكون event مش foreign key مباشر.',
          relatedTo: `${entity.name} / ${target.name}`
        });
      }
    }
  }

  const seen = new Set<string>();
  const unique: GapFinding[] = [];
  for (const gap of gaps) {
    if (seen.has(gap.title)) {
      continue;
    }

    seen.add(gap.title);
    unique.push(gap);
  }

  const rank = (severity: string) => (severity === 'high' ? 0 : severity === 'medium' ? 1 : 2);
  return unique.sort((left, right) => rank(left.severity) - rank(right.severity)).slice(0, 10);
}
