using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Blueprint.Api.Contracts;
using Blueprint.Api.Domain;
using Blueprint.Api.Infrastructure;

namespace Blueprint.Api.Generation.Llm;

/// <summary>
/// Seam للـ LLM: نفس الـ interface، وبيتفعّل بتغيير إعداد واحد (Blueprint:Generator = "llm").
/// محتاج مفتاح في environment variable (مش في الـ repo) وموديل متوافق مع OpenAI chat completions.
/// </summary>
public sealed class LlmBlueprintGenerator : IBlueprintGenerator
{
    private static readonly JsonSerializerOptions SerializerOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly LlmPromptBuilder _promptBuilder;
    private readonly BlueprintAssembler _assembler;

    public LlmBlueprintGenerator(
        HttpClient httpClient,
        IConfiguration configuration,
        LlmPromptBuilder promptBuilder,
        BlueprintAssembler assembler)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _promptBuilder = promptBuilder;
        _assembler = assembler;
    }

    public string Key => "llm";

    public async Task<BlueprintDocument> GenerateAsync(GenerateBlueprintRequest request, CancellationToken cancellationToken = default)
    {
        var apiKeyVariable = _configuration["Blueprint:Llm:ApiKeyEnvironmentVariable"] ?? "BLUEPRINT_LLM_API_KEY";
        var apiKey = Environment.GetEnvironmentVariable(apiKeyVariable);
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new BlueprintGenerationException(
                $"محرك الـ LLM متفعّل في الإعدادات، لكن مفتاح الـ API مش موجود. حدد environment variable اسمها {apiKeyVariable}، " +
                "أو رجّع Blueprint:Generator لـ rule-based.");
        }

        var baseUrl = (_configuration["Blueprint:Llm:BaseUrl"] ?? "https://api.openai.com/v1").TrimEnd('/');
        var model = _configuration["Blueprint:Llm:Model"] ?? "gpt-4o-mini";

        var payload = new
        {
            model,
            temperature = 0.2,
            response_format = new { type = "json_object" },
            messages = new object[]
            {
                new { role = "system", content = _promptBuilder.BuildSystemPrompt() },
                new { role = "user", content = _promptBuilder.BuildUserPrompt(request) }
            }
        };

        using var message = new HttpRequestMessage(HttpMethod.Post, $"{baseUrl}/chat/completions")
        {
            Content = JsonContent.Create(payload)
        };
        message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        using var response = await _httpClient.SendAsync(message, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new BlueprintGenerationException($"الـ LLM رجّع {(int)response.StatusCode}. راجع اسم الموديل والمفتاح والـ quota.");
        }

        var completion = JsonSerializer.Deserialize<ChatCompletionResponse>(body, SerializerOptions);
        var content = completion?.Choices.FirstOrDefault()?.Message.Content;
        if (string.IsNullOrWhiteSpace(content))
        {
            throw new BlueprintGenerationException("الـ LLM رجّع رد فاضي.");
        }

        LlmBlueprintPayload? parsed;
        try
        {
            parsed = JsonSerializer.Deserialize<LlmBlueprintPayload>(content, SerializerOptions);
        }
        catch (JsonException exception)
        {
            throw new BlueprintGenerationException("رد الـ LLM مش JSON صحيح.", exception);
        }

        if (parsed is null || parsed.Modules.Count == 0 || parsed.Entities.Count == 0)
        {
            throw new BlueprintGenerationException("رد الـ LLM ناقص: مفيش modules أو entities.");
        }

        var modules = parsed.Modules.Select(module => new ModuleSpec
        {
            Key = module.Key,
            Name = module.Name,
            NameAr = module.NameAr,
            Layer = string.IsNullOrWhiteSpace(module.Layer) ? "domain" : module.Layer,
            Purpose = module.Purpose,
            Responsibilities = module.Responsibilities
        }).ToList();

        var moduleNames = modules.ToDictionary(module => module.Key, module => module.Name, StringComparer.OrdinalIgnoreCase);

        var entities = parsed.Entities.Select(entity => new EntitySpec
        {
            Name = entity.Name,
            ModuleKey = entity.ModuleKey,
            ModuleName = moduleNames.GetValueOrDefault(entity.ModuleKey, entity.ModuleKey),
            Description = entity.Description,
            Properties = entity.Properties.Select(property => new PropertySpec
            {
                Name = property.Name,
                Type = property.Type,
                Note = property.Note,
                IsKey = property.IsKey,
                Required = property.Required
            }).ToList(),
            Relationships = entity.Relationships.Select(relationship => new RelationshipSpec
            {
                Kind = relationship.Kind,
                Target = relationship.Target,
                Description = relationship.Description
            }).ToList()
        }).ToList();

        var endpoints = parsed.Endpoints.Select(endpoint => new EndpointSpec
        {
            ModuleKey = endpoint.ModuleKey,
            ModuleName = moduleNames.GetValueOrDefault(endpoint.ModuleKey, endpoint.ModuleKey),
            Method = endpoint.Method.ToUpperInvariant(),
            Path = endpoint.Path,
            Summary = endpoint.Summary,
            AuthRequired = endpoint.AuthRequired
        }).ToList();

        var dependencies = parsed.Dependencies.Select(dependency => new DependencySpec
        {
            FromKey = dependency.From,
            From = moduleNames.GetValueOrDefault(dependency.From, dependency.From),
            ToKey = dependency.To,
            To = moduleNames.GetValueOrDefault(dependency.To, dependency.To),
            Kind = dependency.Kind,
            Reason = dependency.Reason
        }).ToList();

        var pack = new ArchetypePack
        {
            Key = "llm",
            Label = string.IsNullOrWhiteSpace(parsed.ProjectTypeLabel) ? "Blueprint من LLM" : parsed.ProjectTypeLabel
        };

        return _assembler.Assemble(
            request,
            pack,
            pack.Label,
            Scales.Resolve(request.Scale),
            modules,
            entities,
            endpoints,
            dependencies,
            [
                "الـ blueprint ده متولد بـ LLM، فالتفاصيل ممكن تختلف بين تشغيل وتاني. راجعه قبل ما تعتمد عليه.",
                "الـ roadmap والتقدير وتحليل الفجوات محسوبين محلياً من نفس الـ blueprint، مش من الموديل."
            ]);
    }

    private sealed class ChatCompletionResponse
    {
        [JsonPropertyName("choices")]
        public List<Choice> Choices { get; set; } = new();

        public sealed class Choice
        {
            [JsonPropertyName("message")]
            public Message Message { get; set; } = new();
        }

        public sealed class Message
        {
            [JsonPropertyName("content")]
            public string Content { get; set; } = string.Empty;
        }
    }

    private sealed class LlmBlueprintPayload
    {
        public string ProjectTypeLabel { get; set; } = string.Empty;
        public List<LlmModule> Modules { get; set; } = new();
        public List<LlmEntity> Entities { get; set; } = new();
        public List<LlmEndpoint> Endpoints { get; set; } = new();
        public List<LlmDependency> Dependencies { get; set; } = new();
    }

    private sealed class LlmModule
    {
        public string Key { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string NameAr { get; set; } = string.Empty;
        public string Layer { get; set; } = "domain";
        public string Purpose { get; set; } = string.Empty;
        public List<string> Responsibilities { get; set; } = new();
    }

    private sealed class LlmEntity
    {
        public string Name { get; set; } = string.Empty;
        public string ModuleKey { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public List<LlmProperty> Properties { get; set; } = new();
        public List<LlmRelationship> Relationships { get; set; } = new();
    }

    private sealed class LlmProperty
    {
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = "string";
        public string Note { get; set; } = string.Empty;
        public bool IsKey { get; set; }
        public bool Required { get; set; } = true;
    }

    private sealed class LlmRelationship
    {
        public string Kind { get; set; } = "one-to-many";
        public string Target { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
    }

    private sealed class LlmEndpoint
    {
        public string ModuleKey { get; set; } = string.Empty;
        public string Method { get; set; } = "GET";
        public string Path { get; set; } = string.Empty;
        public string Summary { get; set; } = string.Empty;
        public bool AuthRequired { get; set; } = true;
    }

    private sealed class LlmDependency
    {
        public string From { get; set; } = string.Empty;
        public string To { get; set; } = string.Empty;
        public string Kind { get; set; } = "sync";
        public string Reason { get; set; } = string.Empty;
    }
}
