/**
 * توليد اسم المشروع من وصف المستخدم.
 * الهدف: الاسم يطلع من كلامه هو (اسم النشاط + نوع التطبيق)، مش اسم عام.
 */

interface ActivityRule {
  test: RegExp;
  phrase: string;
}

interface AppTypeRule {
  test: RegExp;
  label: string;
}

/** تطبيع بسيط للعربي: نشيل التشكيل والتطويل ونوحّد الألف/الياء/التاء المربوطة. */
export function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();
}

const APP_TYPES: AppTypeRule[] = [
  { test: /(لوحه تحكم|لوحة تحكم|dashboard)/, label: 'لوحة تحكم' },
  { test: /(متجر|شوب|shop|store)/, label: 'متجر' },
  { test: /(منصه|platform)/, label: 'منصة' },
  { test: /(موقع|ويب سايت|website|web site)/, label: 'موقع' },
  { test: /(تطبيق|ابليكيشن|app)/, label: 'تطبيق' },
  { test: /(نظام|system)/, label: 'نظام' }
];

/** الأنشطة المعروفة — الأكثر تخصيصًا الأول. */
const ACTIVITIES: ActivityRule[] = [
  { test: /(جيم|جيم|رياضه|تمارين|تمرين|لياقه|فتنس|fitness|gym|workout)/, phrase: 'متابعة تمارين الجيم' },
  { test: /(عياده|عيادات|مرضي|طبيب|اطباء|clinic|patient|doctor)/, phrase: 'إدارة عيادة' },
  { test: /(صيدليه|ادويه|pharmacy)/, phrase: 'إدارة صيدلية' },
  { test: /(مدرسه|مدارس|طلاب|طالب|تعليم|كورس|كورسات|school|student|course)/, phrase: 'إدارة مدرسة' },
  { test: /(مطعم|مطاعم|اكل|وجبات|restaurant|food)/, phrase: 'طلبات مطعم' },
  { test: /(فندق|فنادق|حجز غرف|hotel)/, phrase: 'حجوزات فندقية' },
  { test: /(عقار|عقارات|شقق|real estate|property)/, phrase: 'إدارة عقارات' },
  { test: /(فواتير|محاسبه|ماليه|invoice|accounting)/, phrase: 'إدارة فواتير' },
  { test: /(موظفين|توظيف|موارد بشريه|hr|employee)/, phrase: 'إدارة موظفين' },
  { test: /(توصيل|شحن|دليفري|delivery|shipping)/, phrase: 'إدارة توصيل' },
  { test: /(مشاريع|مقاولات|مهام|tasks|project)/, phrase: 'إدارة مشاريع' },
  { test: /(مخزون|مخزن|جرد|inventory|stock)/, phrase: 'إدارة مخزون' },
  { test: /(مزرعه|زراعه|محاصيل|farm)/, phrase: 'إدارة مزرعة' },
  { test: /(سياحه|رحلات|trip|travel)/, phrase: 'تنظيم رحلات' },
  { test: /(متجر|بيع|شراء|منتجات|طلبات|ecommerce|e-commerce|shop)/, phrase: 'متجر إلكتروني' }
];

/** أفعال الغرض: "لمتابعة …" / "لإدارة …" — بنستخدمها لو النشاط مش في الجدول. */
const PURPOSE_VERBS: { test: RegExp; label: string }[] = [
  { test: /^متابعه$/, label: 'متابعة' },
  { test: /^اداره$/, label: 'إدارة' },
  { test: /^تنظيم$/, label: 'تنظيم' },
  { test: /^تتبع$/, label: 'تتبع' },
  { test: /^تسجيل$/, label: 'تسجيل' },
  { test: /^حجز$/, label: 'حجز' },
  { test: /^بيع$/, label: 'بيع' },
  { test: /^شراء$/, label: 'شراء' },
  { test: /^تعلم$/, label: 'تعلم' },
  { test: /^تدريب$/, label: 'تدريب' },
  { test: /^ارشفه$/, label: 'أرشفة' }
];

const PURPOSE_PATTERN = /ل(متابعة|متابعه|إدارة|اداره|تنظيم|تتبع|تسجيل|حجز|بيع|شراء|تعلم|تدريب|أرشفة|ارشفه)\s+([^:،.؛\n!؟]{3,60})/;

const STOP_WORDS = new Set([
  'من', 'في', 'على', 'عن', 'مع', 'الي', 'عشان', 'بحيث', 'و', 'او', 'ثم', 'كل', 'ده', 'دي',
  'الصغير', 'صغير', 'بسيط', 'بسيطه', 'جدا', 'كمان', 'برضو'
]);

export function buildProjectTitle(description: string, projectTypeLabel: string): string {
  const text = normalizeArabic(description ?? '').trim();
  const appType = APP_TYPES.find(rule => rule.test.test(text))?.label ?? 'تطبيق';

  if (text.length === 0) {
    return projectTypeLabel;
  }

  // بنختار النشاط اللي كلمته بتيجي الأول في الوصف (مش أول سطر في الجدول)،
  // عشان "متجر إلكتروني … دفع وشحن" يطلع متجر مش توصيل.
  const activity = pickActivity(text);
  if (activity) {
    return compose(appType, activity.phrase);
  }

  // بنقرأ الفعل والاسم من الوصف الأصلي مش المطبَّع، عشان الحروف تفضل زي ما كتبها.
  const purpose = PURPOSE_PATTERN.exec(description ?? '');
  if (purpose) {
    const verb = PURPOSE_VERBS.find(rule => rule.test.test(normalizeArabic(purpose[1])))?.label ?? purpose[1];
    const tail = trimPhrase(purpose[2]);
    if (tail.length > 0) {
      return compose(appType, `${verb} ${tail}`);
    }
  }

  return projectTypeLabel;
}

function pickActivity(text: string): ActivityRule | undefined {
  let best: { rule: ActivityRule; index: number } | undefined;
  for (const rule of ACTIVITIES) {
    const index = text.search(rule.test);
    if (index < 0) {
      continue;
    }
    if (!best || index < best.index) {
      best = { rule, index };
    }
  }

  return best?.rule;
}

function compose(appType: string, phrase: string): string {
  // لو العبارة نفسها فيها نوع التطبيق (زي "متجر إلكتروني") مش هنكرّره.
  if (phrase.startsWith(appType) || (appType === 'متجر' && phrase.includes('متجر'))) {
    return phrase;
  }

  return `${appType} ${phrase}`;
}

function trimPhrase(value: string): string {
  const words = value
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const kept: string[] = [];
  for (const word of words) {
    if (STOP_WORDS.has(word) || kept.length >= 4) {
      break;
    }
    kept.push(word);
  }

  return kept.join(' ');
}
