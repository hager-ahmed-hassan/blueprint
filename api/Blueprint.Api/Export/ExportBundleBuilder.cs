using System.IO.Compression;
using System.Text;
using Blueprint.Api.Domain;

namespace Blueprint.Api.Export;

/// <summary>بيجمع كل الـ exports في zip واحد.</summary>
public sealed class ExportBundleBuilder
{
    private readonly SqlSchemaExporter _sql;
    private readonly OpenApiExporter _openApi;
    private readonly MermaidExporter _mermaid;

    public ExportBundleBuilder(SqlSchemaExporter sql, OpenApiExporter openApi, MermaidExporter mermaid)
    {
        _sql = sql;
        _openApi = openApi;
        _mermaid = mermaid;
    }

    public byte[] Build(BlueprintDocument document)
    {
        using var memory = new MemoryStream();
        using (var archive = new ZipArchive(memory, ZipArchiveMode.Create, leaveOpen: true))
        {
            AddEntry(archive, $"{Slug(document)}-schema.sql", _sql.Build(document));
            AddEntry(archive, $"{Slug(document)}-openapi.json", _openApi.Build(document));
            AddEntry(archive, $"{Slug(document)}-architecture.mmd", _mermaid.BuildArchitecture(document));
            AddEntry(archive, $"{Slug(document)}-erd.mmd", _mermaid.BuildEntityRelationship(document));
            AddEntry(archive, "README.txt", BuildReadme(document));
        }

        return memory.ToArray();
    }

    public static string Slug(BlueprintDocument document) =>
        $"blueprint-{document.Id.ToString()[..8]}";

    private static void AddEntry(ZipArchive archive, string name, string content)
    {
        var entry = archive.CreateEntry(name, CompressionLevel.Optimal);
        using var stream = entry.Open();
        using var writer = new StreamWriter(stream, new UTF8Encoding(false));
        writer.Write(content);
    }

    private static string BuildReadme(BlueprintDocument document) =>
        $"""
        Blueprint: {document.Title}
        النوع: {document.ProjectTypeLabel} | الحجم: {document.ScaleLabel}
        اتولد في: {document.CreatedAt:yyyy-MM-dd HH:mm} UTC

        الملفات:
        - *-schema.sql        : جداول الـ database بكل الـ keys والعلاقات (SQLite dialect).
        - *-openapi.json      : OpenAPI 3.0 spec لكل الـ endpoints المقترحة.
        - *-architecture.mmd  : كود Mermaid للـ architecture diagram.
        - *-erd.mmd           : كود Mermaid للـ entity relationship diagram.

        إزاي تستخدمهم:
        1. الـ SQL: افتح SQLite أو حوّله لـ SQL Server وشغّله، أو استخدمه كمرجع وأنت بتكتب الـ entities في .NET.
        2. الـ OpenAPI: ارفعه على https://editor.swagger.io أو استخدمه لتوليد client.
        3. الـ Mermaid: الصقه في https://mermaid.live أو في أي markdown viewer بيدعم Mermaid.
        """;
}
