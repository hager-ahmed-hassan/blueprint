using Blueprint.Api.Contracts;
using Blueprint.Api.Data;
using Blueprint.Api.Domain;
using Blueprint.Api.Generation;
using Blueprint.Api.Infrastructure;
using Microsoft.AspNetCore.Mvc;

namespace Blueprint.Api.Controllers;

/// <summary>توليد الـ blueprints وحفظها والرجوع ليها.</summary>
[ApiController]
[Route("api/blueprints")]
[Produces("application/json")]
public sealed class BlueprintsController : ControllerBase
{
    private readonly IBlueprintGenerator _generator;
    private readonly IBlueprintRepository _repository;
    private readonly DemoModeOptions _demoMode;

    public BlueprintsController(
        IBlueprintGenerator generator,
        IBlueprintRepository repository,
        DemoModeOptions demoMode)
    {
        _generator = generator;
        _repository = repository;
        _demoMode = demoMode;
    }

    /// <summary>بياخد وصف المشروع ويرجّع Blueprint كامل، ويحفظه عشان ترجع له بعدين.</summary>
    /// <response code="201">الـ blueprint اتولد واتحفظ.</response>
    /// <response code="400">الوصف ناقص أو فيه قيمة غير مسموحة.</response>
    [HttpPost]
    [ProducesResponseType(typeof(BlueprintDocument), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<BlueprintDocument>> Generate(
        [FromBody] GenerateBlueprintRequest request,
        CancellationToken cancellationToken)
    {
        var document = await _generator.GenerateAsync(request, cancellationToken);
        await _repository.SaveAsync(document, cancellationToken);

        Response.Headers["X-Blueprint-Generator"] = _generator.Key;
        return CreatedAtAction(nameof(GetById), new { id = document.Id }, document);
    }

    /// <summary>قائمة الـ blueprints المحفوظة، الأحدث الأول.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<BlueprintListItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BlueprintListItem>>> List(CancellationToken cancellationToken)
    {
        var items = await _repository.ListAsync(cancellationToken);
        return Ok(items);
    }

    /// <summary>Blueprint واحد بالـ Id.</summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(BlueprintDocument), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<BlueprintDocument>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var document = await _repository.GetAsync(id, cancellationToken);
        if (document is null)
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "الـ blueprint مش موجود.",
                Detail = $"مفيش blueprint بالـ Id {id}.",
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(document);
    }

    /// <summary>حذف blueprint.</summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken cancellationToken)
    {
        if (_demoMode.Enabled)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new ProblemDetails
            {
                Status = StatusCodes.Status403Forbidden,
                Title = "الحذف مقفول في نسخة العرض.",
                Detail = "دي نسخة demo عامة، فالحذف متقفل عشان مفيش حد يمسح شغل حد تاني. " +
                         "لو بتشغّل الـ API عندك، شيل الإعداد Blueprint__DemoMode عشان الحذف يشتغل.",
                Instance = HttpContext.Request.Path
            });
        }

        var deleted = await _repository.DeleteAsync(id, cancellationToken);
        if (!deleted)
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "الـ blueprint مش موجود.",
                Detail = $"مفيش blueprint بالـ Id {id}.",
                Instance = HttpContext.Request.Path
            });
        }

        return NoContent();
    }
}
