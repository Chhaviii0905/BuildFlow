
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace Core.Infrastructure.Repositories;

public class OutboxRepository : IOutboxRepository
{
    private readonly BuildFlowDbContext _context;

    public OutboxRepository(BuildFlowDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<OutboxMessage>> ClaimPendingMessagesAsync(
        int batchSize,
        TimeSpan lockDuration,
        CancellationToken cancellationToken)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        var now = DateTime.UtcNow;

        var messages = await _context.OutboxMessages
            .Where(x =>
                x.ProcessedAtUtc == null &&
                x.NextAttemptAtUtc <= now &&
                (x.LockedUntilUtc == null || x.LockedUntilUtc <= now))
            .OrderBy(x => x.OccurredAtUtc)
            .Take(batchSize)
            .ToListAsync(cancellationToken);

        foreach (var message in messages)
        {
            message.LockedUntilUtc = now.Add(lockDuration);
        }

        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return messages;
    }

    public async Task MarkAsProcessedAsync(
        Guid messageId,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        await _context.OutboxMessages
            .Where(x => x.Id == messageId && x.ProcessedAtUtc == null)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(x => x.ProcessedAtUtc, now)
                    .SetProperty(x => x.LockedUntilUtc, (DateTime?)null)
                    .SetProperty(x => x.LastError, (string?)null),
                cancellationToken);
    }

    public async Task MarkAsFailedAsync(
        Guid messageId,
        string error,
        TimeSpan retryDelay,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        var safeError = error.Length > 4000
            ? error[..4000]
            : error;

        await _context.OutboxMessages
            .Where(x => x.Id == messageId && x.ProcessedAtUtc == null)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(x => x.Attempts, x => x.Attempts + 1)
                    .SetProperty(x => x.NextAttemptAtUtc, now.Add(retryDelay))
                    .SetProperty(x => x.LockedUntilUtc, (DateTime?)null)
                    .SetProperty(x => x.LastError, safeError),
                cancellationToken);
    }

    public async Task<DateTime?> GetNextWakeUpTimeAsync(CancellationToken cancellationToken)
    {
        return await _context.OutboxMessages
            .Where(x => x.ProcessedAtUtc == null)
            .Select(x => (DateTime?)(
                x.LockedUntilUtc != null &&
                x.LockedUntilUtc > x.NextAttemptAtUtc
                    ? x.LockedUntilUtc.Value
                    : x.NextAttemptAtUtc))
            .MinAsync(cancellationToken);
    }
}
