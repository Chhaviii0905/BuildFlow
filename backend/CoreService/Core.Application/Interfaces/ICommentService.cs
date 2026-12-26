using Core.Application.DTOs.Comments;

namespace Core.Application.Interfaces;

public interface ICommentService
{
    Task<IReadOnlyList<CommentResponse>> GetByTaskIdAsync(Guid taskId, Guid currentUserId);

    Task<CommentResponse> CreateAsync(Guid taskId, CreateCommentRequest request, Guid currentUserId);

    Task<CommentResponse> UpdateAsync(Guid commentId, UpdateCommentRequest request, Guid currentUserId);

    Task DeleteAsync(Guid commentId, Guid currentUserId);
}