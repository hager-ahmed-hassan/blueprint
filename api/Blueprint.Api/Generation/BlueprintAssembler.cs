using Blueprint.Api.Contracts;
using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>
/// بياخد أجزاء الـ blueprint من أي محرك (rule-based أو LLM) ويكملها: roadmap،
/// تقدير الحجم، تحليل الفجوات، الـ diagrams، والـ summary.
/// </summary>
public sealed class BlueprintAssembler
{
    private readonly MermaidBuilder _mermaid;
    private readonly RoadmapBuilder _roadmap;
    private readonly GapAnalyzer _gapAnalyzer;

    public BlueprintAssembler(MermaidBuilder mermaid, RoadmapBuilder roadmap, GapAnalyzer gapAnalyzer)
    {
        _mermaid = mermaid;
        _roadmap = roadmap;
        _gapAnalyzer = gapAnalyzer;
    }

    public BlueprintDocument Assemble(
        GenerateBlueprintRequest request,
        ArchetypePack pack,
        string projectTypeLabel,
        ScaleOption scale,
        IReadOnlyList<ModuleSpec> modules,
        IReadOnlyList<EntitySpec> entities,
        IReadOnlyList<EndpointSpec> endpoints,
        IReadOnlyList<DependencySpec> dependencies,
        IReadOnlyList<string> assumptions)
    {
        var document = new BlueprintDocument
        {
            Id = Guid.NewGuid(),
            Title = string.IsNullOrWhiteSpace(request.Title) ? $"خريطة تنفيذ: {projectTypeLabel}" : request.Title.Trim(),
            Description = request.Description.Trim(),
            ProjectTypeKey = pack.Key,
            ProjectTypeLabel = projectTypeLabel,
            ScaleKey = scale.Key,
            ScaleLabel = scale.Label,
            CreatedAt = DateTimeOffset.UtcNow,
            Modules = modules.ToList(),
            Entities = entities.ToList(),
            Endpoints = endpoints.ToList(),
            Dependencies = dependencies.ToList(),
            Assumptions = assumptions.ToList()
        };

        document.Roadmap = _roadmap.Build(document.Modules, document.Entities, document.Endpoints, scale.Key);
        document.Gaps = _gapAnalyzer.Analyze(request, pack, document.Modules, document.Entities, document.Dependencies, scale.Key);
        document.Summary = new BlueprintSummary
        {
            ModuleCount = document.Modules.Count,
            EntityCount = document.Entities.Count,
            EndpointCount = document.Endpoints.Count,
            DependencyCount = document.Dependencies.Count,
            PhaseCount = document.Roadmap.Count,
            GapCount = document.Gaps.Count,
            TotalWeeks = document.Roadmap.Sum(phase => phase.DurationWeeks)
        };
        document.Estimate = BuildEstimate(document, scale);
        document.Diagrams = new BlueprintDiagrams
        {
            Architecture = _mermaid.BuildArchitecture(document),
            EntityRelationship = _mermaid.BuildEntityRelationship(document)
        };

        return document;
    }

    private static BlueprintEstimate BuildEstimate(BlueprintDocument document, ScaleOption scale)
    {
        var score = Math.Clamp(
            12 + (document.Entities.Count * 2) + document.Endpoints.Count + (document.Modules.Count * 2),
            5,
            98);

        var label = score switch
        {
            < 35 => "بسيط",
            < 60 => "متوسط",
            < 80 => "متقدم",
            _ => "معقد"
        };

        var weeks = document.Roadmap.Sum(phase => phase.DurationWeeks);

        return new BlueprintEstimate
        {
            ComplexityScore = score,
            ComplexityLabel = label,
            EstimatedWeeks = weeks,
            PersonDays = weeks * 5,
            Notes =
            [
                $"التقدير محسوب من {document.Entities.Count} entities و {document.Endpoints.Count} endpoints و {document.Modules.Count} modules، على أساس مطور واحد شغال full-time.",
                $"حجم المشروع المختار: {scale.Label}، فمدة كل مرحلة اتظبطت على الأساس ده.",
                "مش داخل في الحساب: تصميم UI/UX تفصيلي، تكامل بوابات دفع حقيقية، ولا إعداد الـ infrastructure والنشر."
            ]
        };
    }
}
