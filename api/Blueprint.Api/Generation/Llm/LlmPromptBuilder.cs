using System.Text;
using Blueprint.Api.Contracts;

namespace Blueprint.Api.Generation.Llm;

/// <summary>
/// بيبني الـ prompt اللي بيتبعت للموديل. الـ schema هنا لازم تفضل متطابقة مع
/// الـ DTOs في LlmBlueprintGenerator.
/// </summary>
public sealed class LlmPromptBuilder
{
    public string BuildSystemPrompt()
    {
        var builder = new StringBuilder();
        builder.AppendLine("You are a senior software architect. You turn a short project idea into a technical blueprint.");
        builder.AppendLine("Answer with a single JSON object only, no markdown fences, in this exact shape:");
        builder.AppendLine("{");
        builder.AppendLine("  \"projectTypeLabel\": string,");
        builder.AppendLine("  \"modules\": [{ \"key\": string, \"name\": string, \"nameAr\": string, \"layer\": \"domain\"|\"platform\", \"purpose\": string, \"responsibilities\": [string] }],");
        builder.AppendLine("  \"entities\": [{ \"name\": string, \"moduleKey\": string, \"description\": string, \"properties\": [{ \"name\": string, \"type\": string, \"note\": string, \"isKey\": bool, \"required\": bool }], \"relationships\": [{ \"kind\": \"one-to-many\"|\"many-to-one\"|\"one-to-one\"|\"many-to-many\", \"target\": string, \"description\": string }] }],");
        builder.AppendLine("  \"endpoints\": [{ \"moduleKey\": string, \"method\": string, \"path\": string, \"summary\": string, \"authRequired\": bool }],");
        builder.AppendLine("  \"dependencies\": [{ \"from\": string, \"to\": string, \"kind\": \"sync\"|\"event\"|\"read-model\", \"reason\": string }]");
        builder.AppendLine("}");
        builder.AppendLine("Rules:");
        builder.AppendLine("- Module names, entity names, property names and endpoint paths stay in English (technical terms).");
        builder.AppendLine("- Purpose, description, summary and reason fields are written in Egyptian Arabic.");
        builder.AppendLine("- 'from' and 'to' in dependencies are module keys. Never let a module depend on itself.");
        builder.AppendLine("- Every relationship target must be an entity name that exists in the entities list.");
        builder.AppendLine("- Paths start with /api/ and use kebab-case plural resources, with {id} for a single item.");
        return builder.ToString();
    }

    public string BuildUserPrompt(GenerateBlueprintRequest request)
    {
        var builder = new StringBuilder();
        builder.AppendLine("Project description:");
        builder.AppendLine(request.Description.Trim());
        builder.AppendLine();
        builder.AppendLine($"Project type hint: {request.ProjectType ?? "auto"}");
        builder.AppendLine($"Scale hint: {request.Scale ?? "medium"}");
        return builder.ToString();
    }
}
