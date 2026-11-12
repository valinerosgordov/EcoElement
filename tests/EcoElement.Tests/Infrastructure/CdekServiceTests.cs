using System.Net;
using System.Text;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using EcoElement.Infrastructure.Delivery;
using FluentAssertions;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Tests.Infrastructure;

public sealed class CdekServiceTests
{
    [Fact]
    public async Task Cities_ExposeSameNameRegionsAndFilterForeignCities()
    {
        var service = Create(r =>
        {
            Uri.UnescapeDataString(r.RequestUri!.Query).Should().Contain("city=Москва&size=100");
            return Task.FromResult(Json("""[{"code":44,"city":"Москва","region":"Москва","country_code":"RU"},{"code":1913777,"city":"Москва","region":"Тверская область","sub_region":"Район","country_code":"RU"},{"code":999,"city":"Москва","country_code":"KZ"}]"""));
        });
        var cities = await service.SearchCitiesAsync("  Москва  ", TestContext.Current.CancellationToken);
        cities.Select(c => c.Code).Should().Equal(44, 1913777);
        cities[1].Region.Should().Be("Тверская область");
        cities[1].SubRegion.Should().Be("Район");
    }

    [Theory]
    [InlineData(0)]
    [InlineData(1)]
    [InlineData(101)]
    public async Task Cities_InvalidQueryDoesNotCallProvider(int length)
    {
        var service = Create(_ => throw new InvalidOperationException("No HTTP expected"));
        (await service.SearchCitiesAsync(new string('а', length), TestContext.Current.CancellationToken)).Should().BeEmpty();
    }

    [Fact]
    public async Task LegacyCity_AmbiguousNameDoesNotSelectFirstRegion()
    {
        var service = Create(r =>
        {
            r.RequestUri!.AbsolutePath.Should().EndWith("cities");
            return Task.FromResult(Json("""[{"code":44,"city":"Москва","country_code":"RU"},{"code":1913777,"city":"Москва","country_code":"RU"}]"""));
        });
        (await service.CalculateAsync("Москва", 1, TestContext.Current.CancellationToken)).Should().BeEmpty();
        (await service.GetPickupPointsAsync("Москва", TestContext.Current.CancellationToken)).Should().BeEmpty();
    }

    [Fact]
    public async Task SelectedCity_UsesExactCodeForQuoteAndPoints()
    {
        var service = Create(async r =>
        {
            if (r.RequestUri!.AbsolutePath.EndsWith("cities"))
            {
                r.RequestUri.Query.Should().Contain("code=1913777&country_codes=RU");
                return Json("""[{"code":1913777,"city":"Москва","country_code":"RU"}]""");
            }
            if (r.RequestUri.AbsolutePath.EndsWith("deliverypoints"))
            {
                r.RequestUri.Query.Should().Contain("city_code=1913777");
                return Json("""[{"code":"P1","type":"PVZ","is_handout":true,"location":{"country_code":"RU","city_code":1913777}},{"code":"WRONG","type":"PVZ","is_handout":true,"location":{"country_code":"RU","city_code":44}}]""");
            }
            using var body = JsonDocument.Parse(await r.Content!.ReadAsStringAsync(TestContext.Current.CancellationToken));
            body.RootElement.GetProperty("to_location").GetProperty("code").GetInt32().Should().Be(1913777);
            return Json("""{"tariff_codes":[{"tariff_code":136,"delivery_mode":4,"delivery_sum":200}]}""");
        });
        (await service.CalculateAsync(1913777, TestContext.Current.CancellationToken)).Should().ContainSingle().Which.CityCode.Should().Be(1913777);
        (await service.GetPickupPointsAsync(1913777, TestContext.Current.CancellationToken)).Should().ContainSingle().Which.Code.Should().Be("P1");
    }

    [Theory]
    [InlineData("KZ", 44)]
    [InlineData("RU", 45)]
    public async Task SelectedCity_RejectsForeignOrMismatchedProviderResult(string country, int code)
    {
        var service = Create(r =>
        {
            r.RequestUri!.AbsolutePath.Should().EndWith("cities");
            return Task.FromResult(Json(JsonSerializer.Serialize(new[] { new { code, city = "Москва", country_code = country } })));
        });
        (await service.CalculateAsync(44, TestContext.Current.CancellationToken)).Should().BeEmpty();
        (await service.GetPickupPointsAsync(44, TestContext.Current.CancellationToken)).Should().BeEmpty();
        (await service.ValidateAsync(new CdekSelectionDto { CityCode = 44, DeliveryMode = 3, TariffCode = 137, Address = "Улица, 1" }, 200, TestContext.Current.CancellationToken)).IsSuccess.Should().BeFalse();
    }

