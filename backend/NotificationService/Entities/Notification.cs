namespace NotificationService.Entities;

public class Notification
{
    public Guid Id { get; set; }

    public Guid? EventId { get; set; }

    public Guid TaskId { get; set; }

    public Guid UserId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Message { get; set; } = string.Empty;

    public string Type { get; set; } = string.Empty;

    public bool IsRead { get; set; } = false;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}