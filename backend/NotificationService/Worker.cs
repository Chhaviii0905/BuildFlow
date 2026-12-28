
using BuildFlow.Contracts.Events;
using Microsoft.AspNetCore.SignalR;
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

                const string exchangeName = "buildflow.events";
                const string queueName = "notification.events";
                const string routingKey = "task.*";

                await channel.ExchangeDeclareAsync(
                    exchange: exchangeName,
                    type: ExchangeType.Topic,
                    durable: true,
                    autoDelete: false,
                    cancellationToken: stoppingToken);

                await channel.QueueDeclareAsync(
                    queue: queueName,
                    durable: true,
                    exclusive: false,
                    autoDelete: false,
                    cancellationToken: stoppingToken);

                await channel.QueueBindAsync(
                    queue: queueName,
                    exchange: exchangeName,
                    routingKey: routingKey,
                    cancellationToken: stoppingToken);

                // Limit unacknowledged messages.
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
                            channel,
                            stoppingToken);
                    }
                    catch (OperationCanceledException)
                        when (stoppingToken.IsCancellationRequested)
                    {
                        // Application is shutting down.
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(
                            ex,
                            "Error processing RabbitMQ message.");

                        // Preserve the existing retry behavior for now.
                        try
                        {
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
                        catch (Exception nackException)
                        {
                            _logger.LogWarning(
                                nackException,
                                "Unable to reject RabbitMQ message. The channel may have closed.");
                        }
                    }
                };

                await channel.BasicConsumeAsync(
                    queue: queueName,
                    autoAck: false,
                    consumer: rabbitConsumer,
                    cancellationToken: stoppingToken);

                _logger.LogInformation(
                    "Connected to RabbitMQ. Listening for messages.");

                // Reset retry delay after a successful connection.
                retryDelay = TimeSpan.FromSeconds(2);

                // Monitor the connection and channel.
                while (!stoppingToken.IsCancellationRequested &&
                       connection.IsOpen &&
                       channel.IsOpen)
                {
                    await Task.Delay(
                        TimeSpan.FromSeconds(2),
                        stoppingToken);
                }

                if (!stoppingToken.IsCancellationRequested)
                {
                    _logger.LogWarning(
                        "RabbitMQ connection or channel was closed. Reconnecting.");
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
                Math.Min(retryDelay.TotalSeconds * 2,
                         maxRetryDelay.TotalSeconds));
        }

        _logger.LogInformation(
            "NotificationService worker is stopping.");
    }

    private async Task ProcessMessageAsync(
        BasicDeliverEventArgs eventArgs,
        IChannel channel,
        CancellationToken stoppingToken)
    {
        var message = Encoding.UTF8.GetString(
            eventArgs.Body.Span);

        Notification? notification = null;

        if (eventArgs.RoutingKey == "task.assigned")
        {
            var assignedEvent =
                JsonSerializer.Deserialize<TaskAssignedEvent>(
                    message,
                    JsonOptions);

            if (assignedEvent == null ||
                assignedEvent.TaskId == Guid.Empty)
            {
                throw new InvalidOperationException(
                    "Invalid TaskAssigned event.");
            }

            _logger.LogInformation(
                "Received TaskAssigned event. TaskId: {TaskId}",
                assignedEvent.TaskId);

            notification = new Notification
            {
                Id = Guid.NewGuid(),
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
                statusChangedEvent.TaskId == Guid.Empty)
            {
                throw new InvalidOperationException(
                    "Invalid TaskStatusChanged event.");
            }

            _logger.LogInformation(
                "Received TaskStatusChanged event. TaskId: {TaskId}",
                statusChangedEvent.TaskId);

            if (statusChangedEvent.AssignedToUserId.HasValue)
            {
                notification = new Notification
                {
                    Id = Guid.NewGuid(),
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
        }

        if (notification != null)
        {
            using var scope = _scopeFactory.CreateScope();

            var dbContext = scope.ServiceProvider
                .GetRequiredService<NotificationDbContext>();

            dbContext.Notifications.Add(notification);

            await dbContext.SaveChangesAsync(stoppingToken);

            _logger.LogInformation(
                "Notification saved. NotificationId: {NotificationId}, TaskId: {TaskId}, UserId: {UserId}",
                notification.Id,
                notification.TaskId,
                notification.UserId);

            try
            {
                await _hubContext.Clients
                    .Group(notification.UserId.ToString())
                    .SendAsync("ReceiveNotification", new
                    {
                        notification.Id,
                        notification.TaskId,
                        notification.Title,
                        notification.Message,
                        notification.Type,
                        notification.IsRead,
                        notification.CreatedAtUtc
                    }, stoppingToken);

                _logger.LogInformation(
                    "Real-time notification sent to UserId: {UserId}",
                    notification.UserId);
            }
            catch (Exception ex)
            {
                // Notification is already saved in the database.
                // A later frontend refresh can retrieve it.
                _logger.LogError(
                    ex,
                    "Notification saved, but SignalR delivery failed for UserId: {UserId}",
                    notification.UserId);
            }
        }
        else
        {
            _logger.LogInformation(
                "No notification created for routing key {RoutingKey}.",
                eventArgs.RoutingKey);
        }

        // Acknowledge after successful processing.
        await channel.BasicAckAsync(
            deliveryTag: eventArgs.DeliveryTag,
            multiple: false,
            cancellationToken: stoppingToken);
    }
}
