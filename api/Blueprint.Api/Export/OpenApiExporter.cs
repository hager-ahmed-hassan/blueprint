using System.Text.Encodings.Web;
using System.Text.Json;
using Blueprint.Api.Domain;
using Blueprint.Api.Generation;

namespace Blueprint.Api.Export;

/// <summary>بيبني OpenAPI 3.0 spec من الـ endpoints والـ entities اللي اتولدت.</summary>
public sealed class OpenApiExporter
{
    private static readonly JsonSerializerOptions Options = new()
    {
        WriteIndented = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    public string Build(BlueprintDocument document)
    {
        var resourceToEntity = document.Entities
            .GroupBy(entity => RestNaming.Resource(entity.Name), StringComparer.OrdinalIgnoreCase)
            .ToDictionary(group => group.Key, group => group.First(), StringComparer.OrdinalIgnoreCase);

        var paths = new Dictionary<string, object?>();
        foreach (var endpoint in document.Endpoints)
        {
            if (!paths.TryGetValue(endpoint.Path, out var existing) || existing is not Dictionary<string, object?> operations)
            {
                operations = new Dictionary<string, object?>();
                paths[endpoint.Path] = operations;
            }

            operations[endpoint.Method.ToLowerInvariant()] = BuildOperation(document, endpoint, resourceToEntity);
        }

        var schemas = document.Entities.ToDictionary(
            entity => entity.Name,
            entity => (object?)BuildSchema(entity),
            StringComparer.OrdinalIgnoreCase);

        var root = new Dictionary<string, object?>
        {
            ["openapi"] = "3.0.3",
            ["info"] = new Dictionary<string, object?>
            {
                ["title"] = document.Title,
                ["description"] = $"OpenAPI spec متولد من Blueprint. {document.ProjectTypeLabel} — {document.ScaleLabel}.",
                ["version"] = "1.0.0"
            },
            ["servers"] = new object[]
            {
                new Dictionary<string, object?> { ["url"] = "http://localhost:5080", ["description"] = "Local development" }
            },
            ["tags"] = document.Modules.Select(module => (object?)new Dictionary<string, object?>
            {
                ["name"] = module.Name,
                ["description"] = module.Purpose
            }).ToArray(),
            ["paths"] = paths,
            ["components"] = new Dictionary<string, object?>
            {
                ["schemas"] = schemas,
                ["securitySchemes"] = new Dictionary<string, object?>
                {
                    ["bearerAuth"] = new Dictionary<string, object?>
                    {
                        ["type"] = "http",
                        ["scheme"] = "bearer",
                        ["bearerFormat"] = "JWT"
                    }
                }
            }
        };

        return JsonSerializer.Serialize(root, Options);
    }

    private static Dictionary<string, object?> BuildOperation(
        BlueprintDocument document,
        EndpointSpec endpoint,
        IReadOnlyDictionary<string, EntitySpec> resourceToEntity)
    {
        var entity = FindEntity(endpoint.Path, resourceToEntity);
        var operation = new Dictionary<string, object?>
        {
            ["tags"] = new[] { endpoint.ModuleName },
            ["summary"] = endpoint.Summary,
            ["operationId"] = BuildOperationId(endpoint),
            ["security"] = endpoint.AuthRequired
                ? new object[] { new Dictionary<string, object?> { ["bearerAuth"] = Array.Empty<string>() } }
                : Array.Empty<object>(),
            ["responses"] = BuildResponses(endpoint, entity)
        };

        if (endpoint.Path.Contains("{id}", StringComparison.OrdinalIgnoreCase))
        {
            operation["parameters"] = new object[]
            {
                new Dictionary<string, object?>
                {
                    ["name"] = "id",
                    ["in"] = "path",
                    ["required"] = true,
                    ["schema"] = new Dictionary<string, object?> { ["type"] = "string", ["format"] = "uuid" }
                }
            };
        }

        if (endpoint.Method is "POST" or "PUT" or "PATCH" && entity is not null)
        {
            operation["requestBody"] = new Dictionary<string, object?>
            {
                ["required"] = true,
                ["content"] = new Dictionary<string, object?>
                {
                    ["application/json"] = new Dictionary<string, object?>
                    {
                        ["schema"] = Ref(entity.Name)
                    }
                }
            };
        }

        return operation;
    }

    private static Dictionary<string, object?> BuildResponses(EndpointSpec endpoint, EntitySpec? entity)
    {
        var responses = new Dictionary<string, object?>();

        switch (endpoint.Method)
        {
            case "POST":
                responses["201"] = new Dictionary<string, object?>
                {
                    ["description"] = "تم الإنشاء",
                    ["content"] = Json(entity is null ? new Dictionary<string, object?> { ["type"] = "object" } : Ref(entity.Name))
                };
                break;
            case "DELETE":
                responses["204"] = new Dictionary<string, object?> { ["description"] = "تم الحذف" };
                break;
            case "GET" when endpoint.Path.Contains("{id}", StringComparison.OrdinalIgnoreCase):
                responses["200"] = new Dictionary<string, object?>
                {
                    ["description"] = "العنصر المطلوب",
                    ["content"] = Json(entity is null ? new Dictionary<string, object?> { ["type"] = "object" } : Ref(entity.Name))
                };
                responses["404"] = ProblemResponse("مش موجود");
                break;
            case "GET":
                responses["200"] = new Dictionary<string, object?>
                {
                    ["description"] = "قائمة العناصر",
                    ["content"] = Json(new Dictionary<string, object?>
                    {
                        ["type"] = "array",
                        ["items"] = entity is null ? new Dictionary<string, object?> { ["type"] = "object" } : Ref(entity.Name)
                    })
                };
                break;
            default:
                responses["200"] = new Dictionary<string, object?>
                {
                    ["description"] = "تم التنفيذ",
                    ["content"] = Json(entity is null ? new Dictionary<string, object?> { ["type"] = "object" } : Ref(entity.Name))
                };
                break;
        }

        responses["400"] = ProblemResponse("البيانات المرسلة غير صحيحة");
        if (endpoint.AuthRequired)
        {
            responses["401"] = ProblemResponse("مش مصرح");
        }

        return responses;
    }

    private static Dictionary<string, object?> ProblemResponse(string description) => new()
    {
        ["description"] = description,
        ["content"] = Json(new Dictionary<string, object?> { ["type"] = "object" })
    };

    private static Dictionary<string, object?> Json(object? schema) => new()
    {
        ["application/json"] = new Dictionary<string, object?> { ["schema"] = schema }
    };

    private static Dictionary<string, object?> Ref(string schemaName) => new()
    {
        ["$ref"] = $"#/components/schemas/{schemaName}"
    };

    private static EntitySpec? FindEntity(string path, IReadOnlyDictionary<string, EntitySpec> resourceToEntity)
    {
        var segments = path.Trim('/').Split('/');
        if (segments.Length < 2 || !segments[0].Equals("api", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        return resourceToEntity.GetValueOrDefault(segments[1]);
    }

    private static string BuildOperationId(EndpointSpec endpoint)
    {
        var path = endpoint.Path.Replace("/api/", string.Empty, StringComparison.OrdinalIgnoreCase)
            .Replace("{id}", "by-id", StringComparison.OrdinalIgnoreCase)
            .Replace('/', '-')
            .Replace('{', '-')
            .Replace('}', '-')
            .Trim('-');

        return $"{endpoint.Method.ToLowerInvariant()}-{path}";
    }

    private static Dictionary<string, object?> BuildSchema(EntitySpec entity)
    {
        var properties = new Dictionary<string, object?>();
        foreach (var property in entity.Properties)
        {
            properties[CamelCase(property.Name)] = PropertySchema(property);
        }

        return new Dictionary<string, object?>
        {
            ["type"] = "object",
            ["description"] = entity.Description,
            ["properties"] = properties,
            ["required"] = entity.Properties
                .Where(property => property.Required && !property.Type.EndsWith('?') && !property.IsKey)
                .Select(property => CamelCase(property.Name))
                .ToArray()
        };
    }

    private static Dictionary<string, object?> PropertySchema(PropertySpec property)
    {
        var schema = property.Type.TrimEnd('?') switch
        {
            "Guid" => new Dictionary<string, object?> { ["type"] = "string", ["format"] = "uuid" },
            "int" => new Dictionary<string, object?> { ["type"] = "integer", ["format"] = "int32" },
            "long" => new Dictionary<string, object?> { ["type"] = "integer", ["format"] = "int64" },
            "decimal" or "double" or "float" => new Dictionary<string, object?> { ["type"] = "number" },
            "bool" => new Dictionary<string, object?> { ["type"] = "boolean" },
            "DateTime" or "DateTimeOffset" => new Dictionary<string, object?> { ["type"] = "string", ["format"] = "date-time" },
            "DateOnly" => new Dictionary<string, object?> { ["type"] = "string", ["format"] = "date" },
            _ => new Dictionary<string, object?> { ["type"] = "string" }
        };

        if (!string.IsNullOrWhiteSpace(property.Note))
        {
            schema["description"] = property.Note;
        }

        if (property.Type.EndsWith('?'))
        {
            schema["nullable"] = true;
        }

        return schema;
    }

    private static string CamelCase(string value) =>
        string.IsNullOrEmpty(value) ? value : char.ToLowerInvariant(value[0]) + value[1..];
}
