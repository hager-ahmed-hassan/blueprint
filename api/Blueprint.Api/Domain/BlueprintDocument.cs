namespace Blueprint.Api.Domain;

/// <summary>الـ Blueprint الكامل اللي بيرجع للمستخدم وبيتخزن في الـ database.</summary>
public sealed class BlueprintDocument
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ProjectTypeKey { get; set; } = string.Empty;
    public string ProjectTypeLabel { get; set; } = string.Empty;
    public string ScaleKey { get; set; } = string.Empty;
    public string ScaleLabel { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public BlueprintSummary Summary { get; set; } = new();
    public BlueprintEstimate Estimate { get; set; } = new();
    public List<ModuleSpec> Modules { get; set; } = new();
    public List<EntitySpec> Entities { get; set; } = new();
    public List<EndpointSpec> Endpoints { get; set; } = new();
    public List<DependencySpec> Dependencies { get; set; } = new();
    public List<RoadmapPhase> Roadmap { get; set; } = new();
    public List<GapFinding> Gaps { get; set; } = new();
    public List<string> Assumptions { get; set; } = new();
    public BlueprintDiagrams Diagrams { get; set; } = new();
}

public sealed class BlueprintSummary
{
    public int ModuleCount { get; set; }
    public int EntityCount { get; set; }
    public int EndpointCount { get; set; }
    public int DependencyCount { get; set; }
    public int PhaseCount { get; set; }
    public int GapCount { get; set; }
    public int TotalWeeks { get; set; }
}

public sealed class BlueprintEstimate
{
    public int ComplexityScore { get; set; }
    public string ComplexityLabel { get; set; } = string.Empty;
    public int EstimatedWeeks { get; set; }
    public int PersonDays { get; set; }
    public List<string> Notes { get; set; } = new();
}

public sealed class ModuleSpec
{
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string Layer { get; set; } = "domain";
    public string Purpose { get; set; } = string.Empty;
    public List<string> Responsibilities { get; set; } = new();
}

public sealed class EntitySpec
{
    public string Name { get; set; } = string.Empty;
    public string ModuleKey { get; set; } = string.Empty;
    public string ModuleName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<PropertySpec> Properties { get; set; } = new();
    public List<RelationshipSpec> Relationships { get; set; } = new();
}

public sealed class PropertySpec
{
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "string";
    public string Note { get; set; } = string.Empty;
    public bool IsKey { get; set; }
    public bool Required { get; set; } = true;
}

public sealed class RelationshipSpec
{
    public string Kind { get; set; } = "one-to-many";
    public string Target { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public sealed class EndpointSpec
{
    public string ModuleKey { get; set; } = string.Empty;
    public string ModuleName { get; set; } = string.Empty;
    public string Method { get; set; } = "GET";
    public string Path { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public bool AuthRequired { get; set; } = true;
}

public sealed class DependencySpec
{
    public string FromKey { get; set; } = string.Empty;
    public string From { get; set; } = string.Empty;
    public string ToKey { get; set; } = string.Empty;
    public string To { get; set; } = string.Empty;
    public string Kind { get; set; } = "sync";
    public string Reason { get; set; } = string.Empty;
}

public sealed class RoadmapPhase
{
    public int Order { get; set; }
    public string Title { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
    public int DurationWeeks { get; set; }
    public List<string> Goals { get; set; } = new();
    public List<string> Deliverables { get; set; } = new();
}

public sealed class GapFinding
{
    public string Severity { get; set; } = "medium";
    public string Title { get; set; } = string.Empty;
    public string Detail { get; set; } = string.Empty;
    public string RelatedTo { get; set; } = string.Empty;
}

public sealed class BlueprintDiagrams
{
    public string Architecture { get; set; } = string.Empty;
    public string EntityRelationship { get; set; } = string.Empty;
}