    [Fact]
    public async Task Calculate_OnlyWarehouseModes_UsesFixedWholeParcelAndMoscow()
    {
        string? request = null;
        var service = Create(async r => {
            if (r.RequestUri!.AbsolutePath.EndsWith("cities")) return Json("[{\"city\":\"Москва\",\"code\":44,\"country_code\":\"RU\"}]");
            request = await r.Content!.ReadAsStringAsync();
            return Json("{\"tariff_codes\":[{\"tariff_code\":1,\"delivery_mode\":1,\"delivery_sum\":10},{\"tariff_code\":357,\"delivery_mode\":4,\"delivery_sum\":15},{\"tariff_code\":136,\"delivery_mode\":4,\"delivery_sum\":200},{\"tariff_code\":368,\"delivery_mode\":7,\"delivery_sum\":250},{\"tariff_code\":137,\"delivery_mode\":3,\"delivery_sum\":300}]}");
        });
        var options = await service.CalculateAsync("Москва", 99);
        options.Select(x => x.TariffCode).Should().Equal(136, 368, 137);
        options.Select(x => x.DeliveryMode).Should().Equal(4, 7, 3);
        using var doc = JsonDocument.Parse(request!);
        doc.RootElement.GetProperty("from_location").GetProperty("code").GetInt32().Should().Be(44);
        var package = doc.RootElement.GetProperty("packages")[0];
        package.GetProperty("weight").GetInt32().Should().Be(1000);
        package.GetProperty("length").GetInt32().Should().Be(10);
    }

    [Fact]
    public async Task Calculate_AmbiguousCity_PrefersMatchingRegion()
    {
        var service = Create(r => Task.FromResult(Json(r.RequestUri!.AbsolutePath.EndsWith("cities")
            ? """[{"city":"Москва","code":435,"country_code":"RU","region":"Московская область"},{"city":"Москва","code":44,"country_code":"RU","region":"Москва"}]"""
            : """{"tariff_codes":[{"tariff_code":136,"delivery_mode":4,"delivery_sum":200}]}""")));
        var options = await service.CalculateAsync("Москва", 1);
        options.Should().ContainSingle();
        options[0].CityCode.Should().Be(44);
    }

    [Fact]
    public async Task Validate_RejectsPointTypeMismatchBeforeQuote()
    {
        var service = Create(_ => Task.FromResult(Json("[{\"code\":\"M1\",\"type\":\"PVZ\",\"is_handout\":true,\"location\":{\"country_code\":\"RU\",\"city_code\":44,\"address\":\"Street\"}}]")));
        var result = await service.ValidateAsync(new CdekSelectionDto { TariffCode = 368, DeliveryMode = 7, CityCode = 44, PointCode = "M1" }, 200);
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("не соответствует");
    }

    [Fact]
    public async Task Validate_RejectsChangedServerPrice()
    {
        var service = Create(r => Task.FromResult(Json(r.RequestUri!.AbsolutePath.EndsWith("cities") ? "[{\"city\":\"Москва\",\"code\":44,\"country_code\":\"RU\"}]" : "{\"tariff_codes\":[{\"tariff_code\":137,\"delivery_mode\":3,\"delivery_sum\":300}]}")));
        var result = await service.ValidateAsync(new CdekSelectionDto { TariffCode = 137, DeliveryMode = 3, CityCode = 44, Address = "Street 1" }, 1);
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("Пересчитайте");
    }

