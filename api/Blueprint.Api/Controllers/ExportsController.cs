using Blueprint.Api.Data;
using Blueprint.Api.Export;
using Microsoft.AspNetCore.Mvc;

namespace Blueprint.Api.Controllers;

/// <summary>تصدير الـ blueprint في ملفات جاهزة للاستخدام: SQL، OpenAPI، Mermaid، أو zip بكل حاجة.</summary>
[ApiController]
[Route("api/blueprints/{id:guid}/exports")]
public sealed class ExportsController : ControllerBase
{
    private readonly IBlueprintRepository _repository;
    private readonly SqlSchemaExporter _sql;
    private readonly OpenApiExporter _openApi;
    private readonly MermaidExporter _mermaid;
    private readonly ExportBundleBuilder _bundle;

    public ExportsController(
        IBlueprintRepository repository,
        SqlSchemaExporter sql,
        OpenApiExporter openApi,
        MermaidExporter mermaid,
        ExportBundleBuilder bundle)
    {
        _repository = repository;
        _sql = sql;
        _openApi = openApi;
        _mermaid = mermaid;
        _bundle = bundle;
    }

    /// <summary>جداول الـ database كـ CREATE TABLE statements.</summary>
    [HttpGet("sql")]
    [Produces("text/plain")]
    public async Task<IActionResult> Sql(Guid id, CancellationToken cancellationToken)
    {
        var document = await _repository.GetAsync(id, cancellationToken);
        if (document is null)
        {
            return NotFound();
        }

        var content = _sql.Build(document);
        return File(System.Text.Encoding.UTF8.GetBytes(content), "application/sql", $"{ExportBundleBuilder.Slug(document)}-schema.sql");
    }

    /// <summary>OpenAPI spec لكل الـ endpoints.</summary>
    [HttpGet("openapi.json")]
    [Produces("application/json")]
    public async Task<IActionResult> OpenApi(Guid id, CancellationToken cancellationToken)
    {
        var document = await _repository.GetAsync(id, cancellationToken);
        if (document is null)
        {
            return NotFound();
        }

        var content = _openApi.Build(document);
        return File(System.Text.Encoding.UTF8.GetBytes(content), "application/json", $"{ExportBundleBuilder.Slug(document)}-openapi.json");
    }

    /// <summary>كود Mermaid للـ architecture diagram.</summary>
    [HttpGet("mermaid")]
    [Produces("text/plain")]
    public async Task<IActionResult> Mermaid(Guid id, CancellationToken cancellationToken)
    {
        var document = await _repository.GetAsync(id, cancellationToken);
        if (document is null)
        {
            return NotFound();
        }

        var content = _mermaid.BuildArchitecture(document);
        return File(System.Text.Encoding.UTF8.GetBytes(content), "text/plain", $"{ExportBundleBuilder.Slug(document)}-architecture.mmd");
    }

    /// <summary>كل الملفات في zip واحد.</summary>
    [HttpGet("bundle")]
    [Produces("application/zip")]
    public async Task<IActionResult> Bundle(Guid id, CancellationToken cancellationToken)
    {
        var document = await _repository.GetAsync(id, cancellationToken);
        if (document is null)
        {
            return NotFound();
        }

        return File(_bundle.Build(document), "application/zip", $"{ExportBundleBuilder.Slug(document)}.zip");
    }
}
