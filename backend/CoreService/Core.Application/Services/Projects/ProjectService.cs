using Core.Application.DTOs.Projects;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Domain.Enums;

namespace Core.Application.Services.Projects;

public class ProjectService : IProjectService
{
    private readonly IProjectRepository _projectRepository;

    public ProjectService(IProjectRepository projectRepository)
    {
        _projectRepository = projectRepository;
    }

    public async Task<ProjectResponse> CreateAsync(
        CreateProjectRequest request,
        Guid ownerId)
    {
        var project = new Project
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            Description = request.Description.Trim(),
            OwnerId = ownerId,
            CreatedAtUtc = DateTime.UtcNow
        };

        var ownerMembership = new ProjectMember
        {
            Id = Guid.NewGuid(),
            ProjectId = project.Id,
            UserId = ownerId,
            Role = ProjectRole.Admin,
            JoinedAtUtc = DateTime.UtcNow
        };

        var createdProject = await _projectRepository.CreateAsync(
            project,
            ownerMembership
        );

        return new ProjectResponse
        {
            Id = createdProject.Id,
            Name = createdProject.Name,
            Description = createdProject.Description,
            OwnerId = createdProject.OwnerId,
            CreatedAtUtc = createdProject.CreatedAtUtc
        };
    }

    public async Task<IReadOnlyList<ProjectResponse>> GetMyProjectsAsync(
    Guid userId)
    {
        var projects = await _projectRepository.GetByUserIdAsync(userId);

        return projects.Select(MapToResponse).ToList();
    }

    public async Task<ProjectResponse?> GetByIdAsync(
        Guid projectId,
        Guid userId)
    {
        var project = await _projectRepository.GetByIdForUserAsync(
            projectId,
            userId);

        return project is null ? null : MapToResponse(project);
    }

    private static ProjectResponse MapToResponse(Project project)
    {
        return new ProjectResponse
        {
            Id = project.Id,
            Name = project.Name,
            Description = project.Description,
            OwnerId = project.OwnerId,
            CreatedAtUtc = project.CreatedAtUtc
        };
    }
}