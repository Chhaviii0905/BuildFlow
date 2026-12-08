namespace Core.Application.DTOs.Projects;

public class ProjectResponse
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public Guid OwnerId { get; set; }

    public DateTime CreatedAtUtc { get; set; }
}