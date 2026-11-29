
using Core.Domain.Enums;

namespace Core.Domain.Entities;

public class ProjectMember
{
    public Guid Id { get; set; }

    public Guid ProjectId { get; set; }

    public Guid UserId { get; set; }

    public DateTime JoinedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Project? Project { get; set; }

    public User? User { get; set; }
    public ProjectRole Role { get; set; } = ProjectRole.Member;
}
