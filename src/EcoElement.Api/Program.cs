using System.Text;
using System.Threading.RateLimiting;
using EcoElement.Api.Endpoints;
using EcoElement.Infrastructure;
using EcoElement.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.RateLimiting;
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
builder.Services.AddHealthChecks().AddCheck<EcoElement.Api.DbHealthCheck>("database");
builder.Services.AddOpenApi();

// JWT Authentication. Fail fast in non-Development if the key is missing/weak instead
// of silently signing tokens with a well-known fallback (which is forgeable).
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
{
    if (!builder.Environment.IsDevelopment())
        throw new InvalidOperationException("Jwt:Key is missing or shorter than 32 chars — set a strong key in configuration.");
    jwtKey = "EcoElement_Dev_Only_Insecure_Signing_Key_0123456789";
}
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "EcoElement",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "EcoElement",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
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
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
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
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(http), _ => new FixedWindowRateLimiterOptions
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

app.UseRequestTimeouts();
app.UseCors();
app.UseRateLimiter();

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
    },
};

app.UseStaticFiles(spaFileOptions);
app.UseAuthentication();
app.UseAuthorization();

app.MapProductEndpoints();
app.MapReviewEndpoints();
app.MapInquiryEndpoints();
app.MapContentEndpoints();
app.MapAuthEndpoints();
app.MapOrderEndpoints();
app.MapAdminEndpoints();
app.MapDeliveryEndpoints();
app.MapSiteTextEndpoints();
app.MapBonusEndpoints();
app.MapBlogEndpoints();
app.MapAdminBlogEndpoints();

app.MapHealthChecks("/health");

// SPA fallback — serve index.html for client-side routes (same no-cache rule).
app.MapFallbackToFile("index.html", spaFileOptions);

try
{
    await DbSeeder.SeedAsync(app.Services);
}
catch (Exception ex)
{
    // Don't let a seeding/schema failure crash the whole host (which also serves the
    // SPA). The app starts; /health reports the database as unhealthy for monitoring.
    app.Logger.LogCritical(ex, "Database seeding failed on startup — check schema/connection. /health will report unhealthy.");
}

app.Run();
