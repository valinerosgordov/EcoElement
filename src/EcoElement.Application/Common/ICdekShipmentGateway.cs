using EcoElement.Domain.Entities;

namespace EcoElement.Application.Common;

public interface ICdekShipmentGateway
{
    bool IsShipmentEnabled { get; }
    Result<string> BuildShipmentRequest(Order order);
    Task<CdekShipmentResult> SubmitAsync(string requestJson, CancellationToken ct = default);
    Task<CdekShipmentResult> FindAsync(string? uuid, string orderNumber, CancellationToken ct = default);
}

public enum CdekShipmentState { Unknown, NotFound, Accepted, Created, Rejected }

public sealed record CdekShipmentResult(CdekShipmentState State, string? Uuid = null, string? TrackingNumber = null, string? Error = null,
    CdekShipmentDiagnostic? Diagnostic = null);

public sealed class CdekShipmentDiagnostic
{
    public string Summary { get; }

    public CdekShipmentDiagnostic(int httpStatus, IEnumerable<string> errorCodes)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(httpStatus, 100);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(httpStatus, 599);
        var codes = errorCodes.Where(IsMachineCode).Distinct(StringComparer.Ordinal).Take(8).ToArray();
        Summary = $"СДЭК HTTP {httpStatus}" + (codes.Length > 0 ? $"; коды: {string.Join(", ", codes)}" : "");
    }

    private static bool IsMachineCode(string code)
    {
        if (code is not { Length: > 0 and <= 96 }) return false;
        var prefixLength = code.StartsWith("v2_", StringComparison.Ordinal) ? 3 :
            code.StartsWith("error_", StringComparison.Ordinal) ? 6 : 0;
        return prefixLength > 0 && code.Length > prefixLength &&
            code.Skip(prefixLength).All(c => c is >= 'a' and <= 'z' or '_');
    }
}
