using System.Text;
using EcoElement.Api.Endpoints;
using EcoElement.Infrastructure;
using EcoElement.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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
builder.Services.AddHealthChecks();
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

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://72.56.250.141")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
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

await DbSeeder.SeedAsync(app.Services);

app.Run();
