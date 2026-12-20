using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface IProjectRepository
{
    Task<Project> CreateAsync(Project project, ProjectMember ownerMembership);
    Task<IReadOnlyList<Project>> GetByUserIdAsync(Guid userId);
    Task<Project?> GetByIdForUserAsync(Guid projectId, Guid userId);
    Task<ProjectMember?> GetProjectMemberAsync(Guid projectId, Guid userId);

    Task<IReadOnlyList<ProjectMember>> GetProjectMembersAsync(Guid projectId);

    Task AddProjectMemberAsync(ProjectMember member);
    Task<Project?> GetByIdAsync(Guid projectId);
}