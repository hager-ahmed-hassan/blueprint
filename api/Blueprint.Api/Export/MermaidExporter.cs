using Blueprint.Api.Domain;

namespace Blueprint.Api.Export;

/// <summary>بيطلع كود Mermaid جاهز للنسخ أو التحميل.</summary>
public sealed class MermaidExporter
{
    public string BuildArchitecture(BlueprintDocument document) =>
        $"%% Architecture diagram — {document.Title}\n{document.Diagrams.Architecture}\n";

    public string BuildEntityRelationship(BlueprintDocument document) =>
        $"%% Entity relationship diagram — {document.Title}\n{document.Diagrams.EntityRelationship}\n";
}
