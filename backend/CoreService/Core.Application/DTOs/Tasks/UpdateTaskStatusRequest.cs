
using System.ComponentModel.DataAnnotations;
using TaskStatusEnum = Core.Domain.Enums.TaskStatus;

namespace Core.Application.DTOs.Tasks;

public class UpdateTaskStatusRequest
{
    [Range(1, 4)]
    public TaskStatusEnum Status { get; set; }
}
