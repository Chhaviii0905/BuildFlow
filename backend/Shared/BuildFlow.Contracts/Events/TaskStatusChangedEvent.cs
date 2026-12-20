namespace BuildFlow.Contracts.Events;

public class TaskStatusChangedEvent
{
    public Guid TaskId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid EventId { get; set; }
    public string TaskTitle { get; set; } = string.Empty;

    public string PreviousStatus { get; set; } = string.Empty;
    public string NewStatus { get; set; } = string.Empty;

    public Guid ChangedByUserId { get; set; }
    public DateTime ChangedAtUtc { get; set; }
    public Guid? AssignedToUserId { get; set; }
}