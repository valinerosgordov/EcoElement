using System.Net;
using System.Security.Claims;
using EcoElement.Api.Endpoints;
using EcoElement.Application.Common;
using EcoElement.Application.Services;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Interfaces;
using FluentAssertions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using NSubstitute;

namespace EcoElement.Tests.Infrastructure;

public sealed class PaymentAccessTests
{
    [Fact]
    public async Task PaymentEndpoints_RequireOwnerAdminOrOrderScopedToken()
    {
        var ct = TestContext.Current.CancellationToken;
        var token = OrderPaymentToken.Create();
        var orders = Substitute.For<IOrderRepository>();
        orders.GetByIdAsync(1, Arg.Any<CancellationToken>()).Returns(new Order
        {
            Id = 1, UserId = 42, TotalAmount = 350m, PaymentAccessTokenHash = OrderPaymentToken.Hash(token),
        });
        orders.GetByIdAsync(2, Arg.Any<CancellationToken>()).Returns(new Order
        {
            Id = 2, PaymentAccessTokenHash = OrderPaymentToken.Hash(OrderPaymentToken.Create()),
        });
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Services.AddSingleton(orders);
        builder.Services.AddSingleton(Substitute.For<IPaymentRepository>());
        builder.Services.AddSingleton(Substitute.For<IProductRepository>());
        builder.Services.AddSingleton(Substitute.For<IPaymentGateway>());
        builder.Services.AddSingleton(Substitute.For<IUnitOfWork>());
        builder.Services.AddScoped<PaymentService>();
        builder.Services.AddScoped<BonusService>();
        builder.Services.AddSingleton(Substitute.For<IBonusRepository>());
        builder.Services.AddSingleton(Substitute.For<IUserRepository>());
        builder.Services.AddScoped<OrderPaymentAccess>();
        builder.Services.AddRateLimiter(options => options.AddFixedWindowLimiter("public-write", limiter =>
        {
            limiter.PermitLimit = 100; limiter.Window = TimeSpan.FromMinutes(1);
        }));
        await using var app = builder.Build();
        app.UseRouting();
        app.UseRateLimiter();
        app.Use(async (context, next) =>
        {
            if (context.Request.Headers.TryGetValue("X-Test-User", out var user))
                context.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, user.ToString())], "test"));
            if (context.Request.Headers.ContainsKey("X-Test-Admin"))
                context.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, "Admin")], "test"));
            await next(context);
        });
        app.MapPaymentEndpoints();
        await app.StartAsync(ct);
        using var client = app.GetTestClient();

        (await client.GetAsync("/api/payments/orders/1/status", ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await client.PostAsync("/api/payments/orders/1", null, ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        client.DefaultRequestHeaders.Add("X-Order-Token", OrderPaymentToken.Create());
        (await client.GetAsync("/api/payments/orders/1/status", ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        client.DefaultRequestHeaders.Remove("X-Order-Token");
        client.DefaultRequestHeaders.Add("X-Order-Token", token);
        var allowed = await client.GetAsync("/api/payments/orders/1/status", ct);
        allowed.StatusCode.Should().Be(HttpStatusCode.OK);
        allowed.Headers.CacheControl!.NoStore.Should().BeTrue();
        // A token for one order cannot be used for a different sequential ID.
        (await client.GetAsync("/api/payments/orders/2/status", ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        client.DefaultRequestHeaders.Remove("X-Order-Token");
        client.DefaultRequestHeaders.Add("X-Test-User", "43");
        (await client.GetAsync("/api/payments/orders/1/status", ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        client.DefaultRequestHeaders.Remove("X-Test-User");
        client.DefaultRequestHeaders.Add("X-Test-User", "42");
        (await client.GetAsync("/api/payments/orders/1/status", ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        client.DefaultRequestHeaders.Remove("X-Test-User");
        client.DefaultRequestHeaders.Add("X-Test-Admin", "true");
        (await client.GetAsync("/api/payments/orders/1/status", ct)).StatusCode.Should().Be(HttpStatusCode.OK);
        (await client.GetAsync("/api/payments/orders/999/status", ct)).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
