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

public sealed record CdekShipmentResult(CdekShipmentState State, string? Uuid = null, string? TrackingNumber = null, string? Error = null);
