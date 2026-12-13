using Core.Application.DTOs.Tasks;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Domain.Enums;
using TaskStatus = Core.Domain.Enums.TaskStatus;

namespace Core.Application.Services;

public class TaskService : ITaskService
{
    private readonly ITaskRepository _taskRepository;
    private readonly IProjectRepository _projectRepository;

    public TaskService(ITaskRepository taskRepository, IProjectRepository projectRepository)
    {
        _taskRepository = taskRepository;
        _projectRepository = projectRepository;
    }

    public async Task<TaskResponse> CreateAsync(CreateTaskRequest request, Guid currentUserId)
    {
        // Validate IDs and priority.
        if (request.ProjectId == Guid.Empty || currentUserId == Guid.Empty)
        {
            throw new ArgumentException("Invalid project or user ID.");
        }

        if (!Enum.IsDefined(typeof(TaskPriority), request.Priority))
        {
            throw new ArgumentException("Invalid task priority.");
        }

        // Check whether the creator belongs to the project.
        var creatorMembership = await _projectRepository.GetProjectMemberAsync(request.ProjectId, currentUserId);

        if (creatorMembership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        // Viewers have read-only access.
        if (creatorMembership.Role == ProjectRole.Viewer)
        {
            throw new UnauthorizedAccessException(
                "You do not have permission to create tasks.");
        }

        // If an assignee is provided, verify project membership.
        if (request.AssignedToUserId.HasValue)
        {
            var assigneeMembership =
                await _projectRepository.GetProjectMemberAsync(
                    request.ProjectId,
                    request.AssignedToUserId.Value);

            if (assigneeMembership == null)
            {
                throw new ArgumentException(
                    "The assigned user is not a member of this project.");
            }
        }

        var task = new TaskItem
        {
            Id = Guid.NewGuid(),
            ProjectId = request.ProjectId,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            CreatedByUserId = currentUserId,
            AssignedToUserId = request.AssignedToUserId,
            Priority = request.Priority,
            Status = TaskStatus.Todo,
            DueDateUtc = request.DueDateUtc,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = null
        };

        var createdTask =
            await _taskRepository.CreateAsync(task);

        return new TaskResponse
        {
            Id = createdTask.Id,
            ProjectId = createdTask.ProjectId,
            Title = createdTask.Title,
            Description = createdTask.Description,
            CreatedByUserId = createdTask.CreatedByUserId,
            AssignedToUserId = createdTask.AssignedToUserId,
            AssignedToUserName =
                createdTask.AssignedToUser?.FullName,
            Status = createdTask.Status,
            Priority = createdTask.Priority,
            DueDateUtc = createdTask.DueDateUtc,
            CreatedAtUtc = createdTask.CreatedAtUtc,
            UpdatedAtUtc = createdTask.UpdatedAtUtc
        };
    }

    public async Task<IReadOnlyList<TaskResponse>> GetByProjectIdAsync(Guid projectId, Guid currentUserId)
    {
        if (projectId == Guid.Empty || currentUserId == Guid.Empty)
        {
            throw new ArgumentException("Invalid project or user ID.");
        }

        // Verify that the current user belongs to this project.
        var membership = await _projectRepository.GetProjectMemberAsync(
            projectId,
            currentUserId);

        if (membership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        // Viewers can read tasks, but cannot create or modify them.
        var tasks = await _taskRepository.GetByProjectIdAsync(projectId);

        return tasks.Select(task => new TaskResponse
        {
            Id = task.Id,
            ProjectId = task.ProjectId,
            Title = task.Title,
            Description = task.Description,
            CreatedByUserId = task.CreatedByUserId,
            AssignedToUserId = task.AssignedToUserId,
            AssignedToUserName = task.AssignedToUser?.FullName,
            Status = task.Status,
            Priority = task.Priority,
            DueDateUtc = task.DueDateUtc,
            CreatedAtUtc = task.CreatedAtUtc,
            UpdatedAtUtc = task.UpdatedAtUtc
        }).ToList();
    }

    public async Task<TaskResponse> UpdateAsync(
    Guid taskId,
    UpdateTaskRequest request,
    Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
        {
            throw new ArgumentException("Invalid task or user ID.");
        }

        if (!Enum.IsDefined(typeof(TaskPriority), request.Priority))
        {
            throw new ArgumentException("Invalid task priority.");
        }

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null)
        {
            throw new KeyNotFoundException("Task not found.");
        }

        // Check project membership.
        var membership = await _projectRepository.GetProjectMemberAsync(
            task.ProjectId,
            currentUserId);

        if (membership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        // Viewers cannot edit tasks.
        if (membership.Role == ProjectRole.Viewer)
        {
            throw new UnauthorizedAccessException(
                "You do not have permission to update tasks.");
        }

        // Validate the new assignee.
        if (request.AssignedToUserId.HasValue)
        {
            var assigneeMembership = await _projectRepository.GetProjectMemberAsync(task.ProjectId, request.AssignedToUserId.Value);

            if (assigneeMembership == null)
            {
                throw new ArgumentException(
                    "The assigned user is not a member of this project.");
            }
        }

        task.Title = request.Title.Trim();
        task.Description = request.Description.Trim();
        task.AssignedToUserId = request.AssignedToUserId;
        task.Priority = request.Priority;
        task.DueDateUtc = request.DueDateUtc;
        task.UpdatedAtUtc = DateTime.UtcNow;

        await _taskRepository.UpdateAsync(task);

        // Retrieve the updated task with assignee details.
        var updatedTask = await _taskRepository.GetByIdForResponseAsync(
            taskId);

        return new TaskResponse
        {
            Id = updatedTask.Id,
            ProjectId = updatedTask.ProjectId,
            Title = updatedTask.Title,
            Description = updatedTask.Description,
            CreatedByUserId = updatedTask.CreatedByUserId,
            AssignedToUserId = updatedTask.AssignedToUserId,
            AssignedToUserName = updatedTask.AssignedToUser?.FullName,
            Status = updatedTask.Status,
            Priority = updatedTask.Priority,
            DueDateUtc = updatedTask.DueDateUtc,
            CreatedAtUtc = updatedTask.CreatedAtUtc,
            UpdatedAtUtc = updatedTask.UpdatedAtUtc
        };
    }


    public async Task<TaskResponse> UpdateStatusAsync(
        Guid taskId,
        UpdateTaskStatusRequest request,
        Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
        {
            throw new ArgumentException("Invalid task or user ID.");
        }

        if (!Enum.IsDefined(typeof(TaskStatus), request.Status))
        {
            throw new ArgumentException("Invalid task status.");
        }

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null)
        {
            throw new KeyNotFoundException("Task not found.");
        }

        // Verify that the user belongs to the task's project.
        var membership = await _projectRepository.GetProjectMemberAsync(
            task.ProjectId,
            currentUserId);

        if (membership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        // Viewers have read-only access.
        if (membership.Role == ProjectRole.Viewer)
        {
            throw new UnauthorizedAccessException(
                "You do not have permission to update task status.");
        }

        task.Status = request.Status;
        task.UpdatedAtUtc = DateTime.UtcNow;

        await _taskRepository.UpdateAsync(task);

        var updatedTask =
            await _taskRepository.GetByIdForResponseAsync(taskId);

        return new TaskResponse
        {
            Id = updatedTask.Id,
            ProjectId = updatedTask.ProjectId,
            Title = updatedTask.Title,
            Description = updatedTask.Description,
            CreatedByUserId = updatedTask.CreatedByUserId,
            AssignedToUserId = updatedTask.AssignedToUserId,
            AssignedToUserName = updatedTask.AssignedToUser?.FullName,
            Status = updatedTask.Status,
            Priority = updatedTask.Priority,
            DueDateUtc = updatedTask.DueDateUtc,
            CreatedAtUtc = updatedTask.CreatedAtUtc,
            UpdatedAtUtc = updatedTask.UpdatedAtUtc
        };
    }
}