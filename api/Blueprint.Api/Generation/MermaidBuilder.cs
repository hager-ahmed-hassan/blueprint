using System.Text;
using Blueprint.Api.Domain;

namespace Blueprint.Api.Generation;

/// <summary>بيرسم الـ architecture diagram والـ ERD من نفس الـ blueprint اللي راجع للمستخدم.</summary>
public sealed class MermaidBuilder
{
    public string BuildArchitecture(BlueprintDocument document)
    {
        var builder = new StringBuilder();
        builder.AppendLine("flowchart TD");
        builder.AppendLine("    classDef client fill:#1e3a8a,stroke:#60a5fa,color:#f8fafc");
        builder.AppendLine("    classDef api fill:#0f766e,stroke:#2dd4bf,color:#f8fafc");
        builder.AppendLine("    classDef domain fill:#4338ca,stroke:#a5b4fc,color:#f8fafc");
        builder.AppendLine("    classDef platform fill:#9a3412,stroke:#fb923c,color:#f8fafc");
        builder.AppendLine("    classDef data fill:#334155,stroke:#94a3b8,color:#f8fafc");
        builder.AppendLine();

        builder.AppendLine("    subgraph CLIENT[\"Client\"]");
        builder.AppendLine("        SPA[\"Angular SPA\"]");
        builder.AppendLine("    end");
        builder.AppendLine();
        builder.AppendLine("    subgraph API[\"API Layer\"]");
        builder.AppendLine("        REST[\"ASP.NET Core Web API\"]");
        builder.AppendLine("        AUTH[\"JWT Bearer\"]");
        builder.AppendLine("    end");
        builder.AppendLine();

        var domainModules = document.Modules.Where(module => module.Layer == "domain").ToList();
        var platformModules = document.Modules.Where(module => module.Layer != "domain").ToList();

        builder.AppendLine("    subgraph DOMAIN[\"Domain Modules\"]");
        foreach (var module in domainModules)
        {
            builder.AppendLine($"        {NodeId(module.Key)}[\"{module.Name}\"]");
        }

        builder.AppendLine("    end");
        builder.AppendLine();

        if (platformModules.Count > 0)
        {
            builder.AppendLine("    subgraph PLATFORM[\"Cross-cutting\"]");
            foreach (var module in platformModules)
            {
                builder.AppendLine($"        {NodeId(module.Key)}[\"{module.Name}\"]");
            }

            builder.AppendLine("    end");
            builder.AppendLine();
        }

        builder.AppendLine("    subgraph DATA[\"Data\"]");
        builder.AppendLine("        DB[(\"SQLite + EF Core\")]");
        builder.AppendLine("    end");
        builder.AppendLine();

        builder.AppendLine("    SPA --> REST");
        builder.AppendLine("    REST --> AUTH");
        foreach (var module in domainModules)
        {
            builder.AppendLine($"    REST --> {NodeId(module.Key)}");
        }

        if (platformModules.Any(module => module.Key == PlatformCatalog.ReportingKey))
        {
            builder.AppendLine($"    REST --> {NodeId(PlatformCatalog.ReportingKey)}");
        }

        var domainKeys = domainModules.Select(module => module.Key).ToHashSet();
        foreach (var dependency in document.Dependencies.Where(dependency =>
                     domainKeys.Contains(dependency.FromKey) && domainKeys.Contains(dependency.ToKey)))
        {
            var arrow = dependency.Kind switch
            {
                "event" => "-.->",
                "read-model" => "==>",
                _ => "-->"
            };
            builder.AppendLine($"    {NodeId(dependency.FromKey)} {arrow}|{dependency.Kind}| {NodeId(dependency.ToKey)}");
        }

        if (domainModules.Count > 0)
        {
            builder.AppendLine($"    DOMAIN -.-> DB");
        }

        builder.AppendLine();
        builder.AppendLine("    class SPA client");
        builder.AppendLine("    class REST,AUTH api");
        builder.AppendLine("    class DB data");
        if (domainModules.Count > 0)
        {
            builder.AppendLine($"    class {string.Join(',', domainModules.Select(module => NodeId(module.Key)))} domain");
        }

        if (platformModules.Count > 0)
        {
            builder.AppendLine($"    class {string.Join(',', platformModules.Select(module => NodeId(module.Key)))} platform");
        }

        return builder.ToString().TrimEnd();
    }

    public string BuildEntityRelationship(BlueprintDocument document)
    {
        var builder = new StringBuilder();
        builder.AppendLine("erDiagram");
        var entityNames = document.Entities.Select(entity => entity.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var emitted = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var entity in document.Entities)
        {
            foreach (var relationship in entity.Relationships)
            {
                if (!entityNames.Contains(relationship.Target))
                {
                    continue;
                }

                var from = EntityId(entity.Name);
                var to = EntityId(relationship.Target);
                var key = $"{from}|{to}|{relationship.Kind}";
                if (!emitted.Add(key))
                {
                    continue;
                }

                var arrow = relationship.Kind switch
                {
                    "many-to-one" => "}o--||",
                    "one-to-one" => "||--||",
                    "many-to-many" => "}o--o{",
                    _ => "||--o{"
                };

                var label = relationship.Kind switch
                {
                    "many-to-one" => "تابع لـ",
                    "one-to-one" => "واحد لواحد",
                    "many-to-many" => "متعدد",
                    _ => "له"
                };

                builder.AppendLine($"    {from} {arrow} {to} : \"{label}\"");
            }
        }

        return builder.ToString().TrimEnd();
    }

    private static string NodeId(string key) => $"M_{RestNaming.Identifier(key)}";

    private static string EntityId(string name) => RestNaming.Identifier(name).ToUpperInvariant();
}
