using Blueprint.Api.Contracts;
using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>
/// بيقارن الوصف اللي المستخدم كتبه بالـ blueprint اللي اتولد، ويطلع ملاحظات
/// محددة على الناقص أو الغامض. كل ملاحظة مربوطة بحاجة موجودة فعلاً في الـ blueprint.
/// </summary>
public sealed class GapAnalyzer
{
    private static readonly string[] AuthKeywords =
        ["تسجيل الدخول", "دخول", "login", "auth", "صلاحيات", "permission", "roles", "أدوار", "jwt", "حساب"];

    private static readonly string[] PaymentKeywords =
        ["دفع", "payment", "pay", "فوري", "فيزا", "visa", "checkout", "عربون", "محفظة", "wallet", "استرجاع", "refund"];

    private static readonly string[] SearchKeywords =
        ["بحث", "فلترة", "filter", "search", "ترتيب", "sort", "pagination"];

    private static readonly string[] ReportingKeywords =
        ["تقرير", "تقارير", "dashboard", "report", "analytics", "إحصائيات", "احصائيات"];

    public List<GapFinding> Analyze(
        GenerateBlueprintRequest request,
        ArchetypePack pack,
        IReadOnlyList<ModuleSpec> modules,
        IReadOnlyList<EntitySpec> entities,
        IReadOnlyList<DependencySpec> dependencies,
        string scaleKey)
    {
        var gaps = new List<GapFinding>();
        var text = request.Description.ToLowerInvariant();
        var entityNames = entities.Select(entity => entity.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var moduleByKey = modules.ToDictionary(module => module.Key, StringComparer.OrdinalIgnoreCase);

        if (request.Description.Trim().Length < 120)
        {
            gaps.Add(new GapFinding
            {
                Severity = "high",
                Title = "الوصف قصير، والـ blueprint مبني على استنتاجات",
                Detail = $"الوصف اللي اتكتب {request.Description.Trim().Length} حرف. الـ modules والـ entities اتولدت من نوع المشروع وأقل تفاصيل متاحة، " +
                         "فلازم تراجع كل module قبل التنفيذ وتضيف اللي ناقص (مين المستخدمين؟ إيه أهم سيناريو؟).",
                RelatedTo = "الوصف"
            });
        }

        if (!AuthKeywords.Any(keyword => text.Contains(keyword)))
        {
            gaps.Add(new GapFinding
            {
                Severity = "high",
                Title = "مفيش أي ذكر لتسجيل الدخول أو الصلاحيات",
                Detail = "الوصف مبيقولش مين المستخدمين ولا إيه صلاحياتهم، لكن اتضاف module `Identity & Access` كافتراضي. " +
                         "لو النظام مش محتاج تسجيل دخول (أداة داخلية مثلاً)، امسح الـ module ده من الـ roadmap.",
                RelatedTo = "Identity & Access"
            });
        }

        var hasPaymentsModule = modules.Any(module => module.Key == "payments");
        if (hasPaymentsModule && !PaymentKeywords.Any(keyword => text.Contains(keyword)))
        {
            gaps.Add(new GapFinding
            {
                Severity = "medium",
                Title = "module المدفوعات موجود من غير تفاصيل عن الدفع",
                Detail = "فيه module `Payments` في الخريطة، بس الوصف مبيقولش بوابة الدفع إيه، ولا لو فيه عربون أو دفع كامل، ولا سياسة الاسترجاع. " +
                         "دي قرارات بتأثر على الـ endpoints والـ webhooks.",
                RelatedTo = "Payments"
            });
        }

        foreach (var entity in entities.Where(entity => entity.Relationships.Count == 0).Take(3))
        {
            var moduleName = moduleByKey.TryGetValue(entity.ModuleKey, out var module) ? module.Name : entity.ModuleKey;
            gaps.Add(new GapFinding
            {
                Severity = "medium",
                Title = $"Entity `{entity.Name}` مش مربوط بأي entity تاني",
                Detail = $"`{entity.Name}` موجود في module `{moduleName}` لكن مالوش أي relationship. " +
                         "يا إما ناقص foreign key لجدول تاني، يا إما هو جدول مرجعي مستقل ومش محتاج علاقة (وقتها الملاحظة دي مش مشكلة).",
                RelatedTo = entity.Name
            });
        }

        foreach (var module in modules.Where(module => module.Layer == "domain" && entities.All(entity => entity.ModuleKey != module.Key)).Take(2))
        {
            gaps.Add(new GapFinding
            {
                Severity = "low",
                Title = $"Module `{module.Name}` مالوش أي entities",
                Detail = $"الـ module ده موجود في الخريطة ({module.Purpose}) لكن مفيش entity متولدة جواه، " +
                         "فمش واضح هيخزن إيه. ممكن يكون module منطقي بس (زي Search)، أو محتاج entities ناقصة.",
                RelatedTo = module.Name
            });
        }

        if (entities.Count >= 4 && !SearchKeywords.Any(keyword => text.Contains(keyword)))
        {
            gaps.Add(new GapFinding
            {
                Severity = "low",
                Title = "مفيش بحث أو فلترة في الوصف",
                Detail = $"مع {entities.Count} entities، أي شاشة list هتحتاج search وفلترة وpagination. " +
                         "الـ GET endpoints اتولدت بـ pagination افتراضي، لكن معايير الفلترة لكل entity لسه محتاجة تتحدد.",
                RelatedTo = "Endpoints"
            });
        }

        var hasReporting = modules.Any(module => module.Key == PlatformCatalog.ReportingKey);
        if (!hasReporting && scaleKey != "small")
        {
            gaps.Add(new GapFinding
            {
                Severity = "low",
                Title = "مفيش تقارير في الـ blueprint",
                Detail = $"حجم المشروع {Scales.Resolve(scaleKey).Label} وعدد الـ entities {entities.Count}، " +
                         "والأغلب إن صاحب المشروع هيحتاج شاشة تقارير. ضيف module `Reporting & Analytics` لو محتاجها.",
                RelatedTo = "Reporting"
            });
        }

        if (ReportingKeywords.Any(keyword => text.Contains(keyword)) && !hasReporting)
        {
            gaps.Add(new GapFinding
            {
                Severity = "high",
                Title = "الوصف بيطلب تقارير والـ blueprint مفيهاش module تقارير",
                Detail = "الوصف فيه ذكر لتقارير أو إحصائيات، لكن الـ blueprint اتولد من غير module `Reporting & Analytics`. " +
                         "ده تعارض بين الطلب والنتيجة ولازم يتصلح.",
                RelatedTo = "Reporting"
            });
        }

        foreach (var entity in entities)
        {
            foreach (var relationship in entity.Relationships.Where(relationship => !entityNames.Contains(relationship.Target)))
            {
                gaps.Add(new GapFinding
                {
                    Severity = "high",
                    Title = $"Relationship من `{entity.Name}` لـ `{relationship.Target}` من غير entity",
                    Detail = $"الـ relationship معرّفة في الـ blueprint لكن `{relationship.Target}` مش موجود في قائمة الـ entities. " +
                             "ده gap في التوليد نفسه ولازم يتصلح قبل ما الكود يتكتب.",
                    RelatedTo = entity.Name
                });
            }
        }

        foreach (var entity in entities)
        {
            foreach (var relationship in entity.Relationships.Where(relationship => entityNames.Contains(relationship.Target)))
            {
                var target = entities.First(item => string.Equals(item.Name, relationship.Target, StringComparison.OrdinalIgnoreCase));
                if (target.ModuleKey == entity.ModuleKey)
                {
                    continue;
                }

                var hasDependency = dependencies.Any(dependency =>
                    (dependency.FromKey == entity.ModuleKey && dependency.ToKey == target.ModuleKey) ||
                    (dependency.FromKey == target.ModuleKey && dependency.ToKey == entity.ModuleKey));

                if (!hasDependency)
                {
                    gaps.Add(new GapFinding
                    {
                        Severity = "medium",
                        Title = $"علاقة بين `{entity.Name}` و`{target.Name}` من غير dependency بين الـ modules",
                        Detail = $"`{entity.Name}` في module `{entity.ModuleKey}` و`{target.Name}` في module `{target.ModuleKey}`، " +
                                 "فيه relationship بينهم بس مفيش dependency مسجلة بين الـ modules. يا إما الـ dependency ناقصة، " +
                                 "يا إما العلاقة المفروض تكون event مش foreign key مباشر.",
                        RelatedTo = $"{entity.Name} / {target.Name}"
                    });
                }
            }
        }

        return gaps
            .GroupBy(gap => gap.Title)
            .Select(group => group.First())
            .OrderBy(gap => gap.Severity switch { "high" => 0, "medium" => 1, _ => 2 })
            .Take(10)
            .ToList();
    }
}
