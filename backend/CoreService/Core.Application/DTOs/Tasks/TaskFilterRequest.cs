using Core.Domain.Enums;

namespace Core.Application.DTOs.Tasks;

using TaskStatus = Core.Domain.Enums.TaskStatus;

public class TaskFilterRequest
{
    public string? Search { get; set; }
    public TaskStatus? Status { get; set; }
    public TaskPriority? Priority { get; set; }
    public Guid? AssignedToUserId { get; set; }
}