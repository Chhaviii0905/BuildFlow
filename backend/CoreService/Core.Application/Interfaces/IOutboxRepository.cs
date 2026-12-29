
using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface IOutboxRepository
{
    Task<IReadOnlyList<OutboxMessage>> ClaimPendingMessagesAsync(int batchSize,
        TimeSpan lockDuration,
        CancellationToken cancellationToken);

    Task MarkAsProcessedAsync(
        Guid messageId,
        CancellationToken cancellationToken);

    Task MarkAsFailedAsync(
        Guid messageId,
        string error,
        TimeSpan retryDelay,
        CancellationToken cancellationToken);

    Task<DateTime?> GetNextWakeUpTimeAsync(CancellationToken cancellationToken);
}
