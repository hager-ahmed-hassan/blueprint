using Blueprint.Api.Generation;
using Microsoft.AspNetCore.Mvc;

namespace Blueprint.Api.Controllers;

/// <summary>خيارات الفورم (نوع المشروع والحجم) عشان الـ frontend يفضل متزامن مع الـ API.</summary>
[ApiController]
[Route("api/meta")]
public sealed class MetaController : ControllerBase
{
    private readonly IBlueprintGenerator _generator;

    public MetaController(IBlueprintGenerator generator)
    {
        _generator = generator;
    }

    /// <summary>الاختيارات المتاحة في الـ UI + المحرك الشغال حالياً.</summary>
    [HttpGet("options")]
    public ActionResult GetOptions()
    {
        return Ok(new
        {
            projectTypes = new[] { new { key = "auto", label = "اكتشاف تلقائي" } }
                .Concat(ArchetypeCatalog.Packs.Select(pack => new { key = pack.Key, label = pack.Label })),
            scales = Scales.All.Select(scale => new { key = scale.Key, label = scale.Label }),
            generator = _generator.Key
        });
    }
}