    [Fact]
    public async Task PickupPoints_IncludePostamatsAndExcludeForeignOrNonHandoutPoints()
    {
        var service = Create(r => Task.FromResult(Json(r.RequestUri!.AbsolutePath.EndsWith("cities")
            ? """[{"city":"Москва","code":44,"country_code":"RU"}]"""
            : """[{"code":"P1","type":"PVZ","is_handout":true,"location":{"country_code":"RU","city_code":44,"address":"Street"}},{"code":"P2","type":"POSTAMAT","is_handout":true,"location":{"country_code":"RU","city_code":44,"address":"Locker"}},{"code":"P3","type":"PVZ","is_handout":false,"location":{"country_code":"RU","city_code":44}},{"code":"P4","type":"PVZ","is_handout":true,"location":{"country_code":"KZ","city_code":44}}]""")));
        var points = await service.GetPickupPointsAsync("Москва");
        points.Select(p => p.Type).Should().Equal("PVZ", "POSTAMAT");
        points.Should().OnlyContain(p => p.CityCode == 44);
    }

    [Fact]
    public async Task Validate_MatchingPostamatCapturesAuthoritativeAddressAndParcel()
    {
        var service = Create(r => Task.FromResult(Json(r.RequestUri!.AbsolutePath.EndsWith("deliverypoints")
            ? """[{"code":"P2","type":"POSTAMAT","is_handout":true,"location":{"country_code":"RU","city_code":44,"address":"Locker address"}}]"""
            : """{"tariff_codes":[{"tariff_code":368,"delivery_mode":7,"delivery_sum":200}]}""")));
        var result = await service.ValidateAsync(new CdekSelectionDto { TariffCode = 368, DeliveryMode = 7, CityCode = 44, PointCode = "P2", Address = "untrusted" }, 200);
        result.IsSuccess.Should().BeTrue();
        result.Value!.Address.Should().Be("Locker address");
        result.Value.WeightGrams.Should().Be(1000);
        result.Value.ShipmentPoint.Should().Be("MSK600");
    }

    [Theory]
    [InlineData(3)]
    [InlineData(4)]
    [InlineData(7)]
    public void Build_Prepaid_AllocatesDiscountAndBonusToExactKopecks_UsesExclusiveDestination(int mode)
    {
        var service = Create(_ => throw new InvalidOperationException("No HTTP expected"));
        var order = new Order { Id = 42, GuestName = "Покупатель", Phone = "+79000000000", TotalAmount = 400.01m, DeliveryCost = 100,
            Items = [new OrderItem { ProductId = 1, Quantity = 3, UnitPrice = 150 }],
            Delivery = new OrderDelivery { RecipientName = "Получатель при оформлении", TariffCode = 136, DeliveryMode = mode, ShipmentPoint = "MSK600", CityCode = 44,
                PointCode = "M1", Address = "Street 1", WeightGrams = 1000, LengthCm = 10, HeightCm = 10, WidthCm = 10 } };
        var result = service.BuildShipmentRequest(order);
        result.IsSuccess.Should().BeTrue();
        using var document = JsonDocument.Parse(result.Value!);
        var root = document.RootElement;
        root.GetProperty("number").GetString().Should().Be("eco-42");
        root.GetProperty("shipment_point").GetString().Should().Be("MSK600");
        root.GetProperty("recipient").GetProperty("name").GetString().Should().Be("Получатель при оформлении");
        root.GetProperty("seller").GetProperty("ownership_form").GetInt32().Should().Be(63);
        root.TryGetProperty("from_location", out _).Should().BeFalse();
        root.TryGetProperty("to_location", out _).Should().Be(mode == 3);
        root.TryGetProperty("delivery_point", out _).Should().Be(mode != 3);
        root.GetProperty("delivery_recipient_cost").GetProperty("value").GetInt32().Should().Be(0);
        var items = root.GetProperty("packages")[0].GetProperty("items").EnumerateArray().ToList();
        items.Sum(i => i.GetProperty("cost").GetDecimal() * i.GetProperty("amount").GetInt32()).Should().Be(300.01m);
        items.Sum(i => i.GetProperty("weight").GetInt32() * i.GetProperty("amount").GetInt32()).Should().Be(1000);
        items.Should().OnlyContain(i => i.GetProperty("payment").GetProperty("value").GetInt32() == 0);
    }

