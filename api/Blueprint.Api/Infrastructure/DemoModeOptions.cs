namespace Blueprint.Api.Infrastructure;

/// <summary>
/// نسخة العرض العام: بتمنع حذف الـ blueprints وبتضيف blueprint تجريبي عشان القائمة متبقى فاضية.
/// بتتفعّل من الإعدادات: Blueprint:DemoMode أو environment variable اسمها Blueprint__DemoMode.
/// </summary>
public sealed record DemoModeOptions(bool Enabled);
