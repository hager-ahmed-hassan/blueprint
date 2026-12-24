using System.Reflection;
using Blueprint.Api.Data;
using Blueprint.Api.Export;
using Blueprint.Api.Generation;
using Blueprint.Api.Generation.Llm;
using Blueprint.Api.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Validation errors come back in the same shape as every other error, with Arabic messages.
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(entry => entry.Value is { Errors.Count: > 0 })
            .ToDictionary(
                entry => entry.Key,
                entry => entry.Value!.Errors
                    .Select(error => string.IsNullOrWhiteSpace(error.ErrorMessage)
                        ? "قيمة غير صحيحة."
                        : error.ErrorMessage)
                    .ToArray());

        var problem = new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "البيانات المرسلة غير صحيحة.",
            Detail = "راجع الحقول المطلوبة وحاول تاني.",
            Instance = context.HttpContext.Request.Path
        };
        problem.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
        return new BadRequestObjectResult(problem);
    };
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Blueprint API",
        Version = "v1",
        Description = "من فكرة مكتوبة إلى Blueprint تقني: modules، entities، API endpoints، dependencies، roadmap، وتحليل للفجوات."
    });

    var xmlPath = Path.Combine(AppContext.BaseDirectory, $"{Assembly.GetExecutingAssembly().GetName().Name}.xml");
    if (File.Exists(xmlPath))
    {
        options.IncludeXmlComments(xmlPath);
    }

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "JWT للـ endpoints المحمية (مش مفعّل في v1)."
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var connectionString = builder.Configuration.GetConnectionString("Default") ?? "Data Source=blueprint.db";
builder.Services.AddDbContext<BlueprintDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddScoped<IBlueprintRepository, EfBlueprintRepository>();

builder.Services.AddSingleton<MermaidBuilder>();
builder.Services.AddSingleton<RoadmapBuilder>();
builder.Services.AddSingleton<GapAnalyzer>();
builder.Services.AddSingleton<BlueprintAssembler>();
builder.Services.AddSingleton<SqlSchemaExporter>();
builder.Services.AddSingleton<OpenApiExporter>();
builder.Services.AddSingleton<MermaidExporter>();
builder.Services.AddSingleton<ExportBundleBuilder>();

// The generation engine sits behind one interface: swap the rule-based implementation
// for the LLM one with a config value, nothing else in the app changes.
var generatorMode = builder.Configuration["Blueprint:Generator"] ?? "rule-based";
if (string.Equals(generatorMode, "llm", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddSingleton<LlmPromptBuilder>();
    builder.Services.AddHttpClient<IBlueprintGenerator, LlmBlueprintGenerator>(client =>
    {
        client.Timeout = TimeSpan.FromSeconds(120);
    });
}
else
{
    builder.Services.AddSingleton<IBlueprintGenerator, RuleBasedBlueprintGenerator>();
}

// الـ origins المسموح لها من الـ configuration، عشان الـ frontend المنشور يشتغل من غير تعديل كود:
// BLUEPRINT_ALLOWED_ORIGINS (مفصولة بفاصلة) أو Blueprint:AllowedOrigins في appsettings.
var defaultOrigins = new[]
{
    "http://localhost:4200",
    "http://127.0.0.1:4200",
    "http://localhost:8080"
};
var configuredOrigins = Environment.GetEnvironmentVariable("BLUEPRINT_ALLOWED_ORIGINS")
    ?? builder.Configuration["Blueprint:AllowedOrigins"];
var allowedOrigins = string.IsNullOrWhiteSpace(configuredOrigins)
    ? defaultOrigins
    : configuredOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("web", policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod());
});

// نسخة العرض: الحذف مقفول + blueprint تجريبي. مقفولة افتراضياً.
var demoMode = builder.Configuration.GetValue<bool>("Blueprint:DemoMode");
builder.Services.AddSingleton(new DemoModeOptions(demoMode));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<BlueprintDbContext>();
    db.Database.EnsureCreated();
}

if (demoMode)
{
    await DemoSeeder.EnsureSampleBlueprintAsync(app.Services);
}

app.UseExceptionHandler();
app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Blueprint API v1");
    options.DocumentTitle = "Blueprint API";
});

app.UseCors("web");
app.MapControllers();
app.MapGet("/health", () => Results.Json(new { status = "ok" }));

app.Run();

/// <summary>Entry point marker, used by the integration tests.</summary>
public partial class Program;
