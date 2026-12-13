using Core.Application.DTOs.Tasks;

namespace Core.Application.Interfaces;

public interface ITaskService
{
    Task<TaskResponse> CreateAsync(CreateTaskRequest request, Guid currentUserId);
    Task<IReadOnlyList<TaskResponse>> GetByProjectIdAsync(Guid projectId, Guid currentUserId);
    Task<TaskResponse> UpdateAsync(Guid taskId, UpdateTaskRequest request, Guid currentUserId);
    Task<TaskResponse> UpdateStatusAsync(Guid taskId, UpdateTaskStatusRequest request, Guid currentUserId);
}