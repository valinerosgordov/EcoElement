using System.Text;
using System.Threading.RateLimiting;
using EcoElement.Api.Endpoints;
using EcoElement.Infrastructure;
using EcoElement.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// Observability
var otlpEndpoint = builder.Configuration["Observability:OtlpEndpoint"] ?? "http://72.56.9.91:4317";
builder.AddObservability("eco-element", otlpEndpoint);

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? "Data Source=ecoelement.db";

builder.Services.AddInfrastructure(connectionString);
builder.Services.AddHealthChecks().AddCheck<EcoElement.Api.DbHealthCheck>("database");
builder.Services.AddOpenApi();

// JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"] ?? "EcoElement_SuperSecret_Key_2026_!@#$%^&*()_Change_In_Production";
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

// Allowed origins come from config (Cors:AllowedOrigins) so a new server/domain is
// a config change, not a code edit. Falls back to the dev + legacy prod origins.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173", "http://72.56.250.141"];
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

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
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
app.UseRateLimiter();
app.UseStaticFiles();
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

// SPA fallback — serve index.html for client-side routes
app.MapFallbackToFile("index.html");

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
