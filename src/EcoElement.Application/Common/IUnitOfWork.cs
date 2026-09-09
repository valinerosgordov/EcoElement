namespace EcoElement.Application.Common;

/// <summary>
/// Wraps a multi-step persistence operation in a single database transaction.
/// The transaction commits only when the operation returns a successful Result;
/// a failed Result or a thrown exception rolls back every change made inside.
/// </summary>
public interface IUnitOfWork
{
    Task<Result<T>> ExecuteInTransactionAsync<T>(
        Func<CancellationToken, Task<Result<T>>> operation,
        CancellationToken ct = default);
}
