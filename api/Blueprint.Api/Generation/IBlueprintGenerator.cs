using Blueprint.Api.Contracts;
using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>
/// محرك التوليد. أي implementation (rule-based أو LLM) لازم يرجع نفس الشكل،
/// وباقي الـ app مش بيعرف الفرق.
/// </summary>
public interface IBlueprintGenerator
{
    /// <summary>اسم المحرك، بيظهر في اللوجز.</summary>
    string Key { get; }

    Task<BlueprintDocument> GenerateAsync(GenerateBlueprintRequest request, CancellationToken cancellationToken = default);
}
