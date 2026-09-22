namespace EcoElement.Domain.Enums;

public enum PaymentMethod
{
    /// <summary>Legacy flow: the manager contacts the customer and sends payment details.</summary>
    ManagerConfirmation = 0,

    /// <summary>Card/SBP payment through YooKassa right after checkout.</summary>
    Online = 1,
}
