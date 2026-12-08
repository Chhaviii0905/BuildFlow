using Core.Application.DTOs.Projects;

namespace Core.Application.Interfaces;

public interface IProjectService
{
    Task<ProjectResponse> CreateAsync(
        CreateProjectRequest request,
        Guid ownerId);

    Task<IReadOnlyList<ProjectResponse>> GetMyProjectsAsync(
        Guid userId);
    Task<ProjectResponse?> GetByIdAsync(
        Guid projectId,
        Guid userId);
}