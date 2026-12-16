using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using EcoElement.Application.Common;
using EcoElement.Application.DTOs;
using EcoElement.Domain.Entities;
using Microsoft.Extensions.Configuration;

namespace EcoElement.Infrastructure.Delivery;

public sealed class CdekService(HttpClient http, IConfiguration config) : ICdekCheckout, ICdekShipmentGateway
{
    private const string Api = "https://api.cdek.ru/v2/";
    private string? _token;
    private DateTime _tokenExpiry;
    private readonly SemaphoreSlim _tokenLock = new(1, 1);
    public bool IsShipmentEnabled => bool.TryParse(config["Cdek:ShipmentEnabled"], out var enabled) && enabled;
    private string Origin => config["Cdek:ShipmentPoint"] ?? "MSK600";
    private int OriginCity => int.TryParse(config["Cdek:OriginCityCode"], out var code) ? code : 44;

    private async Task EnsureTokenAsync(CancellationToken ct)
    {
        if (_token is not null && _tokenExpiry > DateTime.UtcNow.AddMinutes(1)) return;
        await _tokenLock.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            if (_token is not null && _tokenExpiry > DateTime.UtcNow.AddMinutes(1)) return;
            using var form = new FormUrlEncodedContent([
                new("grant_type", "client_credentials"),
                new("client_id", config["Cdek:ClientId"] ?? ""),
                new("client_secret", config["Cdek:ClientSecret"] ?? "")]);
            using var response = await http.PostAsync(Api + "oauth/token", form, ct).ConfigureAwait(false);
            response.EnsureSuccessStatusCode();
            var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct).ConfigureAwait(false);
            _token = Text(json, "access_token") ?? throw new JsonException("CDEK token missing.");
            _tokenExpiry = DateTime.UtcNow.AddSeconds(Number(json, "expires_in") ?? 0);
        }
        finally { _tokenLock.Release(); }
    }

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, object? body, CancellationToken ct)
    {
        await EnsureTokenAsync(ct).ConfigureAwait(false);
        using var request = new HttpRequestMessage(method, Api + path);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _token);
        if (body is string raw) request.Content = new StringContent(raw, Encoding.UTF8, "application/json");
        else if (body is not null) request.Content = JsonContent.Create(body);
        var response = await http.SendAsync(request, ct).ConfigureAwait(false);
        if (response.StatusCode == HttpStatusCode.Unauthorized) _token = null;
        return response;
    }

    public async Task<List<DeliveryOptionDto>> CalculateAsync(string cityName, decimal weightKg, CancellationToken ct = default)
    {
        var city = await GetCityCodeAsync(cityName, ct).ConfigureAwait(false);
        return city is null ? [] : await CalculateCityAsync(city.Value, ct).ConfigureAwait(false);
    }

    private async Task<List<DeliveryOptionDto>> CalculateCityAsync(int city, CancellationToken ct)
    {
        using var response = await SendAsync(HttpMethod.Post, "calculator/tarifflist", new {
            type = 1, from_location = new { code = OriginCity }, to_location = new { code = city },
            packages = new[] { new { weight = 1000, length = 10, width = 10, height = 10 } }
        }, ct).ConfigureAwait(false);
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct).ConfigureAwait(false);
        var results = new List<DeliveryOptionDto>();
        if (!json.TryGetProperty("tariff_codes", out var tariffs) || tariffs.ValueKind != JsonValueKind.Array) return results;
        foreach (var tariff in tariffs.EnumerateArray())
        {
            var mode = Number(tariff, "delivery_mode");
            var code = Number(tariff, "tariff_code");
            // 136 warehouse-to-warehouse, 137 warehouse-to-door, 368 warehouse-to-postamat.
            if (code is not (136 or 137 or 368) || mode is not (3 or 4 or 7) || !tariff.TryGetProperty("delivery_sum", out var price) || !price.TryGetDecimal(out var amount) || amount <= 0) continue;
            results.Add(new DeliveryOptionDto { Provider = "СДЭК", Name = Text(tariff, "tariff_name") ?? "Доставка СДЭК",
                Price = amount, TariffCode = code, DeliveryMode = mode, CityCode = city,
                DeliveryDays = Number(tariff, "period_min") is int min && Number(tariff, "period_max") is int max ? $"{min}-{max} дн." : null });
        }
        return results.OrderBy(x => x.Price).ToList();
    }

    public async Task<List<DeliveryOptionDto>> CalculateAsync(int cityCode, CancellationToken ct = default)
    {
        return await GetCityAsync(cityCode, ct).ConfigureAwait(false) is null
            ? [] : await CalculateCityAsync(cityCode, ct).ConfigureAwait(false);
    }

    public async Task<List<DeliveryPointDto>> GetPickupPointsAsync(int cityCode, CancellationToken ct = default)
    {
        if (await GetCityAsync(cityCode, ct).ConfigureAwait(false) is null) return [];
        var points = await GetPointsAsync($"city_code={cityCode}&country_code=RU", ct).ConfigureAwait(false);
        return points.Where(p => p.CityCode == cityCode).ToList();
    }

    public async Task<List<DeliveryPointDto>> GetPickupPointsAsync(string cityName, CancellationToken ct = default)
    {
        var city = await GetCityCodeAsync(cityName, ct).ConfigureAwait(false);
        return city is null ? [] : await GetPointsAsync($"city_code={city.Value}&country_code=RU", ct).ConfigureAwait(false);
    }

    private async Task<List<DeliveryPointDto>> GetPointsAsync(string query, CancellationToken ct)
    {
        using var response = await SendAsync(HttpMethod.Get, "deliverypoints?" + query, null, ct).ConfigureAwait(false);
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct).ConfigureAwait(false);
        if (json.ValueKind != JsonValueKind.Array) throw new JsonException("CDEK points missing.");
        var points = new List<DeliveryPointDto>();
        foreach (var point in json.EnumerateArray())
        {
            var type = Text(point, "type");
            if (type is not ("PVZ" or "POSTAMAT") || !point.TryGetProperty("is_handout", out var handout) || handout.ValueKind != JsonValueKind.True || !point.TryGetProperty("location", out var location) || Text(location, "country_code") != "RU") continue;
            points.Add(new DeliveryPointDto { Code = Text(point, "code") ?? "", Name = Text(point, "name") ?? "",
                Address = Text(location, "address_full") ?? Text(location, "address") ?? "", CityCode = Number(location, "city_code"),
                Type = type, Provider = "СДЭК", WorkSchedule = Text(point, "work_time"),
                Latitude = Coordinate(location, "latitude", -90, 90), Longitude = Coordinate(location, "longitude", -180, 180) });
        }
        return points;
    }

    private async Task<int?> GetCityCodeAsync(string cityName, CancellationToken ct)
    {
        var cities = await SearchCitiesAsync(cityName, ct).ConfigureAwait(false);
        var matches = cities.Where(x => string.Equals(x.City, cityName.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (matches.Count == 1) return matches[0].Code;
        var sameRegion = matches.Where(x => string.Equals(x.Region, cityName.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        // Ambiguous names still require an explicit region unless the city is its own region.
        return sameRegion.Count == 1 ? sameRegion[0].Code : null;
    }

    public async Task<List<CdekCityDto>> SearchCitiesAsync(string cityName, CancellationToken ct = default)
    {
        cityName = cityName.Trim();
        if (cityName.Length is < 2 or > 100) return [];
        return await ReadCitiesAsync($"country_codes=RU&city={Uri.EscapeDataString(cityName)}&size=100", ct).ConfigureAwait(false);
    }

    private async Task<CdekCityDto?> GetCityAsync(int code, CancellationToken ct)
    {
        if (code <= 0) return null;
        var cities = await ReadCitiesAsync($"code={code}&country_codes=RU", ct).ConfigureAwait(false);
        return cities.FirstOrDefault(c => c.Code == code);
    }

    private async Task<List<CdekCityDto>> ReadCitiesAsync(string query, CancellationToken ct)
    {
        using var response = await SendAsync(HttpMethod.Get, "location/cities?" + query, null, ct).ConfigureAwait(false);
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct).ConfigureAwait(false);
        if (json.ValueKind != JsonValueKind.Array) return [];
        return json.EnumerateArray()
            .Where(c => Text(c, "country_code") == "RU" && Number(c, "code") > 0 && !string.IsNullOrWhiteSpace(Text(c, "city")))
            .Select(c => new CdekCityDto { Code = Number(c, "code")!.Value, City = Text(c, "city")!,
                Region = Text(c, "region"), SubRegion = Text(c, "sub_region") })
            .DistinctBy(c => c.Code).Take(100).ToList();
    }

    public async Task<Result<OrderDelivery>> ValidateAsync(CdekSelectionDto selection, decimal expectedCost, CancellationToken ct = default)
    {
        if (selection.CityCode <= 0 || selection.TariffCode is not (136 or 137 or 368) || selection.DeliveryMode is not (3 or 4 or 7)) return Result<OrderDelivery>.Failure("Выберите тариф СДЭК заново.");
        try
        {
            string address;
            if (selection.DeliveryMode == 3)
            {
                if (string.IsNullOrWhiteSpace(selection.Address) || selection.Address.Length > 255 || !string.IsNullOrEmpty(selection.PointCode)) return Result<OrderDelivery>.Failure("Укажите адрес курьерской доставки.");
                var cityName = (await GetCityAsync(selection.CityCode, ct).ConfigureAwait(false))?.City;
                if (string.IsNullOrWhiteSpace(cityName)) return Result<OrderDelivery>.Failure("Выберите город доставки в России.");
                address = selection.Address.Trim();
                var cityPrefix = @"^(?:г\.?\s*)?" + System.Text.RegularExpressions.Regex.Escape(cityName) + @"(?:\s|,|$)";
                if (!System.Text.RegularExpressions.Regex.IsMatch(address, cityPrefix, System.Text.RegularExpressions.RegexOptions.IgnoreCase | System.Text.RegularExpressions.RegexOptions.CultureInvariant))
                    address = $"{cityName}, {address}";
                if (address.Length > 255) return Result<OrderDelivery>.Failure("Адрес доставки вместе с названием города должен быть не длиннее 255 символов.");
            }
            else
            {
                if (string.IsNullOrWhiteSpace(selection.PointCode) || selection.PointCode.Length > 40) return Result<OrderDelivery>.Failure("Выберите пункт выдачи СДЭК.");
                var points = await GetPointsAsync("code=" + Uri.EscapeDataString(selection.PointCode), ct).ConfigureAwait(false);
                var point = points.SingleOrDefault(p => p.Code == selection.PointCode && p.CityCode == selection.CityCode && p.Type == (selection.DeliveryMode == 7 ? "POSTAMAT" : "PVZ"));
                if (point is null) return Result<OrderDelivery>.Failure("Пункт выдачи не соответствует городу или тарифу.");
                address = point.Address;
            }
            var options = await CalculateCityAsync(selection.CityCode, ct).ConfigureAwait(false);
            var option = options.FirstOrDefault(x => x.TariffCode == selection.TariffCode && x.DeliveryMode == selection.DeliveryMode);
            if (option is null || option.Price != expectedCost) return Result<OrderDelivery>.Failure("Стоимость или тариф СДЭК изменились. Пересчитайте доставку.");
            return Result<OrderDelivery>.Success(new OrderDelivery { TariffCode = selection.TariffCode, DeliveryMode = selection.DeliveryMode,
                CityCode = selection.CityCode, PointCode = selection.DeliveryMode == 3 ? null : selection.PointCode,
                Address = address, ShipmentPoint = Origin, WeightGrams = 1000, LengthCm = 10, WidthCm = 10, HeightCm = 10, Cost = option.Price });
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException || ex is OperationCanceledException && !ct.IsCancellationRequested)
        { return Result<OrderDelivery>.Failure("СДЭК временно недоступен. Попробуйте пересчитать доставку позже."); }
    }

    public Result<string> BuildShipmentRequest(Order order)
    {
        var delivery = order.Delivery;
        var name = delivery?.RecipientName ?? order.GuestName ?? $"{order.User?.FirstName} {order.User?.LastName}".Trim();
        if (delivery is null || string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(order.Phone) || order.Items.Count == 0 || order.Items.Any(x => x.Quantity <= 0 || x.UnitPrice < 0)) return Result<string>.Failure("Не заполнены данные получателя или товары.");
        if (string.IsNullOrWhiteSpace(delivery.ShipmentPoint) || delivery.CityCode <= 0 || delivery.TariffCode <= 0 || delivery.LengthCm <= 0 || delivery.HeightCm <= 0 || delivery.WidthCm <= 0 || (delivery.DeliveryMode == 3 ? string.IsNullOrWhiteSpace(delivery.Address) : string.IsNullOrWhiteSpace(delivery.PointCode))) return Result<string>.Failure("Не заполнены параметры доставки.");
        var units = order.Items.Sum(x => (long)x.Quantity);
        var paid = order.TotalAmount - order.DeliveryCost;
        var subtotal = order.Items.Sum(x => x.UnitPrice * x.Quantity);
        if (units > delivery.WeightGrams || units <= 0 || subtotal <= 0 || paid < 0 || paid > subtotal + order.PackagingCost || delivery.DeliveryMode is not (3 or 4 or 7)) return Result<string>.Failure("Проверьте стоимость товаров и параметры посылки.");
        // Allocate per unit to preserve kopecks, then group identical units to stay
        // within CDEK's commodity limit. Weights add up to the parcel weight.
        var unitsToPack = new List<(int ProductId, string Name, decimal Cost, long Weight)>();
        decimal allocated = 0, cumulative = 0;
        var index = 0;
        foreach (var item in order.Items.OrderBy(x => x.Id).ThenBy(x => x.ProductId))
        for (var i = 0; i < item.Quantity; i++)
        {
            cumulative += item.UnitPrice;
            var target = decimal.Round(paid * cumulative / subtotal, 2, MidpointRounding.AwayFromZero);
            var cost = target - allocated;
            allocated = target;
            index++;
            unitsToPack.Add((item.ProductId, item.Product?.Name ?? $"Товар {item.ProductId}", cost,
                delivery.WeightGrams / units + (index <= delivery.WeightGrams % units ? 1 : 0)));
        }
        var items = unitsToPack.GroupBy(x => x).Select((group, i) => new {
            name = group.Key.Name, ware_key = $"{group.Key.ProductId}-{i + 1}", payment = new { value = 0 },
            cost = group.Key.Cost, weight = group.Key.Weight, amount = group.Count()
        }).ToList();
        if (items.Count > 126) return Result<string>.Failure("СДЭК допускает не более 126 товарных позиций в отправлении.");
        var company = config["Cdek:Sender:Company"] ?? "ООО «ЭКО-ЭЛЕМЕНТ»";
        var phone = config["Cdek:Sender:Phone"] ?? "+79035258323";
        // CDEK appendix: 63 is ООО. Without it registration returns v2_field_is_empty.
        var ownershipForm = int.TryParse(config["Cdek:Sender:OwnershipForm"], out var parsedForm) ? parsedForm : 63;
        var body = new Dictionary<string, object?> {
            ["type"] = 1, ["number"] = $"eco-{order.Id}", ["tariff_code"] = delivery.TariffCode,
            ["shipment_point"] = delivery.ShipmentPoint,
            ["sender"] = new { company, name = config["Cdek:Sender:Name"] ?? company, email = config["Cdek:Sender:Email"] ?? "eco-progress10@mail.ru", phones = new[] { new { number = phone } } },
            ["seller"] = new { name = company, inn = config["Cdek:Sender:Inn"] ?? "5020064925", phone, ownership_form = ownershipForm,
                address = config["Cdek:Sender:Address"] ?? "Москва, Окружной проезд, 15, оф.417" },
            ["recipient"] = new { name, phones = new[] { new { number = order.Phone } } },
            ["delivery_recipient_cost"] = new { value = 0 },
            ["packages"] = new[] { new { number = "1", weight = delivery.WeightGrams, length = delivery.LengthCm,
                width = delivery.WidthCm, height = delivery.HeightCm, items } }
        };
        if (delivery.DeliveryMode == 3) body["to_location"] = new { code = delivery.CityCode, address = delivery.Address };
        else body["delivery_point"] = delivery.PointCode;
        return Result<string>.Success(JsonSerializer.Serialize(body));
    }

    public Task<CdekShipmentResult> SubmitAsync(string requestJson, CancellationToken ct = default) =>
        ShipmentAsync(HttpMethod.Post, "orders", requestJson, ct);
    public Task<CdekShipmentResult> FindAsync(string? uuid, string orderNumber, CancellationToken ct = default) =>
        ShipmentAsync(HttpMethod.Get, string.IsNullOrWhiteSpace(uuid) ? "orders?im_number=" + Uri.EscapeDataString(orderNumber) : "orders/" + Uri.EscapeDataString(uuid), null, ct);

    private async Task<CdekShipmentResult> ShipmentAsync(HttpMethod method, string path, string? body, CancellationToken ct)
    {
        try
        {
            using var response = await SendAsync(method, path, body, ct).ConfigureAwait(false);
            if (response.StatusCode == HttpStatusCode.NotFound && method == HttpMethod.Get) return new(CdekShipmentState.NotFound);
            if (!response.IsSuccessStatusCode && response.StatusCode != HttpStatusCode.BadRequest) return new(CdekShipmentState.Unknown, Error: $"СДЭК HTTP {(int)response.StatusCode}; требуется проверка состояния.", Diagnostic: new((int)response.StatusCode, []));
            var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct).ConfigureAwait(false);
            if (method == HttpMethod.Get && HasMissingEntityError(json)) return new(CdekShipmentState.NotFound);
            var entity = json.TryGetProperty("entity", out var e) ? e : default;
            var uuid = Text(entity, "uuid");
            var tracking = Text(entity, "cdek_number");
            if (!response.IsSuccessStatusCode)
            {
                var rejected = method == HttpMethod.Post && response.StatusCode == HttpStatusCode.BadRequest &&
                    entity.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null && string.IsNullOrWhiteSpace(uuid);
                return new(rejected ? CdekShipmentState.Rejected : CdekShipmentState.Unknown, uuid, tracking,
                    ShipmentError(response.StatusCode, json, rejected), ShipmentDiagnostic(response.StatusCode, json));
            }
            if (method == HttpMethod.Post && response.StatusCode == HttpStatusCode.Accepted)
                return uuid is not null ? new(CdekShipmentState.Accepted, uuid, tracking) : new(CdekShipmentState.Unknown, Error: "Ответ СДЭК не содержит идентификатора отправления.");
            if (json.TryGetProperty("requests", out var requests) && requests.ValueKind == JsonValueKind.Array)
            {
                var creates = requests.EnumerateArray().Where(x => Text(x, "type") == "CREATE").ToList();
                if (creates.Any(x => Text(x, "state") == "INVALID")) return new(CdekShipmentState.Rejected, uuid, tracking, ShipmentError(response.StatusCode, json, true), ShipmentDiagnostic(response.StatusCode, json));
                if (creates.Any(x => Text(x, "state") == "SUCCESSFUL") && uuid is not null && tracking is not null) return new(CdekShipmentState.Created, uuid, tracking);
            }
            if (method == HttpMethod.Get && uuid is not null && tracking is not null && entity.TryGetProperty("statuses", out var statuses) && statuses.ValueKind == JsonValueKind.Array && statuses.GetArrayLength() > 0)
                return new(CdekShipmentState.Created, uuid, tracking);
            return uuid is not null ? new(CdekShipmentState.Accepted, uuid, tracking) : new(CdekShipmentState.Unknown, Error: "Ответ СДЭК не содержит идентификатора отправления.");
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException || ex is OperationCanceledException && !ct.IsCancellationRequested)
        { return new(CdekShipmentState.Unknown, Error: "Не удалось подтвердить результат запроса СДЭК; требуется повторная проверка."); }
    }

    private static string ShipmentError(HttpStatusCode status, JsonElement json, bool rejected)
    {
        return ShipmentDiagnostic(status, json).Summary + "; " + (rejected ? "регистрация отклонена." : "требуется проверка состояния.");
    }

    private static CdekShipmentDiagnostic ShipmentDiagnostic(HttpStatusCode status, JsonElement json) =>
        new((int)status, ShipmentErrorCodes(json));

    private static IEnumerable<string> ShipmentErrorCodes(JsonElement json)
    {
        if (json.ValueKind != JsonValueKind.Object) yield break;
        if (json.TryGetProperty("errors", out var errors) && errors.ValueKind == JsonValueKind.Array)
            foreach (var error in errors.EnumerateArray())
            {
                var code = Text(error, "code");
                if (code is not null) yield return code;
            }
        if (json.TryGetProperty("requests", out var requests) && requests.ValueKind == JsonValueKind.Array)
            foreach (var request in requests.EnumerateArray())
                foreach (var code in ShipmentErrorCodes(request)) yield return code;
    }

    private static bool HasMissingEntityError(JsonElement json)
    {
        if (json.ValueKind != JsonValueKind.Object) return false;
        if (json.TryGetProperty("errors", out var errors) && errors.ValueKind == JsonValueKind.Array &&
            errors.EnumerateArray().Any(e => Text(e, "code") is "v2_entity_not_found" or "v2_entity_not_found_im_number" or "v2_order_not_found")) return true;
        return json.TryGetProperty("requests", out var requests) && requests.ValueKind == JsonValueKind.Array &&
            requests.EnumerateArray().Any(HasMissingEntityError);
    }

    private static string? Text(JsonElement element, string key) => element.ValueKind == JsonValueKind.Object && element.TryGetProperty(key, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
    private static int? Number(JsonElement element, string key) => element.ValueKind == JsonValueKind.Object && element.TryGetProperty(key, out var value) && value.TryGetInt32(out var number) ? number : null;
    private static double? Coordinate(JsonElement element, string key, double min, double max) =>
        element.ValueKind == JsonValueKind.Object && element.TryGetProperty(key, out var value)
        && value.TryGetDouble(out var coordinate) && double.IsFinite(coordinate) && coordinate >= min && coordinate <= max
            ? coordinate : null;
}
