using System.Text;
using Blueprint.Api.Domain;
using Blueprint.Api.Generation;

namespace Blueprint.Api.Export;

/// <summary>بيحوّل الـ entities لـ CREATE TABLE statements بجداول وkeys وعلاقات.</summary>
public sealed class SqlSchemaExporter
{
    public string Build(BlueprintDocument document)
    {
        var builder = new StringBuilder();
        builder.AppendLine($"-- Blueprint: {document.Title}");
        builder.AppendLine($"-- Project type: {document.ProjectTypeLabel} | Scale: {document.ScaleLabel}");
        builder.AppendLine($"-- Generated: {document.CreatedAt:yyyy-MM-dd HH:mm} UTC");
        builder.AppendLine("-- Dialect: SQLite (نفس الـ entities تشتغل على SQL Server بتغيير الـ types فقط)");
        builder.AppendLine("PRAGMA foreign_keys = ON;");
        builder.AppendLine();

        var entityNames = document.Entities.Select(entity => entity.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var entity in document.Entities)
        {
            var table = RestNaming.Table(entity.Name);
            var lines = new List<string>();

            foreach (var property in entity.Properties)
            {
                var column = new StringBuilder();
                if (!string.IsNullOrWhiteSpace(property.Note))
                {
                    column.AppendLine($"    -- {property.Note}");
                }

                column.Append($"    \"{property.Name}\" {MapType(property.Type)}");
                if (property.IsKey)
                {
                    column.Append(" NOT NULL PRIMARY KEY");
                }
                else
                {
                    column.Append(property.Required && !property.Type.EndsWith('?') ? " NOT NULL" : " NULL");
                }

                lines.Add(column.ToString());
            }

            var foreignKeys = new List<(string Column, string Constraint)>();
            foreach (var relationship in entity.Relationships.Where(relationship =>
                         (relationship.Kind is "many-to-one" or "one-to-one") && entityNames.Contains(relationship.Target)))
            {
                var column = entity.Properties.FirstOrDefault(property =>
                    string.Equals(property.Name, relationship.Target + "Id", StringComparison.OrdinalIgnoreCase));

                if (column is null)
                {
                    continue;
                }

                var targetTable = RestNaming.Table(relationship.Target);
                foreignKeys.Add((column.Name,
                    $"    CONSTRAINT \"FK_{table}_{targetTable}_{column.Name}\" FOREIGN KEY (\"{column.Name}\") REFERENCES \"{targetTable}\" (\"Id\") ON DELETE SET NULL"));
            }

            lines.AddRange(foreignKeys.Select(foreignKey => foreignKey.Constraint));

            builder.AppendLine($"-- {entity.Description} (module: {entity.ModuleName})");
            builder.AppendLine($"CREATE TABLE \"{table}\" (");
            builder.AppendLine(string.Join(",\n", lines));
            builder.AppendLine(");");

            foreach (var foreignKey in foreignKeys)
            {
                builder.AppendLine($"CREATE INDEX \"IX_{table}_{foreignKey.Column}\" ON \"{table}\" (\"{foreignKey.Column}\");");
            }

            builder.AppendLine();
        }

        return builder.ToString().TrimEnd() + Environment.NewLine;
    }

    private static string MapType(string type) => type.TrimEnd('?') switch
    {
        "Guid" or "string" => "TEXT",
        "int" or "long" or "bool" => "INTEGER",
        "decimal" or "double" or "float" => "REAL",
        "DateTime" or "DateTimeOffset" or "DateOnly" or "TimeSpan" => "TEXT",
        _ => "TEXT"
    };
}
