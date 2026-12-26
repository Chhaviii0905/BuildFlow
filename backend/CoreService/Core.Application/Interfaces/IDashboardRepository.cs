using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface IDashboardRepository
{
    Task<IReadOnlyList<Project>> GetAccessibleProjectsAsync(Guid userId);

    Task<IReadOnlyList<TaskItem>> GetTasksByProjectIdsAsync(
        IReadOnlyCollection<Guid> projectIds);
}