using BuildFlow.Contracts.Events;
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
    private readonly IEventPublisher _eventPublisher;

    public TaskService(ITaskRepository taskRepository, IProjectRepository projectRepository, IEventPublisher eventPublisher)
    {
        _taskRepository = taskRepository;
        _projectRepository = projectRepository;
        _eventPublisher = eventPublisher;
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

        // Retrieve the project.
        var project = await _projectRepository.GetByIdAsync(request.ProjectId);

        if (project == null)
        {
            throw new KeyNotFoundException("Project not found.");
        }

        // Check whether the current user is the project owner.
        var isCurrentUserOwner = project.OwnerId == currentUserId;

        // Check whether the current user is a project member.
        var creatorMembership = await _projectRepository.GetProjectMemberAsync(
            request.ProjectId,
            currentUserId);

        // Allow the owner or a project member to create tasks.
        if (!isCurrentUserOwner && creatorMembership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        // Viewers have read-only access.
        if (!isCurrentUserOwner &&
            creatorMembership?.Role == ProjectRole.Viewer)
        {
            throw new UnauthorizedAccessException(
                "You do not have permission to create tasks.");
        }

        // Validate the assignee.
        if (request.AssignedToUserId.HasValue)
        {
            var isAssigneeOwner =
                project.OwnerId == request.AssignedToUserId.Value;

            var assigneeMembership =
                await _projectRepository.GetProjectMemberAsync(
                    request.ProjectId,
                    request.AssignedToUserId.Value);

            if (!isAssigneeOwner && assigneeMembership == null)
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

        var createdTask = await _taskRepository.CreateAsync(task);


        if (createdTask.AssignedToUserId.HasValue &&
            createdTask.AssignedToUser != null)
        {
            var taskAssignedEvent = new TaskAssignedEvent
            {
                TaskId = createdTask.Id,
                ProjectId = createdTask.ProjectId,
                TaskTitle = createdTask.Title,
                AssignedToUserId = createdTask.AssignedToUserId.Value,
                AssignedToEmail = createdTask.AssignedToUser.Email,
                AssignedToName = createdTask.AssignedToUser.FullName,
                AssignedByUserId = currentUserId,
                AssignedAtUtc = DateTime.UtcNow
            };

            await _eventPublisher.PublishAsync(taskAssignedEvent, "task.assigned");
        }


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

    public async Task<IReadOnlyList<TaskResponse>> GetByProjectIdAsync(Guid projectId, Guid currentUserId, TaskFilterRequest filters)
    {
        if (projectId == Guid.Empty || currentUserId == Guid.Empty)
        {
            throw new ArgumentException("Invalid project or user ID.");
        }

        filters ??= new TaskFilterRequest();

        // Validate filter values.
        if (filters.Status.HasValue &&
            !Enum.IsDefined(typeof(TaskStatus), filters.Status.Value))
        {
            throw new ArgumentException("Invalid task status filter.");
        }

        if (filters.Priority.HasValue &&
            !Enum.IsDefined(typeof(TaskPriority), filters.Priority.Value))
        {
            throw new ArgumentException("Invalid task priority filter.");
        }

        if (filters.AssignedToUserId == Guid.Empty)
        {
            throw new ArgumentException("Invalid assignee ID.");
        }

        // Verify that the project exists.
        var project = await _projectRepository.GetByIdAsync(projectId);

        if (project == null)
        {
            throw new KeyNotFoundException("Project not found.");
        }

        // Allow the project owner or an existing member to view tasks.
        var isProjectOwner = project.OwnerId == currentUserId;

        var membership = await _projectRepository.GetProjectMemberAsync(
            projectId,
            currentUserId);

        if (!isProjectOwner && membership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        var tasks = await _taskRepository.GetByProjectIdAsync(
            projectId,
            filters);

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

    public async Task<TaskResponse> UpdateAsync(Guid taskId, UpdateTaskRequest request, Guid currentUserId)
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

        // Retrieve the project.
        var project = await _projectRepository.GetByIdAsync(task.ProjectId);

        if (project == null)
        {
            throw new KeyNotFoundException("Project not found.");
        }

        var isCurrentUserOwner = project.OwnerId == currentUserId;

        var membership = await _projectRepository.GetProjectMemberAsync(
            task.ProjectId,
            currentUserId);

        // Allow the project owner or a project member to update tasks.
        if (!isCurrentUserOwner && membership == null)
        {
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");
        }

        // Viewers cannot edit tasks.
        if (!isCurrentUserOwner && membership?.Role == ProjectRole.Viewer)
        {
            throw new UnauthorizedAccessException(
                "You do not have permission to update tasks.");
        }

        // Validate the new assignee.
        if (request.AssignedToUserId.HasValue)
        {
            var isAssigneeOwner =
                project.OwnerId == request.AssignedToUserId.Value;

            var assigneeMembership =
                await _projectRepository.GetProjectMemberAsync(
                    task.ProjectId,
                    request.AssignedToUserId.Value);

            if (!isAssigneeOwner && assigneeMembership == null)
            {
                throw new ArgumentException(
                    "The assigned user is not a member of this project.");
            }
        }

        var previousAssigneeId = task.AssignedToUserId;
        task.Title = request.Title.Trim();
        task.Description = request.Description.Trim();
        task.AssignedToUserId = request.AssignedToUserId;
        task.Priority = request.Priority;
        task.DueDateUtc = request.DueDateUtc;
        task.UpdatedAtUtc = DateTime.UtcNow;

        await _taskRepository.UpdateAsync(task);

        // Retrieve the updated task with assignee details.
        var updatedTask = await _taskRepository.GetByIdForResponseAsync(taskId);


        if (updatedTask.AssignedToUserId.HasValue &&
            updatedTask.AssignedToUserId != previousAssigneeId &&
            updatedTask.AssignedToUser != null)
        {
            var taskAssignedEvent = new TaskAssignedEvent
            {
                TaskId = updatedTask.Id,
                ProjectId = updatedTask.ProjectId,
                TaskTitle = updatedTask.Title,
                AssignedToUserId = updatedTask.AssignedToUserId.Value,
                AssignedToEmail = updatedTask.AssignedToUser.Email,
                AssignedToName = updatedTask.AssignedToUser.FullName,
                AssignedByUserId = currentUserId,
                AssignedAtUtc = DateTime.UtcNow
            };

            await _eventPublisher.PublishAsync(taskAssignedEvent, "task.assigned");
        }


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


    public async Task<TaskResponse> UpdateStatusAsync(Guid taskId, UpdateTaskStatusRequest request, Guid currentUserId)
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
        var previousStatus = task.Status;
        task.Status = request.Status;
        task.UpdatedAtUtc = DateTime.UtcNow;

        await _taskRepository.UpdateAsync(task);

        var updatedTask =
            await _taskRepository.GetByIdForResponseAsync(taskId);

        if (previousStatus != task.Status)
        {
            var statusChangedEvent = new TaskStatusChangedEvent
            {
                TaskId = task.Id,
                ProjectId = task.ProjectId,
                TaskTitle = task.Title,
                PreviousStatus = previousStatus.ToString(),
                NewStatus = task.Status.ToString(),
                AssignedToUserId = task.AssignedToUserId,
                ChangedByUserId = currentUserId,
                ChangedAtUtc = DateTime.UtcNow
            };

            await _eventPublisher.PublishAsync(
                statusChangedEvent,
                "task.status_changed");
        }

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

    public async Task DeleteAsync(Guid taskId, Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid task or user ID.");

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null || task.IsDeleted)
            throw new KeyNotFoundException("Task not found.");

        var project = await _projectRepository.GetByIdAsync(task.ProjectId);

        if (project == null)
            throw new KeyNotFoundException("Project not found.");

        // Only the actual project owner can delete tasks.
        if (project.OwnerId != currentUserId)
            throw new UnauthorizedAccessException(
                "Only the project owner can delete tasks.");

        task.IsDeleted = true;
        task.DeletedAtUtc = DateTime.UtcNow;

        await _taskRepository.UpdateAsync(task);
    }
}