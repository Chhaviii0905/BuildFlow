using Core.Application.DTOs.Comments;
using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Domain.Enums;

namespace Core.Application.Services;

public class CommentService : ICommentService
{
    private readonly ICommentRepository _commentRepository;
    private readonly ITaskRepository _taskRepository;
    private readonly IProjectRepository _projectRepository;

    public CommentService(
        ICommentRepository commentRepository,
        ITaskRepository taskRepository,
        IProjectRepository projectRepository)
    {
        _commentRepository = commentRepository;
        _taskRepository = taskRepository;
        _projectRepository = projectRepository;
    }

    public async Task<IReadOnlyList<CommentResponse>> GetByTaskIdAsync(
        Guid taskId, Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid task or user ID.");

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null)
            throw new KeyNotFoundException("Task not found.");

        await EnsureProjectAccessAsync(task.ProjectId, currentUserId);

        var comments = await _commentRepository.GetByTaskIdAsync(taskId);

        return comments.Select(MapToResponse).ToList();
    }

    public async Task<CommentResponse> CreateAsync(
        Guid taskId, CreateCommentRequest request, Guid currentUserId)
    {
        if (taskId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid task or user ID.");

        if (request == null || string.IsNullOrWhiteSpace(request.Content))
            throw new ArgumentException("Comment cannot be empty.");

        if (request.Content.Trim().Length > 2000)
            throw new ArgumentException("Comment cannot exceed 2000 characters.");

        var task = await _taskRepository.GetByIdAsync(taskId);

        if (task == null)
            throw new KeyNotFoundException("Task not found.");

        var (project, membership) =
            await EnsureProjectAccessAsync(task.ProjectId, currentUserId);

        var isOwner = project.OwnerId == currentUserId;

        if (!isOwner && membership?.Role == ProjectRole.Viewer)
            throw new UnauthorizedAccessException(
                "You do not have permission to add comments.");

        var comment = new Comment
        {
            Id = Guid.NewGuid(),
            TaskItemId = taskId,
            UserId = currentUserId,
            Content = request.Content.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        var createdComment = await _commentRepository.CreateAsync(comment);

        return MapToResponse(createdComment);
    }

    public async Task<CommentResponse> UpdateAsync(
        Guid commentId, UpdateCommentRequest request, Guid currentUserId)
    {
        if (commentId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid comment or user ID.");

        if (request == null || string.IsNullOrWhiteSpace(request.Content))
            throw new ArgumentException("Comment cannot be empty.");

        if (request.Content.Trim().Length > 2000)
            throw new ArgumentException("Comment cannot exceed 2000 characters.");

        var comment = await _commentRepository.GetByIdAsync(commentId);

        if (comment == null)
            throw new KeyNotFoundException("Comment not found.");

        var task = await _taskRepository.GetByIdAsync(comment.TaskItemId);

        if (task == null)
            throw new KeyNotFoundException("Task not found.");

        var (project, membership) =
            await EnsureProjectAccessAsync(task.ProjectId, currentUserId);

        var isOwner = project.OwnerId == currentUserId;
        var isAdmin = membership?.Role == ProjectRole.Admin;
        var isAuthor = comment.UserId == currentUserId;

        if (!isAuthor && !isOwner && !isAdmin)
            throw new UnauthorizedAccessException(
                "You cannot edit this comment.");

        if (isAuthor && !isOwner && !isAdmin &&
            membership?.Role == ProjectRole.Viewer)
            throw new UnauthorizedAccessException(
                "Viewers cannot edit comments.");

        comment.Content = request.Content.Trim();

        await _commentRepository.UpdateAsync(comment);

        return MapToResponse(comment);
    }

    public async Task DeleteAsync(Guid commentId, Guid currentUserId)
    {
        if (commentId == Guid.Empty || currentUserId == Guid.Empty)
            throw new ArgumentException("Invalid comment or user ID.");

        var comment = await _commentRepository.GetByIdAsync(commentId);

        if (comment == null)
            throw new KeyNotFoundException("Comment not found.");

        var task = await _taskRepository.GetByIdAsync(comment.TaskItemId);

        if (task == null)
            throw new KeyNotFoundException("Task not found.");

        var (project, membership) =
            await EnsureProjectAccessAsync(task.ProjectId, currentUserId);

        var isOwner = project.OwnerId == currentUserId;
        var isAdmin = membership?.Role == ProjectRole.Admin;
        var isAuthor = comment.UserId == currentUserId;

        if (!isAuthor && !isOwner && !isAdmin)
            throw new UnauthorizedAccessException(
                "You cannot delete this comment.");

        if (isAuthor && !isOwner && !isAdmin &&
            membership?.Role == ProjectRole.Viewer)
            throw new UnauthorizedAccessException(
                "Viewers cannot delete comments.");

        await _commentRepository.DeleteAsync(comment);
    }

    private async Task<(Project Project, ProjectMember? Membership)>
        EnsureProjectAccessAsync(Guid projectId, Guid currentUserId)
    {
        var project = await _projectRepository.GetByIdAsync(projectId);

        if (project == null)
            throw new KeyNotFoundException("Project not found.");

        var membership = await _projectRepository.GetProjectMemberAsync(
            projectId, currentUserId);

        if (project.OwnerId != currentUserId && membership == null)
            throw new UnauthorizedAccessException(
                "You are not a member of this project.");

        return (project, membership);
    }

    private static CommentResponse MapToResponse(Comment comment)
    {
        return new CommentResponse
        {
            Id = comment.Id,
            TaskItemId = comment.TaskItemId,
            UserId = comment.UserId,
            AuthorName = comment.User?.FullName ?? "Unknown User",
            Content = comment.Content,
            CreatedAtUtc = comment.CreatedAtUtc
        };
    }
}