    [Theory]
    [InlineData("ул. Тестовая, 1", "Москва, ул. Тестовая, 1")]
    [InlineData("Москва, ул. Тестовая, 1", "Москва, ул. Тестовая, 1")]
    [InlineData("г. Москва, ул. Тестовая, 1", "г. Москва, ул. Тестовая, 1")]
    public async Task Validate_CourierUsesOfficialCityWithoutDuplicatingPrefix(string address, string expected)
    {
        var service = Create(r => Task.FromResult(Json(r.RequestUri!.AbsolutePath.EndsWith("cities")
            ? """[{"city":"Москва","code":44,"country_code":"RU"}]"""
            : """{"tariff_codes":[{"tariff_code":137,"delivery_mode":3,"delivery_sum":200}]}""")));
        var result = await service.ValidateAsync(new CdekSelectionDto { CityCode = 44, DeliveryMode = 3, TariffCode = 137, Address = address }, 200);
        result.IsSuccess.Should().BeTrue();
        result.Value!.Address.Should().Be(expected);
    }

    [Fact]
    public async Task Validate_CourierRejectsAddressThatExceedsLimitAfterCityPrefix()
    {
        var service = Create(_ => Task.FromResult(Json("""[{"city":"Москва","code":44,"country_code":"RU"}]""")));
        var result = await service.ValidateAsync(new CdekSelectionDto { CityCode = 44, DeliveryMode = 3, TariffCode = 137, Address = new string('а', 250) }, 200);
        result.IsSuccess.Should().BeFalse();
        result.Error.Should().Contain("255");
    }

    [Fact]
    public async Task Submit_BadRequestWithoutEntityRejectsAndRetainsOnlySafeErrorCodes()
    {
        var service = Create(_ => Task.FromResult(Json("""
            {"errors":[{"code":"v2_field_is_empty","message":"private@example.com"},
                       {"code":"private@example.com"},{"code":"v2_phone_79000000000"}],
             "requests":[{"type":"CREATE","state":"INVALID","errors":[
               {"code":"error_validate_sender_name","message":"Private customer name"},
               {"code":"v2_field_is_empty"}]}]}
            """, HttpStatusCode.BadRequest)));

        var result = await service.SubmitAsync("{}");

        result.State.Should().Be(CdekShipmentState.Rejected);
        result.Error.Should().Be("СДЭК HTTP 400; коды: v2_field_is_empty, error_validate_sender_name; регистрация отклонена.");
        result.Diagnostic!.Summary.Should().Be("СДЭК HTTP 400; коды: v2_field_is_empty, error_validate_sender_name");
        result.Uuid.Should().BeNull();
    }

    [Theory]
    [InlineData("{}", CdekShipmentState.Rejected)]
    [InlineData("{\"entity\":null}", CdekShipmentState.Rejected)]
    [InlineData("{\"entity\":{}}", CdekShipmentState.Unknown)]
    [InlineData("{\"entity\":{\"uuid\":\"id\"}}", CdekShipmentState.Unknown)]
    [InlineData("not json", CdekShipmentState.Unknown)]
    [InlineData("[]", CdekShipmentState.Unknown)]
    public async Task Submit_BadRequestPreservesAmbiguityWhenEntityExistsOrResponseIsMalformed(string body, CdekShipmentState expected)
    {
        var requests = 0;
        var service = Create(_ => { requests++; return Task.FromResult(Json(body, HttpStatusCode.BadRequest)); });

        var result = await service.SubmitAsync("{}");

        result.State.Should().Be(expected);
        requests.Should().Be(1);
        if (body.Contains("\"uuid\"")) result.Uuid.Should().Be("id");
    }

    [Fact]
    public async Task Submit_NetworkFailureRemainsUnknownWithoutRetryOrExceptionDetails()
    {
        var requests = 0;
        var service = Create(_ => { requests++; throw new HttpRequestException("private@example.com"); });

        var result = await service.SubmitAsync("{}");

        result.State.Should().Be(CdekShipmentState.Unknown);
        result.Error.Should().NotContain("private@example.com");
        requests.Should().Be(1);
    }

    [Fact]
    public async Task Submit_ServerFailureRemainsUnknownWithoutExposingBody()
    {
        var service = Create(_ => Task.FromResult(Json("private@example.com", HttpStatusCode.InternalServerError)));
        var result = await service.SubmitAsync("{}");
        result.State.Should().Be(CdekShipmentState.Unknown);
        result.Error.Should().Contain("HTTP 500").And.NotContain("private@example.com");
    }

    [Fact]
    public async Task Submit_AcceptedDoesNotMeanCreated()
    {
        var service = Create(_ => Task.FromResult(Json("{\"entity\":{\"uuid\":\"id\"},\"requests\":[{\"type\":\"CREATE\",\"state\":\"ACCEPTED\"}]}", HttpStatusCode.Accepted)));
        (await service.SubmitAsync("{}")).State.Should().Be(CdekShipmentState.Accepted);
    }

