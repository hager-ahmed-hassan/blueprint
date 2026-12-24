using Blueprint.Api.Contracts;
using Blueprint.Api.Data;
using Blueprint.Api.Generation;

namespace Blueprint.Api.Infrastructure;

/// <summary>بيتأكد إن فيه blueprint واحد على الأقل في نسخة العرض.</summary>
public static class DemoSeeder
{
    public const string SampleTitle = "متجر إلكتروني — نسخة تجريبية";
    public const string SampleDescription =
        "متجر إلكتروني لبيع الملابس: العميل يتصفح المنتجات ويضيف للسلة ويعمل طلب ويدفع أونلاين بالفيزا، " +
        "وأنا أدير المنتجات والمخزون والتصنيفات والشحن، ومحتاج تقارير مبيعات وتقييمات من العملاء.";

    public static async Task EnsureSampleBlueprintAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        using var scope = services.CreateScope();
        var repository = scope.ServiceProvider.GetRequiredService<IBlueprintRepository>();

        var existing = await repository.ListAsync(cancellationToken);
        if (existing.Count > 0)
        {
            return;
        }

        var generator = scope.ServiceProvider.GetRequiredService<IBlueprintGenerator>();
        var document = await generator.GenerateAsync(
            new GenerateBlueprintRequest
            {
                Description = SampleDescription,
                ProjectType = "ecommerce",
                Scale = "medium",
                Title = SampleTitle
            },
            cancellationToken);

        await repository.SaveAsync(document, cancellationToken);
    }
}
