using System.ComponentModel.DataAnnotations;

namespace Blueprint.Api.Contracts;

/// <summary>الوصف اللي المستخدم بيكتبه، مع تلميحات اختيارية بتخلي الـ blueprint أدق.</summary>
public sealed class GenerateBlueprintRequest
{
    /// <summary>وصف المشروع بالكلام العادي (عربي أو إنجليزي).</summary>
    [Required(ErrorMessage = "لازم تكتب وصف للمشروع.")]
    [StringLength(4000, MinimumLength = 15, ErrorMessage = "الوصف لازم يكون بين 15 و 4000 حرف.")]
    public string Description { get; set; } = string.Empty;

    /// <summary>نوع المشروع: auto أو ecommerce أو booking أو lms أو task أو cms أو generic.</summary>
    [RegularExpression("^(auto|ecommerce|booking|lms|task|cms|generic)$",
        ErrorMessage = "نوع المشروع لازم يكون واحد من: auto, ecommerce, booking, lms, task, cms, generic.")]
    public string? ProjectType { get; set; }

    /// <summary>حجم المشروع: small أو medium أو large.</summary>
    [RegularExpression("^(small|medium|large)$",
        ErrorMessage = "الحجم لازم يكون واحد من: small, medium, large.")]
    public string? Scale { get; set; }

    /// <summary>اسم المشروع اللي هيظهر في الـ blueprint (اختياري).</summary>
    [StringLength(120, ErrorMessage = "الاسم أطول من 120 حرف.")]
    public string? Title { get; set; }
}
