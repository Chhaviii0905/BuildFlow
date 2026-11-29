
namespace Core.Domain.Entities;

public class Comment
{
    public Guid Id { get; set; }

    public Guid TaskItemId { get; set; }

    public Guid UserId { get; set; }

    public string Content { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public TaskItem? TaskItem { get; set; }

    public User? User { get; set; }
}
