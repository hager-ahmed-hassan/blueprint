namespace Blueprint.Api.Generation;

public sealed class ModuleTemplate
{
    public string Key = string.Empty;
    public string Name = string.Empty;
    public string NameAr = string.Empty;
    public string Layer = "domain";
    public string Purpose = string.Empty;
    public string[] Responsibilities = [];
}

public sealed class PropertyTemplate
{
    public string Name = string.Empty;
    public string Type = "string";
    public string Note = string.Empty;
    public bool IsKey;
    public bool Required = true;

    public PropertyTemplate()
    {
    }

    public PropertyTemplate(string name, string type, string note, bool isKey = false, bool required = true)
    {
        Name = name;
        Type = type;
        Note = note;
        IsKey = isKey;
        Required = required;
    }
}

public sealed class RelationshipTemplate
{
    public string Kind = "one-to-many";
    public string Target = string.Empty;
    public string Description = string.Empty;

    public RelationshipTemplate()
    {
    }

    public RelationshipTemplate(string kind, string target, string description)
    {
        Kind = kind;
        Target = target;
        Description = description;
    }
}

public sealed class EntityTemplate
{
    public string Name = string.Empty;
    public string ModuleKey = string.Empty;
    public string Description = string.Empty;
    public bool IsAggregate = true;
    public PropertyTemplate[] Properties = [];
    public RelationshipTemplate[] Relationships = [];
}

public sealed class EndpointTemplate
{
    public string ModuleKey = string.Empty;
    public string Method = "GET";
    public string Path = string.Empty;
    public string Summary = string.Empty;
    public bool AuthRequired = true;

    public EndpointTemplate()
    {
    }

    public EndpointTemplate(string moduleKey, string method, string path, string summary, bool authRequired = true)
    {
        ModuleKey = moduleKey;
        Method = method;
        Path = path;
        Summary = summary;
        AuthRequired = authRequired;
    }
}

public sealed class DependencyTemplate
{
    public string From = string.Empty;
    public string To = string.Empty;
    public string Kind = "sync";
    public string Reason = string.Empty;

    public DependencyTemplate()
    {
    }

    public DependencyTemplate(string from, string to, string kind, string reason)
    {
        From = from;
        To = to;
        Kind = kind;
        Reason = reason;
    }
}

/// <summary>حزمة نوع مشروع: modules + entities + endpoints زيادة + dependencies.</summary>
public sealed class ArchetypePack
{
    public string Key = string.Empty;
    public string Label = string.Empty;
    public string[] Keywords = [];
    public ModuleTemplate[] Modules = [];
    public EntityTemplate[] Entities = [];
    public EndpointTemplate[] ExtraEndpoints = [];
    public DependencyTemplate[] Dependencies = [];
}

public sealed record ScaleOption(string Key, string Label);

public static class Scales
{
    public static readonly ScaleOption[] All =
    [
        new("small", "صغير (MVP)"),
        new("medium", "متوسط"),
        new("large", "كبير (Enterprise)")
    ];

    public static ScaleOption Resolve(string? key)
    {
        return All.FirstOrDefault(option => option.Key == key?.Trim().ToLowerInvariant()) ?? All[1];
    }
}
