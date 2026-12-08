using Core.Domain.Enums;

namespace Core.Application.DTOs.Projects;

public class ProjectMemberResponse
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public ProjectRole Role { get; set; }
    public DateTime JoinedAtUtc { get; set; }
}