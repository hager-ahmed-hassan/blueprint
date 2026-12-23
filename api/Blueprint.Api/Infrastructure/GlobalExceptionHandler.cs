using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Blueprint.Api.Infrastructure;

/// <summary>بيرجع كل الأخطاء غير المتوقعة في شكل ProblemDetails موحد وبرسالة عربية.</summary>
public sealed class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        _logger.LogError(exception, "Unhandled exception on {Path}", httpContext.Request.Path);

        var status = exception is BlueprintGenerationException
            ? StatusCodes.Status502BadGateway
            : StatusCodes.Status500InternalServerError;

        var problem = new ProblemDetails
        {
            Status = status,
            Title = exception is BlueprintGenerationException
                ? "محرك التوليد رجّع خطأ."
                : "حدث خطأ غير متوقع في السيرفر.",
            Detail = exception is BlueprintGenerationException || httpContext.RequestServices
                .GetRequiredService<IWebHostEnvironment>().IsDevelopment()
                ? exception.Message
                : "جرّب تاني، ولو الخطأ فضل موجود راجع الـ logs.",
            Instance = httpContext.Request.Path
        };
        problem.Extensions["traceId"] = httpContext.TraceIdentifier;

        httpContext.Response.StatusCode = status;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }
}

/// <summary>خطأ بيطلع من محرك التوليد (مثلاً LLM مش متظبط).</summary>
public sealed class BlueprintGenerationException : Exception
{
    public BlueprintGenerationException(string message, Exception? inner = null) : base(message, inner)
    {
    }
}
