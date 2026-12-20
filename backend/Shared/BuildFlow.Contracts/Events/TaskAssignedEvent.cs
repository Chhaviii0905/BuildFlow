
namespace BuildFlow.Contracts.Events;

public class TaskAssignedEvent
{
    public Guid TaskId { get; set; }

    public Guid ProjectId { get; set; }

    public Guid EventId { get; set; }

    public string TaskTitle { get; set; } = string.Empty;

    public Guid AssignedToUserId { get; set; }

    public string AssignedToEmail { get; set; } = string.Empty;

    public string AssignedToName { get; set; } = string.Empty;

    public Guid AssignedByUserId { get; set; }

    public DateTime AssignedAtUtc { get; set; }
}
