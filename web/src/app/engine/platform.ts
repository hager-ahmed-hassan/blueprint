/** Port of api/Blueprint.Api/Generation/PlatformCatalog.cs and Scales (Templates.cs). */

import { EndpointSpec, ModuleSpec } from '../models/blueprint.model';
import { ScaleOption } from './types';

export const IDENTITY_KEY = 'identity';
export const NOTIFICATIONS_KEY = 'notifications';
export const REPORTING_KEY = 'reporting';
export const AUDIT_KEY = 'audit';

export function identityModule(): ModuleSpec {
  return {
    key: IDENTITY_KEY,
    name: 'Identity & Access',
    nameAr: 'الهوية والصلاحيات',
    layer: 'platform',
    purpose: 'تسجيل الدخول وإدارة المستخدمين والأدوار والصلاحيات',
    responsibilities: [
      'تسجيل مستخدم جديد وتسجيل الدخول بـ JWT',
      'إدارة الأدوار والصلاحيات (roles & permissions)',
      'تحديث الـ token وإنهاء الجلسة'
    ]
  };
}

export function notificationsModule(): ModuleSpec {
  return {
    key: NOTIFICATIONS_KEY,
    name: 'Notifications',
    nameAr: 'الإشعارات',
    layer: 'platform',
    purpose: 'إرسال إشعارات للمستخدمين على الأحداث المهمة',
    responsibilities: [
      'إشعار داخلي (in-app) على الأحداث المهمة',
      'طبقة integration للإيميل والـ SMS',
      'تعليم الإشعار كمقروء'
    ]
  };
}

export function reportingModule(): ModuleSpec {
  return {
    key: REPORTING_KEY,
    name: 'Reporting & Analytics',
    nameAr: 'التقارير والتحليلات',
    layer: 'platform',
    purpose: 'قراءة البيانات في شكل مؤشرات وتقارير',
    responsibilities: ['Dashboard بمؤشرات أساسية', 'تقارير قابلة للفلترة بالتاريخ', 'تصدير CSV']
  };
}

export function auditModule(): ModuleSpec {
  return {
    key: AUDIT_KEY,
    name: 'Audit & Logging',
    nameAr: 'سجل التغييرات',
    layer: 'platform',
    purpose: 'تسجيل كل تغيير مهم في النظام للمراجعة',
    responsibilities: ['تسجيل مين عمل إيه وامتى', 'الاحتفاظ بالقيمة القديمة والجديدة', 'بحث في الـ audit log']
  };
}

export function platformEndpoints(): EndpointSpec[] {
  return [
    { moduleKey: IDENTITY_KEY, moduleName: 'Identity & Access', method: 'POST', path: '/api/auth/register', summary: 'تسجيل مستخدم جديد', authRequired: false },
    { moduleKey: IDENTITY_KEY, moduleName: 'Identity & Access', method: 'POST', path: '/api/auth/login', summary: 'تسجيل الدخول وإرجاع JWT', authRequired: false },
    { moduleKey: IDENTITY_KEY, moduleName: 'Identity & Access', method: 'POST', path: '/api/auth/refresh', summary: 'تحديث الـ access token', authRequired: false },
    { moduleKey: IDENTITY_KEY, moduleName: 'Identity & Access', method: 'GET', path: '/api/users/me', summary: 'بيانات المستخدم الحالي', authRequired: true },
    { moduleKey: IDENTITY_KEY, moduleName: 'Identity & Access', method: 'GET', path: '/api/users', summary: 'قائمة المستخدمين (للأدمن)', authRequired: true },
    { moduleKey: IDENTITY_KEY, moduleName: 'Identity & Access', method: 'PUT', path: '/api/users/{id}/roles', summary: 'تغيير أدوار مستخدم', authRequired: true },
    { moduleKey: NOTIFICATIONS_KEY, moduleName: 'Notifications', method: 'GET', path: '/api/notifications', summary: 'إشعارات المستخدم الحالي', authRequired: true },
    { moduleKey: NOTIFICATIONS_KEY, moduleName: 'Notifications', method: 'PUT', path: '/api/notifications/{id}/read', summary: 'تعليم إشعار كمقروء', authRequired: true },
    { moduleKey: REPORTING_KEY, moduleName: 'Reporting & Analytics', method: 'GET', path: '/api/reports/dashboard', summary: 'أرقام الـ dashboard الأساسية', authRequired: true },
    { moduleKey: REPORTING_KEY, moduleName: 'Reporting & Analytics', method: 'GET', path: '/api/reports/{metricKey}', summary: 'تقرير محدد بالفلترة', authRequired: true },
    { moduleKey: AUDIT_KEY, moduleName: 'Audit & Logging', method: 'GET', path: '/api/audit-logs', summary: 'سجل التغييرات بالفلترة', authRequired: true }
  ];
}

export const SCALES: ScaleOption[] = [
  { key: 'small', label: 'صغير (MVP)' },
  { key: 'medium', label: 'متوسط' },
  { key: 'large', label: 'كبير (Enterprise)' }
];

export function resolveScale(key?: string | null): ScaleOption {
  const normalized = (key ?? '').trim().toLowerCase();
  return SCALES.find(option => option.key === normalized) ?? SCALES[1];
}
