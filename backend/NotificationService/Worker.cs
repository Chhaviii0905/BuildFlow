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
        try
        {
            // 1. Connect to RabbitMQ
            await using var connection =
                await _connectionFactory.CreateConnectionAsync(stoppingToken);

            await using var channel =
                await connection.CreateChannelAsync(
                    cancellationToken: stoppingToken);

            const string exchangeName = "buildflow.events";
            const string queueName = "notification.events";
            const string routingKey = "task.*";

            // 2. Declare Exchange
            await channel.ExchangeDeclareAsync(
                exchange: exchangeName,
                type: ExchangeType.Topic,
                durable: true,
                autoDelete: false,
                cancellationToken: stoppingToken);

            // 3. Declare Queue
            await channel.QueueDeclareAsync(
                queue: queueName,
                durable: true,
                exclusive: false,
                autoDelete: false,
                cancellationToken: stoppingToken);

            // 4. Bind Queue to Exchange
            await channel.QueueBindAsync(
                queue: queueName,
                exchange: exchangeName,
                routingKey: routingKey,
                cancellationToken: stoppingToken);

            // 5. Create ONE asynchronous consumer
            var rabbitConsumer = new AsyncEventingBasicConsumer(channel);

            rabbitConsumer.ReceivedAsync += async (_, eventArgs) =>
            {
                try
                {
                    var message = Encoding.UTF8.GetString(
                        eventArgs.Body.Span);

                    Notification? notification = null;

                    var jsonOptions = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    };

                    // 6. Handle TaskAssigned event
                    if (eventArgs.RoutingKey == "task.assigned")
                    {
                        var assignedEvent =
                            JsonSerializer.Deserialize<TaskAssignedEvent>(
                                message,
                                jsonOptions);

                        if (assignedEvent == null)
                        {
                            throw new InvalidOperationException(
                                "Could not deserialize TaskAssignedEvent.");
                        }

                        _logger.LogInformation(
                            "Received TaskAssigned event. TaskId: {TaskId}",
                            assignedEvent.TaskId);

                        if (assignedEvent.TaskId == Guid.Empty)
                        {
                            throw new InvalidOperationException(
                                "TaskAssigned event contains an empty TaskId.");
                        }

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

                    // 7. Handle TaskStatusChanged event
                    else if (eventArgs.RoutingKey == "task.status_changed")
                    {
                        var statusChangedEvent =
                            JsonSerializer.Deserialize<TaskStatusChangedEvent>(
                                message,
                                jsonOptions);

                        if (statusChangedEvent == null)
                        {
                            throw new InvalidOperationException(
                                "Could not deserialize TaskStatusChangedEvent.");
                        }

                        _logger.LogInformation(
                            "Received TaskStatusChanged event. TaskId: {TaskId}",
                            statusChangedEvent.TaskId);

                        if (statusChangedEvent.TaskId == Guid.Empty)
                        {
                            throw new InvalidOperationException(
                                "TaskStatusChanged event contains an empty TaskId.");
                        }

                        // Notify only when the task has an assignee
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

                    // 8. Save notification to Notification Database
                    if (notification != null)
                    {
                        using var scope = _scopeFactory.CreateScope();

                        var dbContext = scope.ServiceProvider
                            .GetRequiredService<NotificationDbContext>();

                        dbContext.Notifications.Add(notification);

                        await dbContext.SaveChangesAsync(stoppingToken);

                        _logger.LogInformation(
                            "Notification saved. NotificationId: {NotificationId}, TaskId: {TaskId}, UserId: {UserId}, Type: {Type}",
                            notification.Id,
                            notification.TaskId,
                            notification.UserId,
                            notification.Type);

                        // Push notification to the specific user through SignalR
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
                        catch (Exception signalRException)
                        {
                            _logger.LogError(
                                signalRException,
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

                    // 9. Acknowledge after successful processing
                    await channel.BasicAckAsync(
                        deliveryTag: eventArgs.DeliveryTag,
                        multiple: false,
                        cancellationToken: stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Error processing RabbitMQ message.");

                    await channel.BasicNackAsync(
                        deliveryTag: eventArgs.DeliveryTag,
                        multiple: false,
                        requeue: true,
                        cancellationToken: stoppingToken);
                }
            };

            // 10. Start consuming messages
            await channel.BasicConsumeAsync(
                queue: queueName,
                autoAck: false,
                consumer: rabbitConsumer,
                cancellationToken: stoppingToken);

            _logger.LogInformation(
                "NotificationService is now listening for messages.");

            // Keep the worker alive
            await Task.Delay(
                Timeout.Infinite,
                stoppingToken);
        }
        catch (OperationCanceledException)
            when (stoppingToken.IsCancellationRequested)
        {
            _logger.LogInformation(
                "NotificationService is stopping.");
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Error while connecting to RabbitMQ.");

            throw;
        }
    }
}