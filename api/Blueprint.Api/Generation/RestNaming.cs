using System.Text;
using System.Text.RegularExpressions;

namespace Blueprint.Api.Generation;

internal static partial class RestNaming
{
    /// <summary>OrderItem =&gt; order-items</summary>
    public static string Resource(string entityName) => Pluralize(ToKebab(entityName));

    public static string Table(string entityName) => PluralizePascal(entityName);

    public static string ToKebab(string value)
    {
        var builder = new StringBuilder();
        for (var i = 0; i < value.Length; i++)
        {
            var current = value[i];
            if (char.IsUpper(current) && i > 0 && value[i - 1] != '-')
            {
                builder.Append('-');
            }

            builder.Append(char.ToLowerInvariant(current));
        }

        return builder.ToString();
    }

    public static string Pluralize(string kebab)
    {
        if (kebab.EndsWith("y", StringComparison.Ordinal) && kebab.Length > 1 && !"aeiou".Contains(kebab[^2]))
        {
            return kebab[..^1] + "ies";
        }

        if (kebab.EndsWith("s", StringComparison.Ordinal)
            || kebab.EndsWith("x", StringComparison.Ordinal)
            || kebab.EndsWith("ch", StringComparison.Ordinal)
            || kebab.EndsWith("sh", StringComparison.Ordinal))
        {
            return kebab + "es";
        }

        return kebab + "s";
    }

    public static string PluralizePascal(string name)
    {
        if (name.EndsWith("y", StringComparison.Ordinal) && name.Length > 1 && !"aeiouAEIOU".Contains(name[^2]))
        {
            return name[..^1] + "ies";
        }

        if (name.EndsWith("s", StringComparison.Ordinal)
            || name.EndsWith("x", StringComparison.Ordinal)
            || name.EndsWith("ch", StringComparison.Ordinal)
            || name.EndsWith("sh", StringComparison.Ordinal))
        {
            return name + "es";
        }

        return name + "s";
    }

    /// <summary>اسم نضيف يصلح كـ node id في Mermaid.</summary>
    public static string Identifier(string value)
    {
        var cleaned = NonIdentifierCharacters().Replace(value, "_");
        return cleaned.Trim('_');
    }

    [GeneratedRegex("[^A-Za-z0-9_]")]
    private static partial Regex NonIdentifierCharacters();
}
