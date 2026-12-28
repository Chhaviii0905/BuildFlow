
using Core.Application.DTOs.Tasks;
using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface ITaskRepository
{
    Task<TaskItem> CreateAsync(
        TaskItem task,
        OutboxMessage? outboxMessage = null);

    Task<IReadOnlyList<TaskItem>> GetByProjectIdAsync(
        Guid projectId,
        TaskFilterRequest filters);
    Task<TaskItem?> GetByIdAsync(Guid taskId);

    Task<TaskItem> GetByIdForResponseAsync(Guid taskId);

    Task<User?> GetUserByIdAsync(Guid userId);

    Task UpdateAsync(
        TaskItem task,
        OutboxMessage? outboxMessage = null);
}
