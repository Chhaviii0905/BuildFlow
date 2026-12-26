using Core.Domain.Entities;

namespace Core.Application.Interfaces;

public interface ICommentRepository
{
    Task<Comment> CreateAsync(Comment comment);

    Task<IReadOnlyList<Comment>> GetByTaskIdAsync(Guid taskId);

    Task<Comment?> GetByIdAsync(Guid commentId);

    Task UpdateAsync(Comment comment);

    Task DeleteAsync(Comment comment);
}