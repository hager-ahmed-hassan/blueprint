using Blueprint.Api.Contracts;
using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>
/// المحرك الافتراضي: بيقرأ الوصف، يختار نوع المشروع بالكلمات المفتاحية،
/// ويبني الـ blueprint من كتالوج القوالب. بيشتغل من غير أي API key أو تكلفة.
/// </summary>
public sealed class RuleBasedBlueprintGenerator : IBlueprintGenerator
{
    private readonly BlueprintAssembler _assembler;
    private readonly Dictionary<string, ArchetypePack> _packs;

    public RuleBasedBlueprintGenerator(BlueprintAssembler assembler)
    {
        _assembler = assembler;
        _packs = ArchetypeCatalog.Packs.ToDictionary(pack => pack.Key, StringComparer.OrdinalIgnoreCase);
    }

    public string Key => "rule-based";

    public Task<BlueprintDocument> GenerateAsync(GenerateBlueprintRequest request, CancellationToken cancellationToken = default)
    {
        var pack = SelectPack(request);
        var scale = Scales.Resolve(request.Scale);

        var modules = new List<ModuleSpec>();
        modules.AddRange(pack.Modules.Select(ToModule));
        modules.Add(PlatformCatalog.Identity());
        modules.Add(PlatformCatalog.Notifications());

        var entities = pack.Entities.Select(template => ToEntity(template, modules)).ToList();

        if (scale.Key != "small" || entities.Count >= 6)
        {
            modules.Add(PlatformCatalog.Reporting());
        }

        if (scale.Key == "large")
        {
            modules.Add(PlatformCatalog.Audit());
        }

        var endpoints = BuildEndpoints(pack, modules);
        var dependencies = BuildDependencies(pack, modules);

        var document = _assembler.Assemble(
            request,
            pack,
            pack.Label,
            scale,
            modules,
            entities,
            endpoints,
            dependencies,
            DefaultAssumptions());

        return Task.FromResult(document);
    }

    private ArchetypePack SelectPack(GenerateBlueprintRequest request)
    {
        var requested = request.ProjectType?.Trim().ToLowerInvariant();
        if (!string.IsNullOrEmpty(requested) && requested != "auto" && _packs.TryGetValue(requested, out var chosen))
        {
            return chosen;
        }

        var text = request.Description.ToLowerInvariant();
        ArchetypePack best = _packs["generic"];
        var bestScore = 0;

        foreach (var pack in _packs.Values)
        {
            var score = pack.Keywords.Sum(keyword => CountOccurrences(text, keyword.ToLowerInvariant()));
            if (score > bestScore)
            {
                bestScore = score;
                best = pack;
            }
        }

        return best;
    }

    private static int CountOccurrences(string text, string keyword)
    {
        if (string.IsNullOrEmpty(keyword))
        {
            return 0;
        }

        var count = 0;
        var index = 0;
        while ((index = text.IndexOf(keyword, index, StringComparison.Ordinal)) >= 0)
        {
            count++;
            index += keyword.Length;
        }

        return count;
    }

    private static ModuleSpec ToModule(ModuleTemplate template) => new()
    {
        Key = template.Key,
        Name = template.Name,
        NameAr = template.NameAr,
        Layer = template.Layer,
        Purpose = template.Purpose,
        Responsibilities = template.Responsibilities.ToList()
    };

    private static EntitySpec ToEntity(EntityTemplate template, IReadOnlyList<ModuleSpec> modules)
    {
        var module = modules.FirstOrDefault(item => item.Key == template.ModuleKey);
        return new EntitySpec
        {
            Name = template.Name,
            ModuleKey = template.ModuleKey,
            ModuleName = module?.Name ?? template.ModuleKey,
            Description = template.Description,
            Properties = template.Properties.Select(property => new PropertySpec
            {
                Name = property.Name,
                Type = property.Type,
                Note = property.Note,
                IsKey = property.IsKey,
                Required = property.Required
            }).ToList(),
            Relationships = template.Relationships.Select(relationship => new RelationshipSpec
            {
                Kind = relationship.Kind,
                Target = relationship.Target,
                Description = relationship.Description
            }).ToList()
        };
    }

