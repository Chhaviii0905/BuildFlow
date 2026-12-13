using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface ITaskRepository
{
    Task<TaskItem> CreateAsync(TaskItem task);
    Task<IReadOnlyList<TaskItem>> GetByProjectIdAsync(Guid projectId);
    Task<TaskItem?> GetByIdAsync(Guid taskId);
    Task<TaskItem> GetByIdForResponseAsync(Guid taskId);

    Task UpdateAsync(TaskItem task);
}