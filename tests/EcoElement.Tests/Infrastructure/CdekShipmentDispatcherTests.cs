using EcoElement.Application.Common;
using EcoElement.Domain.Entities;
using EcoElement.Domain.Enums;
using EcoElement.Infrastructure.Delivery;
using EcoElement.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace EcoElement.Tests.Infrastructure;

public sealed class CdekShipmentDispatcherTests
{
    [Theory]
    [InlineData(false, true, false, true)]
    [InlineData(true, false, false, true)]
    [InlineData(true, true, true, true)]
    [InlineData(true, true, false, false)]
    public async Task OnlyEnabledPaidNonCancelledNewCdekOrdersAreSubmitted(bool enabled, bool paid, bool cancelled, bool hasDelivery)
    {
        await using var fixture = await Fixture.CreateAsync();
        await fixture.AddOrderAsync(paid, cancelled, hasDelivery);
        fixture.Gateway.IsShipmentEnabled = enabled;
        await fixture.Dispatcher.ProcessBatchAsync(TestContext.Current.CancellationToken);
        fixture.Gateway.SubmitCalls.Should().Be(0);
        fixture.Gateway.FindCalls.Should().Be(0);
    }

    [Fact]
    public async Task AcceptedResponseRemainsPendingUntilTrackingIsConfirmed_AndNeverPostsTwice()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.Submit = async () =>
        {
            var persisted = await fixture.ReadAsync(id);
            persisted.Status.Should().Be(DeliverySubmissionStatus.Submitting);
            persisted.RequestJson.Should().Be("{\"number\":\"frozen\"}");
            return new(CdekShipmentState.Accepted, "uuid");
        };
        await fixture.Dispatcher.ProcessBatchAsync();
        (await fixture.ReadAsync(id)).Status.Should().Be(DeliverySubmissionStatus.Accepted);
        fixture.Gateway.Found = new(CdekShipmentState.Created, "uuid", "123456789");
        await fixture.MakeDueAsync(id);
        await fixture.Dispatcher.ProcessBatchAsync();
        var created = await fixture.ReadAsync(id);
        created.Status.Should().Be(DeliverySubmissionStatus.Created);
        created.TrackingNumber.Should().Be("123456789");
        fixture.Gateway.LastLookup.Should().Be(("uuid", $"eco-{id}"));
        await fixture.Dispatcher.ProcessBatchAsync();
        fixture.Gateway.SubmitCalls.Should().Be(1);
        fixture.Gateway.FindCalls.Should().Be(1);
    }

    [Fact]
    public async Task RejectionPersistsSafeDiagnosticWithoutGatewayTextOrCustomerData()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.Submit = () => Task.FromResult(new CdekShipmentResult(CdekShipmentState.Rejected,
            Error: "private@example.com, private customer name, +79000000000",
            Diagnostic: new(400, ["v2_field_is_empty", "private@example.com", "v2_phone_79000000000", "error_validate_sender_name"])));

        await fixture.Dispatcher.ProcessBatchAsync(TestContext.Current.CancellationToken);

        var result = await fixture.ReadAsync(id);
        result.Status.Should().Be(DeliverySubmissionStatus.NeedsAttention);
        result.LastError.Should().StartWith("СДЭК HTTP 400; коды: v2_field_is_empty, error_validate_sender_name.");
        result.LastError.Should().NotContain("private").And.NotContain("79000000000");
        await fixture.Dispatcher.ProcessBatchAsync(TestContext.Current.CancellationToken);
        fixture.Gateway.SubmitCalls.Should().Be(1);
    }

    [Fact]
    public async Task UntrustedGatewayErrorWithoutDiagnosticIsNeverPersisted()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.Submit = () => Task.FromResult(new CdekShipmentResult(CdekShipmentState.Rejected,
            Error: "СДЭК HTTP 400; private@example.com"));

        await fixture.Dispatcher.ProcessBatchAsync(TestContext.Current.CancellationToken);

        (await fixture.ReadAsync(id)).LastError.Should().NotContain("private@example.com").And.NotContain("HTTP 400");
    }

    [Fact]
    public async Task TimeoutAfterPost_ReconcilesByStableNumber_WithoutResubmitting()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.Submit = () => throw new HttpRequestException("secret payload must not leak");
        await fixture.Dispatcher.ProcessBatchAsync();
        var pending = await fixture.ReadAsync(id);
        pending.Status.Should().Be(DeliverySubmissionStatus.Submitting);
        pending.LastError.Should().NotContain("secret");
        fixture.Gateway.Found = new(CdekShipmentState.NotFound);
        await fixture.MakeDueAsync(id);
        await fixture.Dispatcher.ProcessBatchAsync();
        fixture.Gateway.SubmitCalls.Should().Be(1);
        fixture.Gateway.LastLookup.Should().Be((null, $"eco-{id}"));
        (await fixture.ReadAsync(id)).Status.Should().Be(DeliverySubmissionStatus.Submitting);
    }

    [Fact]
    public async Task CrashAfterPreparingRequest_OnlyLooksUp_AndEventuallyRequiresAttention()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        await fixture.Db.Set<OrderDelivery>().Where(d => d.OrderId == id).ExecuteUpdateAsync(s => s
            .SetProperty(d => d.Status, DeliverySubmissionStatus.Submitting)
            .SetProperty(d => d.RequestJson, "frozen")
            .SetProperty(d => d.Attempts, 11)
            .SetProperty(d => d.LeaseUntil, DateTime.UtcNow.AddMinutes(-1)));
        fixture.Gateway.Found = new(CdekShipmentState.NotFound);
        await fixture.Dispatcher.ProcessBatchAsync();
        var result = await fixture.ReadAsync(id);
        result.Status.Should().Be(DeliverySubmissionStatus.NeedsAttention);
        result.NextAttemptAt.Should().BeNull();
        fixture.Gateway.SubmitCalls.Should().Be(0);
        fixture.Gateway.FindCalls.Should().Be(1);
        await fixture.Dispatcher.ProcessBatchAsync();
        fixture.Gateway.FindCalls.Should().Be(1);
    }

    [Fact]
    public async Task SecondWorkerCannotClaimLiveLease()
    {
        await using var fixture = await Fixture.CreateAsync();
        await fixture.AddOrderAsync();
        fixture.Gateway.Submit = async () =>
        {
            await using var otherDb = new AppDbContext(fixture.Options);
            var otherGateway = new Gateway();
            await new CdekShipmentDispatcher(otherDb, otherGateway).ProcessBatchAsync();
            otherGateway.SubmitCalls.Should().Be(0);
            otherGateway.FindCalls.Should().Be(0);
            return new(CdekShipmentState.Accepted, "uuid");
        };
        await fixture.Dispatcher.ProcessBatchAsync();
        fixture.Gateway.SubmitCalls.Should().Be(1);
    }

    [Fact]
    public async Task WorkerLosingLeaseCannotOverwriteNewOwnerResult()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.Submit = async () =>
        {
            await fixture.Db.Set<OrderDelivery>().Where(d => d.OrderId == id).ExecuteUpdateAsync(s => s
                .SetProperty(d => d.LeaseUntil, DateTime.UtcNow.AddMinutes(10))
                .SetProperty(d => d.Status, DeliverySubmissionStatus.Created)
                .SetProperty(d => d.TrackingNumber, "new-owner"));
            return new(CdekShipmentState.Rejected);
        };
        await fixture.Dispatcher.ProcessBatchAsync();
        var result = await fixture.ReadAsync(id);
        result.Status.Should().Be(DeliverySubmissionStatus.Created);
        result.TrackingNumber.Should().Be("new-owner");
    }

    [Fact]
    public async Task InvalidRequestRequiresAttentionWithoutCallingCdek()
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.BuildResult = Result<string>.Failure("missing sender");
        await fixture.Dispatcher.ProcessBatchAsync();
        (await fixture.ReadAsync(id)).Status.Should().Be(DeliverySubmissionStatus.NeedsAttention);
        fixture.Gateway.SubmitCalls.Should().Be(0);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task CancellationOrPaymentChangeAfterClaim_PreventsSubmission(bool cancelOrder)
    {
        await using var fixture = await Fixture.CreateAsync();
        var id = await fixture.AddOrderAsync();
        fixture.Gateway.Building = _ =>
        {
            if (cancelOrder)
                fixture.Db.Orders.Where(o => o.Id == id).ExecuteUpdate(s => s.SetProperty(o => o.Status, OrderStatus.Cancelled));
            else
                fixture.Db.Payments.Where(p => p.OrderId == id).ExecuteUpdate(s => s.SetProperty(p => p.Status, PaymentStatus.Canceled));
        };
        await fixture.Dispatcher.ProcessBatchAsync();
        fixture.Gateway.SubmitCalls.Should().Be(0);
        (await fixture.ReadAsync(id)).RequestJson.Should().BeNull();
    }

    private sealed class Gateway : ICdekShipmentGateway
    {
        public bool IsShipmentEnabled { get; set; } = true;
        public int SubmitCalls { get; private set; }
        public int FindCalls { get; private set; }
        public (string? Uuid, string Number) LastLookup { get; private set; }
        public Result<string> BuildResult { get; set; } = Result<string>.Success("{\"number\":\"frozen\"}");
        public Action<Order>? Building { get; set; }
        public Func<Task<CdekShipmentResult>> Submit { get; set; } = () => Task.FromResult(new CdekShipmentResult(CdekShipmentState.Accepted, "uuid"));
        public CdekShipmentResult Found { get; set; } = new(CdekShipmentState.Unknown);
        public Result<string> BuildShipmentRequest(Order order)
        {
            Building?.Invoke(order);
            return BuildResult;
        }
        public Task<CdekShipmentResult> SubmitAsync(string requestJson, CancellationToken ct = default)
        {
            SubmitCalls++;
            return Submit();
        }
        public Task<CdekShipmentResult> FindAsync(string? uuid, string orderNumber, CancellationToken ct = default)
        {
            FindCalls++;
            LastLookup = (uuid, orderNumber);
            return Task.FromResult(Found);
        }
    }

    private sealed class Fixture(SqliteConnection connection, DbContextOptions<AppDbContext> options) : IAsyncDisposable
    {
        public DbContextOptions<AppDbContext> Options { get; } = options;
        public AppDbContext Db { get; } = new(options);
        public Gateway Gateway { get; } = new();
        public CdekShipmentDispatcher Dispatcher => new(Db, Gateway);
        public static async Task<Fixture> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var fixture = new Fixture(connection, new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options);
            await fixture.Db.Database.EnsureCreatedAsync();
            return fixture;
        }
        public async Task<int> AddOrderAsync(bool paid = true, bool cancelled = false, bool hasDelivery = true)
        {
            var order = new Order { Status = cancelled ? OrderStatus.Cancelled : OrderStatus.Confirmed };
            if (hasDelivery) order.Delivery = new OrderDelivery { Order = order };
            Db.Orders.Add(order);
            Db.Payments.Add(new Payment { Order = order, Status = paid ? PaymentStatus.Succeeded : PaymentStatus.Pending });
            await Db.SaveChangesAsync();
            Db.ChangeTracker.Clear();
            return order.Id;
        }
        public Task<OrderDelivery> ReadAsync(int id) => Db.Set<OrderDelivery>().AsNoTracking().SingleAsync(d => d.OrderId == id);
        public Task<int> MakeDueAsync(int id) => Db.Set<OrderDelivery>().Where(d => d.OrderId == id)
            .ExecuteUpdateAsync(s => s.SetProperty(d => d.NextAttemptAt, DateTime.UtcNow.AddMinutes(-1)));
        public async ValueTask DisposeAsync()
        {
            await Db.DisposeAsync();
            await connection.DisposeAsync();
        }
    }
}
