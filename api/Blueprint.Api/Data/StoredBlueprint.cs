namespace Blueprint.Api.Data;

/// <summary>صف واحد في جدول الـ blueprints: الأعمدة اللي بنفلتر ونعرض بيها + الـ document كامل كـ JSON.</summary>
public sealed class StoredBlueprint
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ProjectTypeKey { get; set; } = string.Empty;
    public string ProjectTypeLabel { get; set; } = string.Empty;
    public string ScaleKey { get; set; } = string.Empty;
    public string ScaleLabel { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public int ModuleCount { get; set; }
    public int EntityCount { get; set; }
    public int EndpointCount { get; set; }
    public int EstimatedWeeks { get; set; }
    public string ComplexityLabel { get; set; } = string.Empty;
    public string Payload { get; set; } = string.Empty;
}
