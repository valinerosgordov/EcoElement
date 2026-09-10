namespace EcoElement.Api;

/// <summary>Readiness of this host's database bootstrap, shared through DI.</summary>
public sealed class DatabaseInitializationState
{
    public bool IsCompleted { get; private set; }

    public void MarkCompleted() => IsCompleted = true;
}
