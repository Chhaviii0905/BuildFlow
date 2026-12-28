
using BuildFlow.Contracts.Events;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using NotificationService.Data;
using NotificationService.Entities;
using NotificationService.Hubs;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using System.Text;
using System.Text.Json;

namespace NotificationService;

public class Worker : BackgroundService
{
    private const string ExchangeName = "buildflow.events";
    private const string QueueName = "notification.events";
    private const string RoutingPattern = "task.*";

    private const string RetryExchangeName = "buildflow.retry";
    private const string RetryQueueName = "notification.events.retry";

    private const string DeadLetterExchangeName = "buildflow.dead";
    private const string DeadLetterQueueName = "notification.events.dead";

    private const int MaxRetryCount = 5;
    private const int RetryDelayMilliseconds = 30000;

    private readonly ILogger<Worker> _logger;
    private readonly IHubContext<NotificationHub> _hubContext;
    private readonly IConnectionFactory _connectionFactory;
    private readonly IServiceScopeFactory _scopeFactory;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public Worker(
        ILogger<Worker> logger,
        IHubContext<NotificationHub> hubContext,
        IConnectionFactory connectionFactory,
        IServiceScopeFactory scopeFactory)
    {
        _logger = logger;
        _hubContext = hubContext;
        _connectionFactory = connectionFactory;
        _scopeFactory = scopeFactory;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        var retryDelay = TimeSpan.FromSeconds(2);
        var maxRetryDelay = TimeSpan.FromSeconds(30);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                _logger.LogInformation(
                    "Attempting to connect to RabbitMQ.");

                await using var connection =
                    await _connectionFactory.CreateConnectionAsync(
                        stoppingToken);

                await using var channel =
                    await connection.CreateChannelAsync(
                        cancellationToken: stoppingToken);

                // Separate channel for retry/dead-letter publishing.
                await using var publisherChannel =
                    await connection.CreateChannelAsync(
                        new CreateChannelOptions(
                            publisherConfirmationsEnabled: true,
                            publisherConfirmationTrackingEnabled: true),
                        stoppingToken);

                await DeclareRabbitMqTopologyAsync(
                    channel,
                    stoppingToken);

                await DeclareRabbitMqTopologyAsync(
                    publisherChannel,
                    stoppingToken);

                await channel.BasicQosAsync(
                    prefetchSize: 0,
                    prefetchCount: 10,
                    global: false,
                    cancellationToken: stoppingToken);

                var rabbitConsumer =
                    new AsyncEventingBasicConsumer(channel);

                rabbitConsumer.ReceivedAsync += async (_, eventArgs) =>
                {
                    try
                    {
                        await ProcessMessageAsync(
                            eventArgs,
                            stoppingToken);

                        await channel.BasicAckAsync(
                            deliveryTag: eventArgs.DeliveryTag,
                            multiple: false,
                            cancellationToken: stoppingToken);
                    }
                    catch (OperationCanceledException)
                        when (stoppingToken.IsCancellationRequested)
                    {
                        // Leave the message unacknowledged.
                        // RabbitMQ will redeliver it when the channel closes.
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(
                            ex,
                            "Failed to process message. RoutingKey: {RoutingKey}",
                            eventArgs.RoutingKey);

                        try
                        {
                            await PublishRetryOrDeadLetterAsync(
                                eventArgs,
                                publisherChannel,
                                stoppingToken);

                            // Acknowledge original only after the
                            // retry/dead-letter publish is confirmed.
                            await channel.BasicAckAsync(
                                deliveryTag: eventArgs.DeliveryTag,
                                multiple: false,
                                cancellationToken: stoppingToken);
                        }
                        catch (OperationCanceledException)
                            when (stoppingToken.IsCancellationRequested)
                        {
                            // Application is shutting down.
                        }
                        catch (Exception publishException)
                        {
                            _logger.LogError(
                                publishException,
                                "Unable to publish retry/dead-letter message. Requeuing original.");

                            if (channel.IsOpen &&
                                !stoppingToken.IsCancellationRequested)
                            {
                                await channel.BasicNackAsync(
                                    deliveryTag: eventArgs.DeliveryTag,
                                    multiple: false,
                                    requeue: true,
                                    cancellationToken: stoppingToken);
                            }
                        }
                    }
                };

                await channel.BasicConsumeAsync(
                    queue: QueueName,
                    autoAck: false,
                    consumer: rabbitConsumer,
                    cancellationToken: stoppingToken);

                _logger.LogInformation(
                    "Connected to RabbitMQ. Listening for notifications.");

                retryDelay = TimeSpan.FromSeconds(2);

                while (!stoppingToken.IsCancellationRequested &&
                       connection.IsOpen &&
                       channel.IsOpen &&
                       publisherChannel.IsOpen)
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(2),
                        stoppingToken);
                }

                if (!stoppingToken.IsCancellationRequested)
                {
                    _logger.LogWarning(
                        "RabbitMQ connection or channel closed. Reconnecting.");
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
                    "RabbitMQ connection or consumer failed.");
            }

            if (stoppingToken.IsCancellationRequested)
            {
                break;
            }

            _logger.LogWarning(
                "Retrying RabbitMQ connection in {Delay} seconds.",
                retryDelay.TotalSeconds);

            try
            {
                await Task.Delay(retryDelay, stoppingToken);
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                break;
            }

            retryDelay = TimeSpan.FromSeconds(
                Math.Min(
                    retryDelay.TotalSeconds * 2,
                    maxRetryDelay.TotalSeconds));
        }

        _logger.LogInformation(
            "NotificationService worker is stopping.");
    }

    private static async Task DeclareRabbitMqTopologyAsync(
        IChannel channel,
        CancellationToken cancellationToken)
    {
        await channel.ExchangeDeclareAsync(
            exchange: ExchangeName,
            type: ExchangeType.Topic,
            durable: true,
            autoDelete: false,
            cancellationToken: cancellationToken);

        await channel.QueueDeclareAsync(
            queue: QueueName,
            durable: true,
            exclusive: false,
            autoDelete: false,
            cancellationToken: cancellationToken);

        await channel.QueueBindAsync(
            queue: QueueName,
            exchange: ExchangeName,
            routingKey: RoutingPattern,
            cancellationToken: cancellationToken);

        // Retry exchange and queue.
        await channel.ExchangeDeclareAsync(
            exchange: RetryExchangeName,
            type: ExchangeType.Topic,
            durable: true,
            autoDelete: false,
            cancellationToken: cancellationToken);

        var retryQueueArguments = new Dictionary<string, object?>
        {
            ["x-message-ttl"] = RetryDelayMilliseconds,
            ["x-dead-letter-exchange"] = ExchangeName
        };

        await channel.QueueDeclareAsync(
            queue: RetryQueueName,
            durable: true,
            exclusive: false,
            autoDelete: false,
            arguments: retryQueueArguments,
            cancellationToken: cancellationToken);

        await channel.QueueBindAsync(
            queue: RetryQueueName,
            exchange: RetryExchangeName,
            routingKey: RoutingPattern,
            cancellationToken: cancellationToken);

        // Dead-letter exchange and queue.
        await channel.ExchangeDeclareAsync(
            exchange: DeadLetterExchangeName,
            type: ExchangeType.Fanout,
            durable: true,
            autoDelete: false,
            cancellationToken: cancellationToken);

        await channel.QueueDeclareAsync(
            queue: DeadLetterQueueName,
            durable: true,
            exclusive: false,
            autoDelete: false,
            cancellationToken: cancellationToken);

        await channel.QueueBindAsync(
            queue: DeadLetterQueueName,
            exchange: DeadLetterExchangeName,
            routingKey: string.Empty,
            cancellationToken: cancellationToken);
    }

    private async Task ProcessMessageAsync(
        BasicDeliverEventArgs eventArgs,
        CancellationToken stoppingToken)
    {
        var message = Encoding.UTF8.GetString(
            eventArgs.Body.Span);

        Notification? notification = null;
        Guid eventId;

        if (eventArgs.RoutingKey == "task.assigned")
        {
            var assignedEvent =
                JsonSerializer.Deserialize<TaskAssignedEvent>(
                    message,
                    JsonOptions);

            if (assignedEvent == null ||
                assignedEvent.TaskId == Guid.Empty ||
                assignedEvent.EventId == Guid.Empty ||
                assignedEvent.AssignedToUserId == Guid.Empty)
            {
                throw new InvalidOperationException(
                    "Invalid TaskAssigned event.");
            }

            eventId = assignedEvent.EventId;

            notification = new Notification
            {
                Id = Guid.NewGuid(),
                EventId = eventId,
                TaskId = assignedEvent.TaskId,
                UserId = assignedEvent.AssignedToUserId,
                Title = "New task assigned",
                Message = $"You have been assigned a task: {assignedEvent.TaskTitle}",
                Type = "TaskAssigned",
                IsRead = false,
                CreatedAtUtc = DateTime.UtcNow
            };
        }
        else if (eventArgs.RoutingKey == "task.status_changed")
        {
            var statusChangedEvent =
                JsonSerializer.Deserialize<TaskStatusChangedEvent>(
                    message,
                    JsonOptions);

            if (statusChangedEvent == null ||
                statusChangedEvent.TaskId == Guid.Empty ||
                statusChangedEvent.EventId == Guid.Empty)
            {
                throw new InvalidOperationException(
                    "Invalid TaskStatusChanged event.");
            }

            eventId = statusChangedEvent.EventId;

            if (statusChangedEvent.AssignedToUserId.HasValue)
            {
                notification = new Notification
                {
                    Id = Guid.NewGuid(),
                    EventId = eventId,
                    TaskId = statusChangedEvent.TaskId,
                    UserId = statusChangedEvent.AssignedToUserId.Value,
                    Title = "Task status updated",
                    Message = $"The status of task '{statusChangedEvent.TaskTitle}' changed from {statusChangedEvent.PreviousStatus} to {statusChangedEvent.NewStatus}.",
                    Type = "TaskStatusChanged",
                    IsRead = false,
                    CreatedAtUtc = DateTime.UtcNow
                };
            }
        }
        else
        {
            _logger.LogWarning(
                "Unknown routing key received: {RoutingKey}",
                eventArgs.RoutingKey);

            return;
        }

        if (notification == null)
        {
            _logger.LogInformation(
                "No notification required for event {EventId}.",
                eventId);

            return;
        }

        using var scope = _scopeFactory.CreateScope();

        var dbContext = scope.ServiceProvider
            .GetRequiredService<NotificationDbContext>();

        // First check: avoid unnecessary duplicate inserts.
        var alreadyExists = await dbContext.Notifications
            .AnyAsync(
                x => x.EventId == eventId,
                stoppingToken);

        if (alreadyExists)
        {
            _logger.LogInformation(
                "Duplicate event {EventId} detected. Skipping notification.",
                eventId);

            return;
        }

        dbContext.Notifications.Add(notification);

        try
        {
            await dbContext.SaveChangesAsync(stoppingToken);
        }
        catch (DbUpdateException)
        {
            // The unique index is the final protection against
            // simultaneous duplicate deliveries.
            dbContext.Entry(notification).State = EntityState.Detached;

            var duplicateExists = await dbContext.Notifications
                .AnyAsync(
                    x => x.EventId == eventId,
                    stoppingToken);

            if (duplicateExists)
            {
                _logger.LogInformation(
                    "Duplicate event {EventId} rejected by database index.",
                    eventId);

                return;
            }

            throw;
        }

        _logger.LogInformation(
            "Notification saved. EventId: {EventId}, NotificationId: {NotificationId}",
            eventId,
            notification.Id);

        try
        {
            await _hubContext.Clients
                .Group(notification.UserId.ToString())
                .SendAsync(
                    "ReceiveNotification",
                    new
                    {
                        notification.Id,
                        notification.TaskId,
                        notification.Title,
                        notification.Message,
                        notification.Type,
                        notification.IsRead,
                        notification.CreatedAtUtc
                    },
                    stoppingToken);

            _logger.LogInformation(
                "Real-time notification sent to UserId: {UserId}",
                notification.UserId);
        }
        catch (Exception ex)
        {
            // The notification is already persisted.
            // The frontend can retrieve it through its API.
            _logger.LogError(
                ex,
                "Notification saved, but SignalR delivery failed for UserId: {UserId}",
                notification.UserId);
        }
    }

    private async Task PublishRetryOrDeadLetterAsync(
        BasicDeliverEventArgs eventArgs,
        IChannel publisherChannel,
        CancellationToken cancellationToken)
    {
        var currentRetryCount = GetRetryCount(eventArgs.BasicProperties);

        var properties = new BasicProperties
        {
            Persistent = true,
            MessageId = eventArgs.BasicProperties.MessageId,
            Type = eventArgs.BasicProperties.Type,
            ContentType = eventArgs.BasicProperties.ContentType,
            Headers = eventArgs.BasicProperties.Headers == null
                ? new Dictionary<string, object?>()
                : new Dictionary<string, object?>(
                    eventArgs.BasicProperties.Headers)
        };

        string destinationExchange;

        if (currentRetryCount < MaxRetryCount)
        {
            var nextRetryCount = currentRetryCount + 1;

            properties.Headers["x-retry-count"] = nextRetryCount;

            destinationExchange = RetryExchangeName;

            _logger.LogWarning(
                "Scheduling retry {RetryCount}/{MaxRetryCount} for routing key {RoutingKey}.",
                nextRetryCount,
                MaxRetryCount,
                eventArgs.RoutingKey);
        }
        else
        {
            destinationExchange = DeadLetterExchangeName;

            _logger.LogError(
                "Message exceeded {MaxRetryCount} retries. Sending to dead-letter queue. RoutingKey: {RoutingKey}",
                MaxRetryCount,
                eventArgs.RoutingKey);
        }

        await publisherChannel.BasicPublishAsync(
            exchange: destinationExchange,
            routingKey: eventArgs.RoutingKey,
            mandatory: true,
            basicProperties: properties,
            body: eventArgs.Body,
            cancellationToken: cancellationToken);
    }

    private static int GetRetryCount(
        IReadOnlyBasicProperties properties)
    {
        if (properties.Headers == null ||
            !properties.Headers.TryGetValue(
                "x-retry-count",
                out var value) ||
            value == null)
        {
            return 0;
        }

        return value switch
        {
            byte number => number,
            short number => number,
            int number => number,
            long number => checked((int)number),
            byte[] bytes when int.TryParse(
                Encoding.UTF8.GetString(bytes),
                out var parsed) => parsed,
            _ => 0
        };
    }
}
