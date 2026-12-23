using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>الـ modules اللي بتتكرر في أي نظام، بغض النظر عن نوع المشروع.</summary>
public static class PlatformCatalog
{
    public const string IdentityKey = "identity";
    public const string NotificationsKey = "notifications";
    public const string ReportingKey = "reporting";
    public const string AuditKey = "audit";

    public static ModuleSpec Identity() => new()
    {
        Key = IdentityKey,
        Name = "Identity & Access",
        NameAr = "الهوية والصلاحيات",
        Layer = "platform",
        Purpose = "تسجيل الدخول وإدارة المستخدمين والأدوار والصلاحيات",
        Responsibilities =
        [
            "تسجيل مستخدم جديد وتسجيل الدخول بـ JWT",
            "إدارة الأدوار والصلاحيات (roles & permissions)",
            "تحديث الـ token وإنهاء الجلسة"
        ]
    };

    public static ModuleSpec Notifications() => new()
    {
        Key = NotificationsKey,
        Name = "Notifications",
        NameAr = "الإشعارات",
        Layer = "platform",
        Purpose = "إرسال إشعارات للمستخدمين على الأحداث المهمة",
        Responsibilities =
        [
            "إشعار داخلي (in-app) على الأحداث المهمة",
            "طبقة integration للإيميل والـ SMS",
            "تعليم الإشعار كمقروء"
        ]
    };

    public static ModuleSpec Reporting() => new()
    {
        Key = ReportingKey,
        Name = "Reporting & Analytics",
        NameAr = "التقارير والتحليلات",
        Layer = "platform",
        Purpose = "قراءة البيانات في شكل مؤشرات وتقارير",
        Responsibilities =
        [
            "Dashboard بمؤشرات أساسية",
            "تقارير قابلة للفلترة بالتاريخ",
            "تصدير CSV"
        ]
    };

    public static ModuleSpec Audit() => new()
    {
        Key = AuditKey,
        Name = "Audit & Logging",
        NameAr = "سجل التغييرات",
        Layer = "platform",
        Purpose = "تسجيل كل تغيير مهم في النظام للمراجعة",
        Responsibilities =
        [
            "تسجيل مين عمل إيه وامتى",
            "الاحتفاظ بالقيمة القديمة والجديدة",
            "بحث في الـ audit log"
        ]
    };

    public static EndpointSpec[] Endpoints() =>
    [
        new() { ModuleKey = IdentityKey, ModuleName = "Identity & Access", Method = "POST", Path = "/api/auth/register", Summary = "تسجيل مستخدم جديد", AuthRequired = false },
        new() { ModuleKey = IdentityKey, ModuleName = "Identity & Access", Method = "POST", Path = "/api/auth/login", Summary = "تسجيل الدخول وإرجاع JWT", AuthRequired = false },
        new() { ModuleKey = IdentityKey, ModuleName = "Identity & Access", Method = "POST", Path = "/api/auth/refresh", Summary = "تحديث الـ access token", AuthRequired = false },
        new() { ModuleKey = IdentityKey, ModuleName = "Identity & Access", Method = "GET", Path = "/api/users/me", Summary = "بيانات المستخدم الحالي", AuthRequired = true },
        new() { ModuleKey = IdentityKey, ModuleName = "Identity & Access", Method = "GET", Path = "/api/users", Summary = "قائمة المستخدمين (للأدمن)", AuthRequired = true },
        new() { ModuleKey = IdentityKey, ModuleName = "Identity & Access", Method = "PUT", Path = "/api/users/{id}/roles", Summary = "تغيير أدوار مستخدم", AuthRequired = true },
        new() { ModuleKey = NotificationsKey, ModuleName = "Notifications", Method = "GET", Path = "/api/notifications", Summary = "إشعارات المستخدم الحالي", AuthRequired = true },
        new() { ModuleKey = NotificationsKey, ModuleName = "Notifications", Method = "PUT", Path = "/api/notifications/{id}/read", Summary = "تعليم إشعار كمقروء", AuthRequired = true },
        new() { ModuleKey = ReportingKey, ModuleName = "Reporting & Analytics", Method = "GET", Path = "/api/reports/dashboard", Summary = "أرقام الـ dashboard الأساسية", AuthRequired = true },
        new() { ModuleKey = ReportingKey, ModuleName = "Reporting & Analytics", Method = "GET", Path = "/api/reports/{metricKey}", Summary = "تقرير محدد بالفلترة", AuthRequired = true },
        new() { ModuleKey = AuditKey, ModuleName = "Audit & Logging", Method = "GET", Path = "/api/audit-logs", Summary = "سجل التغييرات بالفلترة", AuthRequired = true }
    ];
}
