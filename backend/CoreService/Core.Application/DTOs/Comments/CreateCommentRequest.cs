using System.ComponentModel.DataAnnotations;

namespace Core.Application.DTOs.Comments;

public class CreateCommentRequest
{
    [Required]
    public Guid TaskItemId { get; set; }

    [Required]
    [MaxLength(2000)]
    public string Content { get; set; } = string.Empty;
}