    private static List<EndpointSpec> BuildEndpoints(ArchetypePack pack, IReadOnlyList<ModuleSpec> modules)
    {
        var names = modules.ToDictionary(module => module.Key, module => module.Name, StringComparer.OrdinalIgnoreCase);
        var endpoints = new List<EndpointSpec>();

        foreach (var template in pack.Entities.Where(entity => entity.IsAggregate))
        {
            var resource = RestNaming.Resource(template.Name);
            var moduleName = names.GetValueOrDefault(template.ModuleKey, template.ModuleKey);

            endpoints.Add(new EndpointSpec
            {
                ModuleKey = template.ModuleKey, ModuleName = moduleName, Method = "GET", Path = $"/api/{resource}",
                Summary = $"عرض قائمة {template.Name} مع pagination وفلترة", AuthRequired = false
            });
            endpoints.Add(new EndpointSpec
            {
                ModuleKey = template.ModuleKey, ModuleName = moduleName, Method = "GET", Path = $"/api/{resource}/{{id}}",
                Summary = $"عرض {template.Name} واحد بالـ Id", AuthRequired = false
            });
            endpoints.Add(new EndpointSpec
            {
                ModuleKey = template.ModuleKey, ModuleName = moduleName, Method = "POST", Path = $"/api/{resource}",
                Summary = $"إنشاء {template.Name} جديد", AuthRequired = true
            });
            endpoints.Add(new EndpointSpec
            {
                ModuleKey = template.ModuleKey, ModuleName = moduleName, Method = "PUT", Path = $"/api/{resource}/{{id}}",
                Summary = $"تعديل بيانات {template.Name}", AuthRequired = true
            });
            endpoints.Add(new EndpointSpec
            {
                ModuleKey = template.ModuleKey, ModuleName = moduleName, Method = "DELETE", Path = $"/api/{resource}/{{id}}",
                Summary = $"حذف {template.Name}", AuthRequired = true
            });
        }

        foreach (var extra in pack.ExtraEndpoints)
        {
            endpoints.Add(new EndpointSpec
            {
                ModuleKey = extra.ModuleKey,
                ModuleName = names.GetValueOrDefault(extra.ModuleKey, extra.ModuleKey),
                Method = extra.Method,
                Path = extra.Path,
                Summary = extra.Summary,
                AuthRequired = extra.AuthRequired
            });
        }

        var presentKeys = modules.Select(module => module.Key).ToHashSet(StringComparer.OrdinalIgnoreCase);
        endpoints.AddRange(PlatformCatalog.Endpoints().Where(endpoint => presentKeys.Contains(endpoint.ModuleKey)));

        return endpoints;
    }

    private static List<DependencySpec> BuildDependencies(ArchetypePack pack, IReadOnlyList<ModuleSpec> modules)
    {
        var names = modules.ToDictionary(module => module.Key, module => module.Name, StringComparer.OrdinalIgnoreCase);
        var dependencies = new List<DependencySpec>();

        void Add(string from, string to, string kind, string reason)
        {
            if (string.Equals(from, to, StringComparison.OrdinalIgnoreCase))
            {
                return;
            }

            if (!names.ContainsKey(from) || !names.ContainsKey(to))
            {
                return;
            }

            if (dependencies.Any(item => item.FromKey == from && item.ToKey == to))
            {
                return;
            }

            dependencies.Add(new DependencySpec
            {
                FromKey = from,
                From = names[from],
                ToKey = to,
                To = names[to],
                Kind = kind,
                Reason = reason
            });
        }

        foreach (var template in pack.Dependencies)
        {
            Add(template.From, template.To, template.Kind, template.Reason);
        }

        var domainKeys = pack.Modules.Select(module => module.Key).ToList();
        foreach (var key in domainKeys)
        {
            Add(key, PlatformCatalog.IdentityKey, "sync", "أي عملية محتاجة تتأكد من المستخدم وصلاحياته الأول");
            Add(key, PlatformCatalog.NotificationsKey, "event", "نشر event عشان الإشعارات توصل للمستخدم");
        }

        if (names.ContainsKey(PlatformCatalog.ReportingKey))
        {
            foreach (var key in domainKeys)
            {
                Add(PlatformCatalog.ReportingKey, key, "read-model", "التقارير بتقرأ من بيانات الـ module");
            }
        }

        if (names.ContainsKey(PlatformCatalog.AuditKey))
        {
            foreach (var key in domainKeys)
            {
                Add(key, PlatformCatalog.AuditKey, "event", "تسجيل كل تغيير مهم في الـ audit log");
            }
        }

        return dependencies;
    }

    private static List<string> DefaultAssumptions() =>
    [
        "الـ blueprint مبني على تحليل كلمات الوصف + القوالب الجاهزة لكل نوع مشروع، مش على تحليل عميق للنطاق. راجع كل module قبل التنفيذ.",
        "الـ IDs من نوع Guid، والـ API بيرجع JSON، والمصادقة بـ JWT Bearer.",
        "الـ database المقترحة SQLite في التطوير، ونفس الـ entities تشتغل على SQL Server بدون تغيير.",
        "كل GET بيرجع list مفترض فيه pagination وفلترة، والتفاصيل الدقيقة بتتحدد وقت التنفيذ."
    ];
}
