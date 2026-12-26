using System.ComponentModel.DataAnnotations;

namespace Core.Application.DTOs.Comments;

public class UpdateCommentRequest
{
    [Required]
    [MaxLength(2000)]
    public string Content { get; set; } = string.Empty;
}