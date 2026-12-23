using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>بيبني roadmap على مراحل من الـ modules الفعلية، ومدة كل مرحلة بتتغير بحجم المشروع.</summary>
public sealed class RoadmapBuilder
{
    public List<RoadmapPhase> Build(
        IReadOnlyList<ModuleSpec> modules,
        IReadOnlyList<EntitySpec> entities,
        IReadOnlyList<EndpointSpec> endpoints,
        string scaleKey)
    {
        var domainModules = modules.Where(module => module.Layer == "domain").ToList();
        var platformKeys = modules.Where(module => module.Layer == "platform").Select(module => module.Key).ToHashSet();

        var (foundationWeeks, domainWeeks, closeWeeks) = scaleKey switch
        {
            "large" => (2, 5, 2),
            "small" => (1, 2, 1),
            _ => (2, 3, 2)
        };

        var phases = new List<RoadmapPhase>();

        phases.Add(new RoadmapPhase
        {
            Order = 1,
            Title = "الأساس التقني (Foundation)",
            TitleEn = "Foundation",
            DurationWeeks = foundationWeeks,
            Goals =
            [
                "تجهيز solution .NET 8 Web API + مشروع Angular، وربطهم بـ environment واحد",
                "تصميم الـ database وتوليد أول migration بـ EF Core",
                "تنفيذ module `Identity & Access` (تسجيل، دخول، أدوار)",
                "CI بيبني ويشغل الاختبارات على كل push"
            ],
            Deliverables =
            [
                "API شغال على /swagger",
                "database متولدة من الـ entities",
                "pipeline أخضر"
            ]
        });

        var chunks = SplitIntoChunks(domainModules, domainModules.Count <= 2 ? 1 : 2);
        for (var index = 0; index < chunks.Count; index++)
        {
            var chunk = chunks[index];
            var chunkEntityCount = entities.Count(entity => chunk.Any(module => module.Key == entity.ModuleKey));
            var chunkEndpointCount = endpoints.Count(endpoint => chunk.Any(module => module.Key == endpoint.ModuleKey));

            phases.Add(new RoadmapPhase
            {
                Order = phases.Count + 1,
                Title = chunks.Count == 1
                    ? "الـ Domain Modules"
                    : $"الـ Domain Modules — الجزء {index + 1}",
                TitleEn = "Domain Modules",
                DurationWeeks = chunks.Count == 1 ? domainWeeks : Math.Max(1, (int)Math.Ceiling(domainWeeks / 2.0)),
                Goals = chunk
                    .Select(module => $"تنفيذ module `{module.Name}` ({module.NameAr}): {module.Purpose}")
                    .ToList(),
                Deliverables =
                [
                    $"{chunkEntityCount} entities بـ EF Core configurations",
                    $"{chunkEndpointCount} endpoints متغطية باختبارات",
                    "CRUD كامل + validation لكل module"
                ]
            });
        }

        var crossCutting = new List<string>();
        if (platformKeys.Contains(PlatformCatalog.NotificationsKey))
        {
            crossCutting.Add("module `Notifications` مربوط بأحداث الـ domain (events)");
        }

        if (platformKeys.Contains(PlatformCatalog.ReportingKey))
        {
            crossCutting.Add("module `Reporting & Analytics` بيقرأ من الـ domain modules");
        }

        if (platformKeys.Contains(PlatformCatalog.AuditKey))
        {
            crossCutting.Add("module `Audit & Logging` بيسجل كل تغيير");
        }

        phases.Add(new RoadmapPhase
        {
            Order = phases.Count + 1,
            Title = "الـ Cross-cutting والـ Integrations",
            TitleEn = "Cross-cutting",
            DurationWeeks = Math.Max(1, closeWeeks - 1),
            Goals = crossCutting.Count > 0 ? crossCutting : ["تحسين الأداء وإضافة الـ logging"],
            Deliverables =
            [
                "events داخلية بين الـ modules",
                "إشعارات شغالة على الأحداث الأساسية",
                "تقارير أولية (لو موجودة في الـ blueprint)"
            ]
        });

        phases.Add(new RoadmapPhase
        {
            Order = phases.Count + 1,
            Title = "التجهيز للنشر (Hardening & Release)",
            TitleEn = "Release",
            DurationWeeks = 1,
            Goals =
            [
                "تغطية اختبارات معقولة للـ endpoints الأساسية",
                "Docker + docker-compose وتجربة deploy كامل",
                "مراجعة الـ validation والـ error handling والـ logs",
                "README و Swagger جاهزين لحد تاني يشتغل على المشروع"
            ],
            Deliverables =
            [
                "image للـ API و image للـ frontend",
                "environment variables موثقة",
                "نسخة منشورة على سيرفر تجريبي"
            ]
        });

        return phases;
    }

    private static List<List<ModuleSpec>> SplitIntoChunks(List<ModuleSpec> modules, int chunkCount)
    {
        if (modules.Count == 0)
        {
            return [new List<ModuleSpec>()];
        }

        if (chunkCount <= 1)
        {
            return [modules];
        }

        var size = (int)Math.Ceiling(modules.Count / (double)chunkCount);
        return modules
            .Select((module, index) => new { module, index })
            .GroupBy(item => item.index / size)
            .Select(group => group.Select(item => item.module).ToList())
            .ToList();
    }
}
