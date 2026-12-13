
using System.ComponentModel.DataAnnotations;
using Core.Domain.Enums;

namespace Core.Application.DTOs.Tasks;

public class CreateTaskRequest
{
    [Required]
    public Guid ProjectId { get; set; }

    [Required]
    [StringLength(150, MinimumLength = 3)]
    public string Title { get; set; } = string.Empty;

    [StringLength(2000)]
    public string Description { get; set; } = string.Empty;

    public Guid? AssignedToUserId { get; set; }

    [Required]
    [Range(1, 4)]
    public TaskPriority Priority { get; set; } = TaskPriority.Medium;

    public DateTime? DueDateUtc { get; set; }
}
