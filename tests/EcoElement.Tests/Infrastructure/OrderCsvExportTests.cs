using EcoElement.Api.Endpoints;
using EcoElement.Application.DTOs;
using FluentAssertions;

namespace EcoElement.Tests.Infrastructure;

public sealed class OrderCsvExportTests
{
    [Theory]
    [InlineData(DateTimeKind.Utc)]
    [InlineData(DateTimeKind.Unspecified)]
    public void Export_UsesMoscowDateAndSavedDelivery(DateTimeKind kind)
    {
        var order = new AdminOrderDto
        {
            Id = 42, Status = "Paid", PaymentMethod = "Online",
            CustomerName = "Покупатель", CustomerEmail = "buyer@example.test", Items = [],
            CreatedAt = new DateTime(2026, 10, 4, 22, 30, 0, kind),
            Delivery = new OrderDeliveryDto
            {
                Provider = "СДЭК", DeliveryMode = 7, TariffCode = 368,
                PointCode = "MSK123", Address = "Москва, улица \"Тест\"", RecipientName = "Получатель",
                Status = "Created", TrackingNumber = "123456789"
            }
        };

        var csv = AdminEndpoints.BuildOrdersCsv([order]);

        csv.Should().Contain("\"05.10.2026 01:30\"");
        csv.Should().Contain("\"Склад — постамат\";\"368\";\"MSK123\";\"Москва, улица \"\"Тест\"\"\";\"Получатель\";\"Created\";\"123456789\"");
    }

    [Fact]
    public void Export_LegacyOrderWithoutDeliveryStillExports()
    {
        var csv = AdminEndpoints.BuildOrdersCsv([new AdminOrderDto
        {
            Status = "Paid", PaymentMethod = "Online", CustomerName = "Покупатель",
            CustomerEmail = "buyer@example.test", Items = [], CreatedAt = DateTime.UtcNow
        }]);
        csv.Should().Contain("Покупатель");
        csv.TrimEnd().Should().EndWith(";\"\";\"\";\"\";\"\";\"\";\"\";\"\";\"\"");
    }
}
