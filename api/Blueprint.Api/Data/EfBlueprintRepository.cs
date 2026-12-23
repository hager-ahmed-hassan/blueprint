using System.Text.Json;
using Blueprint.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Blueprint.Api.Data;

public sealed class EfBlueprintRepository : IBlueprintRepository
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    private readonly BlueprintDbContext _db;

    public EfBlueprintRepository(BlueprintDbContext db)
    {
        _db = db;
    }

    public async Task SaveAsync(BlueprintDocument document, CancellationToken cancellationToken = default)
    {
        var entity = new StoredBlueprint
        {
            Id = document.Id,
            Title = document.Title,
            Description = document.Description,
            ProjectTypeKey = document.ProjectTypeKey,
            ProjectTypeLabel = document.ProjectTypeLabel,
            ScaleKey = document.ScaleKey,
            ScaleLabel = document.ScaleLabel,
            CreatedAt = document.CreatedAt.UtcDateTime,
            ModuleCount = document.Summary.ModuleCount,
            EntityCount = document.Summary.EntityCount,
            EndpointCount = document.Summary.EndpointCount,
            EstimatedWeeks = document.Estimate.EstimatedWeeks,
            ComplexityLabel = document.Estimate.ComplexityLabel,
            Payload = JsonSerializer.Serialize(document, SerializerOptions)
        };

        _db.Blueprints.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<BlueprintDocument?> GetAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Blueprints.AsNoTracking().FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        return entity is null
            ? null
            : JsonSerializer.Deserialize<BlueprintDocument>(entity.Payload, SerializerOptions);
    }

    public async Task<IReadOnlyList<BlueprintListItem>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Blueprints
            .AsNoTracking()
            .OrderByDescending(item => item.CreatedAt)
            .Select(item => new
            {
                item.Id,
                item.Title,
                item.ProjectTypeLabel,
                item.ScaleLabel,
                item.CreatedAt,
                item.ModuleCount,
                item.EntityCount,
                item.EndpointCount,
                item.EstimatedWeeks,
                item.ComplexityLabel
            })
            .ToListAsync(cancellationToken);

        return rows
            .Select(item => new BlueprintListItem(
                item.Id,
                item.Title,
                item.ProjectTypeLabel,
                item.ScaleLabel,
                new DateTimeOffset(DateTime.SpecifyKind(item.CreatedAt, DateTimeKind.Utc)),
                item.ModuleCount,
                item.EntityCount,
                item.EndpointCount,
                item.EstimatedWeeks,
                item.ComplexityLabel))
            .ToList();
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Blueprints.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (entity is null)
        {
            return false;
        }

        _db.Blueprints.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
