using System.Text.Json;
using Blueprint.Api.Contracts;
using Blueprint.Api.Domain;
using Blueprint.Api.Export;
using Blueprint.Api.Generation;
using Xunit;

namespace Blueprint.Api.Tests;

public sealed class RuleBasedGeneratorTests
{
    private const string EcommerceDescription =
        "عايزة متجر إلكتروني لبيع المنتجات، العميل يضيف للسلة ويعمل طلب ويدفع أونلاين، " +
        "وأدير المنتجات والمخزون والتصنيفات والشحن، مع تقارير للمبيعات.";

    private const string CmsDescription =
        "مدونة فيها مقالات وتصنيفات ووسوم وتعليقات من القراء، وكاتب يقدر ينشر مقال ويجدوله، " +
        "مع رفع صور للمقالات.";

    private static RuleBasedBlueprintGenerator CreateGenerator()
    {
        var assembler = new BlueprintAssembler(new MermaidBuilder(), new RoadmapBuilder(), new GapAnalyzer());
        return new RuleBasedBlueprintGenerator(assembler);
    }

    private static Task<BlueprintDocument> GenerateAsync(string description, string? scale = "medium", string? type = "auto")
    {
        var generator = CreateGenerator();
        return generator.GenerateAsync(new GenerateBlueprintRequest
        {
            Description = description,
            Scale = scale,
            ProjectType = type
        });
    }

    [Fact]
    public async Task Generates_complete_blueprint_for_an_ecommerce_idea()
    {
        var blueprint = await GenerateAsync(EcommerceDescription);

        Assert.Equal("ecommerce", blueprint.ProjectTypeKey);
        Assert.Contains(blueprint.Modules, module => module.Key == "orders");
        Assert.Contains(blueprint.Modules, module => module.Key == "catalog");
        Assert.Contains(blueprint.Entities, entity => entity.Name == "Order");
        Assert.Contains(blueprint.Entities, entity => entity.Name == "Product");
        Assert.True(blueprint.Endpoints.Count > 20);
        Assert.NotEmpty(blueprint.Roadmap);
        Assert.StartsWith("flowchart TD", blueprint.Diagrams.Architecture);
        Assert.StartsWith("erDiagram", blueprint.Diagrams.EntityRelationship);
        Assert.Equal(blueprint.Modules.Count, blueprint.Summary.ModuleCount);
    }

    [Fact]
    public async Task Every_endpoint_and_dependency_points_to_a_real_module()
    {
        var blueprint = await GenerateAsync(EcommerceDescription);
        var moduleKeys = blueprint.Modules.Select(module => module.Key).ToHashSet();

        Assert.All(blueprint.Endpoints, endpoint => Assert.Contains(endpoint.ModuleKey, moduleKeys));
        Assert.All(blueprint.Dependencies, dependency =>
        {
            Assert.Contains(dependency.FromKey, moduleKeys);
            Assert.Contains(dependency.ToKey, moduleKeys);
            Assert.NotEqual(dependency.FromKey, dependency.ToKey);
        });
        Assert.All(blueprint.Endpoints, endpoint => Assert.StartsWith("/api/", endpoint.Path));
    }

    [Fact]
    public async Task Every_relationship_target_exists_as_an_entity()
    {
        var blueprint = await GenerateAsync(EcommerceDescription);
        var entityNames = blueprint.Entities.Select(entity => entity.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);

        Assert.All(blueprint.Entities, entity =>
            Assert.All(entity.Relationships, relationship => Assert.Contains(relationship.Target, entityNames)));
    }

    [Fact]
    public async Task Large_scale_adds_audit_module_and_a_longer_roadmap()
    {
        var small = await GenerateAsync(EcommerceDescription, "small");
        var large = await GenerateAsync(EcommerceDescription, "large");

        Assert.DoesNotContain(small.Modules, module => module.Key == PlatformCatalog.AuditKey);
        Assert.Contains(large.Modules, module => module.Key == PlatformCatalog.AuditKey);
        Assert.True(large.Summary.TotalWeeks > small.Summary.TotalWeeks);
        Assert.True(large.Estimate.ComplexityScore >= small.Estimate.ComplexityScore);
    }

    [Fact]
    public async Task Short_description_produces_a_gap_finding()
    {
        var blueprint = await GenerateAsync("محتاج نظام صغير لإدارة المخزون.");

        Assert.Contains(blueprint.Gaps, gap => gap.Title.Contains("قصير"));
        Assert.All(blueprint.Gaps, gap => Assert.Contains(gap.Severity, new[] { "high", "medium", "low" }));
    }

    [Fact]
    public async Task Entity_without_relationships_is_reported_as_a_gap()
    {
        var blueprint = await GenerateAsync(CmsDescription);

        Assert.Contains(blueprint.Gaps, gap => gap.Title.Contains("MediaAsset"));
    }

    [Fact]
    public async Task Sql_export_creates_tables_with_foreign_keys()
    {
        var blueprint = await GenerateAsync(EcommerceDescription);
        var sql = new SqlSchemaExporter().Build(blueprint);

        Assert.Contains("CREATE TABLE \"Products\"", sql);
        Assert.Contains("CREATE TABLE \"OrderItems\"", sql);
        Assert.Contains("FOREIGN KEY (\"OrderId\") REFERENCES \"Orders\" (\"Id\")", sql);
        Assert.Equal(blueprint.Entities.Count, CountOccurrences(sql, "CREATE TABLE"));
    }

    [Fact]
    public async Task OpenApi_export_is_valid_json_with_every_endpoint()
    {
        var blueprint = await GenerateAsync(EcommerceDescription);
        var spec = new OpenApiExporter().Build(blueprint);

        using var document = JsonDocument.Parse(spec);
        var paths = document.RootElement.GetProperty("paths");

        var distinctPaths = blueprint.Endpoints.Select(endpoint => endpoint.Path).Distinct().Count();
        Assert.Equal(distinctPaths, paths.EnumerateObject().Count());
        Assert.True(document.RootElement.GetProperty("components").GetProperty("schemas").TryGetProperty("Order", out _));
    }

    [Fact]
    public async Task Same_request_generates_the_same_shape_twice()
    {
        var first = await GenerateAsync(EcommerceDescription);
        var second = await GenerateAsync(EcommerceDescription);

        Assert.Equal(first.Modules.Count, second.Modules.Count);
        Assert.Equal(first.Entities.Count, second.Entities.Count);
        Assert.Equal(first.Endpoints.Count, second.Endpoints.Count);
        Assert.Equal(first.Gaps.Count, second.Gaps.Count);
    }

    [Fact]
    public async Task Explicit_project_type_wins_over_keyword_detection()
    {
        var blueprint = await GenerateAsync("عايزة نظام بسيط", "small", "lms");

        Assert.Equal("lms", blueprint.ProjectTypeKey);
        Assert.Contains(blueprint.Entities, entity => entity.Name == "Course");
    }

    private static int CountOccurrences(string text, string value)
    {
        var count = 0;
        var index = 0;
        while ((index = text.IndexOf(value, index, StringComparison.Ordinal)) >= 0)
        {
            count++;
            index += value.Length;
        }

        return count;
    }
}