    [Theory]
    [InlineData("{\"entity\":{\"uuid\":\"id\",\"cdek_number\":\"123\"},\"requests\":[{\"type\":\"CREATE\",\"state\":\"SUCCESSFUL\"}]}", CdekShipmentState.Created)]
    [InlineData("{\"entity\":{\"uuid\":\"id\"},\"requests\":[{\"type\":\"CREATE\",\"state\":\"INVALID\"}]}", CdekShipmentState.Rejected)]
    [InlineData("not json", CdekShipmentState.Unknown)]
    [InlineData("{}", CdekShipmentState.Unknown)]
    public async Task Find_DistinguishesValidationFromRegistration(string response, CdekShipmentState expected)
    {
        var service = Create(_ => Task.FromResult(Json(response)));
        (await service.FindAsync("id", "eco-42")).State.Should().Be(expected);
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound, CdekShipmentState.NotFound)]
    [InlineData(HttpStatusCode.InternalServerError, CdekShipmentState.Unknown)]
    public async Task Find_OnlyConfirmedAbsenceIsNotFound(HttpStatusCode status, CdekShipmentState expected)
    {
        var service = Create(_ => Task.FromResult(Json("sensitive upstream body", status)));
        var result = await service.FindAsync(null, "eco-42");
        result.State.Should().Be(expected);
        result.Error.Should().NotContain("sensitive");
    }

    [Theory]
    [InlineData("v2_entity_not_found_im_number", CdekShipmentState.NotFound)]
    [InlineData("v2_entity_forbidden", CdekShipmentState.Unknown)]
    [InlineData("v2_entity_invalid", CdekShipmentState.Unknown)]
    public async Task Find_BadRequestRequiresExplicitMissingEntityCode(string code, CdekShipmentState expected)
    {
        var service = Create(_ => Task.FromResult(Json(JsonSerializer.Serialize(new { errors = new[] { new { code } } }), HttpStatusCode.BadRequest)));
        (await service.FindAsync(null, "eco-42")).State.Should().Be(expected);
    }

    [Fact]
    public void Build_LargeQuantityGroupsIdenticalUnitsWithinCommodityLimit()
    {
        var service = Create(_ => throw new InvalidOperationException("No HTTP expected"));
        var order = new Order { Id = 1, GuestName = "Покупатель", Phone = "+79000000000", TotalAmount = 199.99m,
            Items = [new OrderItem { ProductId = 1, Quantity = 200, UnitPrice = 1 }],
            Delivery = new OrderDelivery { TariffCode = 136, DeliveryMode = 4, ShipmentPoint = "MSK600", CityCode = 44,
                PointCode = "M1", WeightGrams = 1000, LengthCm = 10, HeightCm = 10, WidthCm = 10 } };
        var result = service.BuildShipmentRequest(order);
        result.IsSuccess.Should().BeTrue();
        using var doc = JsonDocument.Parse(result.Value!);
        var items = doc.RootElement.GetProperty("packages")[0].GetProperty("items").EnumerateArray().ToList();
        items.Count.Should().BeLessThan(126);
        items.Sum(i => i.GetProperty("amount").GetInt32()).Should().Be(200);
        items.Sum(i => i.GetProperty("cost").GetDecimal() * i.GetProperty("amount").GetInt32()).Should().Be(199.99m);
        items.Sum(i => i.GetProperty("weight").GetInt32() * i.GetProperty("amount").GetInt32()).Should().Be(1000);
    }

    private static CdekService Create(Func<HttpRequestMessage, Task<HttpResponseMessage>> respond) =>
        new(new HttpClient(new Handler(respond)), new ConfigurationBuilder().AddInMemoryCollection().Build());
    private static HttpResponseMessage Json(string body, HttpStatusCode status = HttpStatusCode.OK) =>
        new(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
    private sealed class Handler(Func<HttpRequestMessage, Task<HttpResponseMessage>> respond) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            request.RequestUri!.AbsolutePath.EndsWith("oauth/token")
                ? Task.FromResult(Json("{\"access_token\":\"test\",\"expires_in\":3600}")) : respond(request);
    }
}
