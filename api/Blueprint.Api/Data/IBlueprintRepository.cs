using Blueprint.Api.Domain;

namespace Blueprint.Api.Data;

public interface IBlueprintRepository
{
    Task SaveAsync(BlueprintDocument document, CancellationToken cancellationToken = default);

    Task<BlueprintDocument?> GetAsync(Guid id, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<BlueprintListItem>> ListAsync(CancellationToken cancellationToken = default);

    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}

public sealed record BlueprintListItem(
    Guid Id,
    string Title,
    string ProjectTypeLabel,
    string ScaleLabel,
    DateTimeOffset CreatedAt,
    int ModuleCount,
    int EntityCount,
    int EndpointCount,
    int EstimatedWeeks,
    string ComplexityLabel);
