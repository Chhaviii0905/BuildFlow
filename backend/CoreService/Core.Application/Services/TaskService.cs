using System.Text.Json;
using BuildFlow.Contracts.Events;
using Core.Application.DTOs.Tasks;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Application.Interfaces;
using Core.Domain.Enums;
using TaskStatus = Core.Domain.Enums.TaskStatus;

namespace Core.Application.Services;

public class TaskService : ITaskService
{
    private readonly ITaskRepository _taskRepository;
    private readonly IProjectRepository _projectRepository;
    private readonly IOutboxSignal _outboxSignal;

    public TaskService(
        ITaskRepository taskRepository,
        IProjectRepository projectRepository,
        IOutboxSignal outboxSignal)
    {
        _taskRepository = taskRepository;
        _projectRepository = projectRepository;
        _outboxSignal = outboxSignal;
    }

    public async Task<TaskResponse> CreateAsync(
        CreateTaskRequest request,
        Guid currentUserId)
    {
        // Validate IDs and priority.
        if (request.ProjectId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid project or user ID.");

        if (!Enum.IsDefined(typeof(TaskPriority), request.Priority))
            throw new ArgumentException("Invalid task priority.");

        // Retrieve the project.
        var project = await _projectRepository.GetByIdAsync(request.ProjectId);

        if (project == null)
            throw new KeyNotFoundException("Project not found.");

        var isCurrentUserOwner = project.OwnerId == currentUserId;

        var creatorMembership = await _projectRepository.GetProjectMemberAsync(
            request.ProjectId,
            currentUserId);

        // Allow the owner or a project member to create tasks.
        if (!isCurrentUserOwner && creatorMembership == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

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
                throw new ArgumentException(
                    "The assigned user is not a member of this project.");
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

        OutboxMessage? outboxMessage = null;

        if (task.AssignedToUserId.HasValue)
        {
            var assignee = await _taskRepository.GetUserByIdAsync(
                task.AssignedToUserId.Value);

            if (assignee == null)
                throw new KeyNotFoundException("Assigned user not found.");

            var eventId = Guid.NewGuid();

            var taskAssignedEvent = new TaskAssignedEvent
            {
                EventId = eventId,
                TaskId = task.Id,
                ProjectId = task.ProjectId,
                TaskTitle = task.Title,
                AssignedToUserId = assignee.Id,
                AssignedToEmail = assignee.Email,
                AssignedToName = assignee.FullName,
                AssignedByUserId = currentUserId,
                AssignedAtUtc = DateTime.UtcNow
            };

            outboxMessage = CreateOutboxMessage(
                taskAssignedEvent,
                eventId,
                "task.assigned");
        }

        // Save task and outbox event together.
        var createdTask = await _taskRepository.CreateAsync(
            task,
            outboxMessage);



        return MapToResponse(createdTask);
    }

    public async Task<IReadOnlyList<TaskResponse>> GetByProjectIdAsync(
        Guid projectId,
        Guid currentUserId,
        TaskFilterRequest filters)
    {
        if (projectId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid project or user ID.");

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
            throw new ArgumentException("Invalid assignee ID.");

        var project = await _projectRepository.GetByIdAsync(projectId);

        if (project == null)
            throw new KeyNotFoundException("Project not found.");

        var isProjectOwner = project.OwnerId == currentUserId;

        var membership = await _projectRepository.GetProjectMemberAsync(
            projectId,
            currentUserId);

        if (!isProjectOwner && membership == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

        var tasks = await _taskRepository.GetByProjectIdAsync(
            projectId,
            filters);

        return tasks.Select(MapToResponse).ToList();
    }

    public async Task<TaskResponse> UpdateAsync(
        Guid taskId,
        UpdateTaskRequest request,
        Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid task or user ID.");

        if (!Enum.IsDefined(typeof(TaskPriority), request.Priority))
            throw new ArgumentException("Invalid task priority.");

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null)
            throw new KeyNotFoundException("Task not found.");

        var project = await _projectRepository.GetByIdAsync(task.ProjectId);

        if (project == null)
            throw new KeyNotFoundException("Project not found.");

        var isCurrentUserOwner = project.OwnerId == currentUserId;

        var membership = await _projectRepository.GetProjectMemberAsync(
            task.ProjectId,
            currentUserId);

        if (!isCurrentUserOwner && membership == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

        // Viewers cannot edit tasks.
        if (!isCurrentUserOwner && membership?.Role == ProjectRole.Viewer)
            throw new UnauthorizedAccessException(
                "You do not have permission to update tasks.");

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
                throw new ArgumentException(
                    "The assigned user is not a member of this project.");
        }

        var previousAssigneeId = task.AssignedToUserId;

        task.Title = request.Title.Trim();
        task.Description = request.Description.Trim();
        task.AssignedToUserId = request.AssignedToUserId;
        task.Priority = request.Priority;
        task.DueDateUtc = request.DueDateUtc;
        task.UpdatedAtUtc = DateTime.UtcNow;

        OutboxMessage? outboxMessage = null;

        // Generate an event only when a new assignee is assigned.
        if (task.AssignedToUserId.HasValue &&
            task.AssignedToUserId != previousAssigneeId)
        {
            var assignee = await _taskRepository.GetUserByIdAsync(
                task.AssignedToUserId.Value);

            if (assignee == null)
                throw new KeyNotFoundException("Assigned user not found.");

            var eventId = Guid.NewGuid();

            var taskAssignedEvent = new TaskAssignedEvent
            {
                EventId = eventId,
                TaskId = task.Id,
                ProjectId = task.ProjectId,
                TaskTitle = task.Title,
                AssignedToUserId = assignee.Id,
                AssignedToEmail = assignee.Email,
                AssignedToName = assignee.FullName,
                AssignedByUserId = currentUserId,
                AssignedAtUtc = DateTime.UtcNow
            };

            outboxMessage = CreateOutboxMessage(
                taskAssignedEvent,
                eventId,
                "task.assigned");
        }

        // Save task update and outbox event together.
        await _taskRepository.UpdateAsync(task, outboxMessage);

        _outboxSignal.Notify();

        var updatedTask =
            await _taskRepository.GetByIdForResponseAsync(taskId);

        return MapToResponse(updatedTask);
    }

    public async Task<TaskResponse> UpdateStatusAsync(
        Guid taskId,
        UpdateTaskStatusRequest request,
        Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid task or user ID.");

        if (!Enum.IsDefined(typeof(TaskStatus), request.Status))
            throw new ArgumentException("Invalid task status.");

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null)
            throw new KeyNotFoundException("Task not found.");

        var project = await _projectRepository.GetByIdAsync(task.ProjectId);

        if (project == null)
            throw new KeyNotFoundException("Project not found.");

        // Verify that the user belongs to the task's project.
        var membership = await _projectRepository.GetProjectMemberAsync(
            task.ProjectId,
            currentUserId);

        var isProjectOwner = project.OwnerId == currentUserId;

        if (!isProjectOwner && membership == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

        // Viewers have read-only access.
        if (!isProjectOwner && membership?.Role == ProjectRole.Viewer)
            throw new UnauthorizedAccessException(
                "You do not have permission to update task status.");

        var previousStatus = task.Status;

        task.Status = request.Status;
        task.UpdatedAtUtc = DateTime.UtcNow;

        OutboxMessage? outboxMessage = null;

        if (previousStatus != task.Status)
        {
            var eventId = Guid.NewGuid();

            var statusChangedEvent = new TaskStatusChangedEvent
            {
                EventId = eventId,
                TaskId = task.Id,
                ProjectId = task.ProjectId,
                TaskTitle = task.Title,
                PreviousStatus = previousStatus.ToString(),
                NewStatus = task.Status.ToString(),
                AssignedToUserId = task.AssignedToUserId,
                ChangedByUserId = currentUserId,
                ChangedAtUtc = DateTime.UtcNow
            };

            outboxMessage = CreateOutboxMessage(
                statusChangedEvent,
                eventId,
                "task.status_changed");
        }

        // Save task update and outbox event together.
        await _taskRepository.UpdateAsync(task, outboxMessage);
        _outboxSignal.Notify();

        var updatedTask =
            await _taskRepository.GetByIdForResponseAsync(taskId);

        return MapToResponse(updatedTask);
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

    private static OutboxMessage CreateOutboxMessage<T>(
        T eventMessage,
        Guid eventId,
        string routingKey)
    {
        var now = DateTime.UtcNow;

        return new OutboxMessage
        {
            Id = eventId,
            EventType = routingKey,
            Content = JsonSerializer.Serialize(eventMessage),
            OccurredAtUtc = now,
            NextAttemptAtUtc = now
        };
    }

    private static TaskResponse MapToResponse(TaskItem task)
    {
        return new TaskResponse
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
        };
    }
}
