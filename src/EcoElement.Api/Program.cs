using System.Text;
using System.Threading.RateLimiting;
using EcoElement.Api.Endpoints;
using EcoElement.Infrastructure;
using EcoElement.Infrastructure.Auth;
using EcoElement.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// Observability: telemetry ships only when the endpoint is configured. No fallback —
// the former central collector host is decommissioned and must not receive data.
var otlpEndpoint = builder.Configuration["Observability:OtlpEndpoint"];
if (!string.IsNullOrWhiteSpace(otlpEndpoint))
    builder.AddObservability("eco-element", otlpEndpoint);

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? "Data Source=ecoelement.db";

builder.Services.AddInfrastructure(connectionString);
builder.Services.AddSingleton<EcoElement.Api.DatabaseInitializationState>();
builder.Services.AddHealthChecks().AddCheck<EcoElement.Api.DbHealthCheck>("database");
builder.Services.AddOpenApi();

// JWT Authentication. Fail fast in non-Development if the key is missing/weak instead
// of silently signing tokens with a well-known fallback (which is forgeable).
var jwtSettings = JwtSettings.FromConfiguration(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddSingleton(jwtSettings);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key)),
            ClockSkew = TimeSpan.Zero,
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Admin", policy =>
        policy.RequireRole("Admin"));
});

// Allowed origins come from config (Cors:AllowedOrigins) so a new server/domain is a
// config change, not a code edit. Dev fallback only (the old prod IP is decommissioned).
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173"];
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Behind a reverse proxy (nginx on the new server) the real client IP + scheme arrive in
// X-Forwarded-*. Enable only when Proxy:Enabled=true so a direct bind can't be IP-spoofed.
if (builder.Configuration.GetValue<bool>("Proxy:Enabled"))
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        // Retain the framework's loopback trust list: nginx connects locally.
        // Never accept forwarding headers from arbitrary remote senders.
    });
}

// Global request-timeout ceiling so no request can hang indefinitely (delivery endpoints
// still apply their own tighter per-provider budget).
builder.Services.AddRequestTimeouts(options =>
    options.DefaultPolicy = new RequestTimeoutPolicy { Timeout = TimeSpan.FromSeconds(30) });

// Rate limiting: protect auth (brute force) and anonymous public writes (spam).
// Partitioned per client IP; rejected requests get 429.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    static string ClientKey(HttpContext http) =>
        http.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
        !http.Request.Path.StartsWithSegments("/api")
        ? RateLimitPartition.GetNoLimiter("static-content")
        : RateLimitPartition.GetFixedWindowLimiter(ClientKey(http), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 120,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        }));

    options.AddPolicy("auth", http =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(http), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        }));

    options.AddPolicy("public-write", http =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(http), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        }));

    // Delivery calc hits paid external APIs — cap it tighter than the global limit.
    options.AddPolicy("delivery", http =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(http), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 20,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        }));
});

var app = builder.Build();

if (app.Configuration.GetValue<bool>("Proxy:Enabled"))
    app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();

// index.html references content-hashed /assets/* bundles. Without an explicit
// Cache-Control the browser applies heuristic freshness (~10% of the file's age)
// and can keep an index.html that points at bundles a deploy has already deleted
// — a blank page until a hard refresh. no-cache + ETag = conditional GET, 304.
var spaFileOptions = new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        if (ctx.File.Name.Equals("index.html", StringComparison.OrdinalIgnoreCase))
            ctx.Context.Response.Headers.CacheControl = "no-cache";

        var path = ctx.Context.Request.Path.Value;
        var suffix = Path.GetFileNameWithoutExtension(ctx.File.Name).Split('-').LastOrDefault();
        if (path?.StartsWith("/products/", StringComparison.OrdinalIgnoreCase) == true
            && suffix is { Length: 8 } && suffix.All(Uri.IsHexDigit))
            ctx.Context.Response.Headers.CacheControl = "public,max-age=31536000,immutable";
    },
};

// Large imported videos live outside wwwroot so deployments do not copy or remove them.
// Media:Path is optional; production supplies it through the service environment.
var mediaPath = app.Configuration["Media:Path"];
if (!string.IsNullOrWhiteSpace(mediaPath))
{
    var mediaFiles = new PhysicalFileProvider(Path.GetFullPath(mediaPath, app.Environment.ContentRootPath));
    app.Lifetime.ApplicationStopped.Register(mediaFiles.Dispose);
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = mediaFiles,
        RequestPath = "/media",
    });
}

app.UseStaticFiles(spaFileOptions);

// YooKassa callback alias: the merchant cabinet is already configured with the
// WordPress-style URL (POST /?yookassa=callback). The SPA static-files middleware
// would answer that POST with 405, so the branch must run before it. GET / keeps
// serving the SPA.
app.MapWhen(
    ctx => HttpMethods.IsPost(ctx.Request.Method)
        && ctx.Request.Path == "/"
        && string.Equals(ctx.Request.Query["yookassa"], "callback", StringComparison.Ordinal),
    branch => branch.Run(async ctx =>
    {
        await (await PaymentEndpoints.HandleNotificationAsync(ctx)).ExecuteAsync(ctx);
    }));
// Files and video range requests must not consume API quotas or a 30-second API timeout.
app.UseRequestTimeouts();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapProductEndpoints();
app.MapReviewEndpoints();
app.MapInquiryEndpoints();
app.MapContentEndpoints();
app.MapAuthEndpoints();
app.MapOrderEndpoints();
app.MapPaymentEndpoints();
app.MapAdminEndpoints();
app.MapDocumentEndpoints();
app.MapDeliveryEndpoints();
app.MapSiteTextEndpoints();
app.MapCheckoutOptionsEndpoints();
app.MapEmailSettingsEndpoints();
app.MapBonusEndpoints();
app.MapBlogEndpoints();
app.MapAdminBlogEndpoints();

app.MapHealthChecks("/health");

// SPA fallback — serve index.html for client-side routes (same no-cache rule).
app.MapFallbackToFile("index.html", spaFileOptions);

try
{
    await DbSeeder.SeedAsync(app.Services);
    app.Services.GetRequiredService<EcoElement.Api.DatabaseInitializationState>().MarkCompleted();
}
catch (Exception ex)
{
    // Don't let a seeding/schema failure crash the whole host (which also serves the
    // SPA). The app starts; /health reports the database as unhealthy for monitoring.
    app.Logger.LogCritical(ex, "Database seeding failed on startup — check schema/connection. /health will report unhealthy.");
}

app.Run();
