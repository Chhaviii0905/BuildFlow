
using System.Text;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RabbitMQ.Client;

namespace Core.Infrastructure.Messaging;

public class OutboxPublisherService : BackgroundService
{
    private const string ExchangeName = "buildflow.events";
    private const int BatchSize = 20;
    private static readonly TimeSpan FallbackWait = TimeSpan.FromMinutes(5);

    private readonly IConnectionFactory _connectionFactory;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IOutboxSignal _outboxSignal;
    private readonly ILogger<OutboxPublisherService> _logger;

    public OutboxPublisherService(
        IConnectionFactory connectionFactory,
        IServiceScopeFactory scopeFactory,
        IOutboxSignal outboxSignal,
        ILogger<OutboxPublisherService> logger)
    {
        _connectionFactory = connectionFactory;
        _scopeFactory = scopeFactory;
        _outboxSignal = outboxSignal;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var connection =
                    await _connectionFactory.CreateConnectionAsync(
                        stoppingToken);

                await using var channel =
                    await connection.CreateChannelAsync(
                        new CreateChannelOptions(
                            publisherConfirmationsEnabled: true,
                            publisherConfirmationTrackingEnabled: true),
                        stoppingToken);

                await channel.ExchangeDeclareAsync(
                    exchange: ExchangeName,
                    type: ExchangeType.Topic,
                    durable: true,
                    autoDelete: false,
                    arguments: null,
                    cancellationToken: stoppingToken);

                _logger.LogInformation(
                    "Outbox publisher connected to RabbitMQ.");

                while (!stoppingToken.IsCancellationRequested &&
                       connection.IsOpen &&
                       channel.IsOpen)
                {
                    IReadOnlyList<OutboxMessage> messages;

                    await using (var scope = _scopeFactory.CreateAsyncScope())
                    {
                        var repository = scope.ServiceProvider
                            .GetRequiredService<IOutboxRepository>();

                        messages = await repository.ClaimPendingMessagesAsync(
                            BatchSize,
                            TimeSpan.FromMinutes(2),
                            stoppingToken);
                    }

                    if (messages.Count == 0)
                    {
                        DateTime? nextWakeUp;

                        await using (var scope = _scopeFactory.CreateAsyncScope())
                        {
                            var repository = scope.ServiceProvider
                                .GetRequiredService<IOutboxRepository>();

                            nextWakeUp =
                                await repository.GetNextWakeUpTimeAsync(
                                    stoppingToken);
                        }

                        var waitTime = FallbackWait;

                        if (nextWakeUp.HasValue)
                        {
                            var remainingTime =
                                nextWakeUp.Value - DateTime.UtcNow;

                            if (remainingTime > TimeSpan.Zero &&
                                remainingTime < FallbackWait)
                            {
                                waitTime = remainingTime;
                            }
                            else if (remainingTime <= TimeSpan.Zero)
                            {
                                waitTime = TimeSpan.FromSeconds(1);
                            }
                        }

                        await _outboxSignal.WaitAsync(
                            waitTime,
                            stoppingToken);

                        continue;
                    }

                    foreach (var message in messages)
                    {
                        stoppingToken.ThrowIfCancellationRequested();

                        try
                        {
                            var body = Encoding.UTF8.GetBytes(message.Content);

                            var properties = new BasicProperties
                            {
                                Persistent = true,
                                MessageId = message.Id.ToString(),
                                Type = message.EventType,
                                ContentType = "application/json",
                                Timestamp = new AmqpTimestamp(
                                    DateTimeOffset.UtcNow.ToUnixTimeSeconds())
                            };

                            await channel.BasicPublishAsync(
                                exchange: ExchangeName,
                                routingKey: message.EventType,
                                mandatory: true,
                                basicProperties: properties,
                                body: body,
                                cancellationToken: stoppingToken);

                            await using var scope =
                                _scopeFactory.CreateAsyncScope();

                            var repository = scope.ServiceProvider
                                .GetRequiredService<IOutboxRepository>();

                            await repository.MarkAsProcessedAsync(
                                message.Id,
                                stoppingToken);

                            _logger.LogInformation(
                                "Published outbox event {EventId} ({EventType}).",
                                message.Id,
                                message.EventType);
                        }
                        catch (OperationCanceledException)
                            when (stoppingToken.IsCancellationRequested)
                        {
                            throw;
                        }
                        catch (Exception ex)
                        {
                            var retryDelay = GetRetryDelay(message.Attempts);

                            _logger.LogError(
                                ex,
                                "Failed to publish outbox event {EventId}. Retrying in {Delay}.",
                                message.Id,
                                retryDelay);

                            await using var scope =
                                _scopeFactory.CreateAsyncScope();

                            var repository = scope.ServiceProvider
                                .GetRequiredService<IOutboxRepository>();

                            await repository.MarkAsFailedAsync(
                                message.Id,
                                ex.Message,
                                retryDelay,
                                stoppingToken);
                        }
                    }
                }
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Outbox publisher connection failed. Reconnecting in 5 seconds.");

                try
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(5),
                        stoppingToken);
                }
                catch (OperationCanceledException)
                    when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
            }
        }
    }

    private static TimeSpan GetRetryDelay(int attempts)
    {
        var exponent = Math.Min(attempts, 8);
        var seconds = Math.Min(5 * Math.Pow(2, exponent), 300);

        return TimeSpan.FromSeconds(seconds);
    }
}
