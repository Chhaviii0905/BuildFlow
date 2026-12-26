using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Core.Infrastructure.Repositories;

public class CommentRepository : ICommentRepository
{
    private readonly BuildFlowDbContext _context;

    public CommentRepository(BuildFlowDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<Comment>> GetByTaskIdAsync(Guid taskId)
    {
        return await _context.Comments
            .AsNoTracking()
            .Where(c => c.TaskItemId == taskId)
            .Include(c => c.User)
            .OrderBy(c => c.CreatedAtUtc)
            .ToListAsync();
    }

    public async Task<Comment?> GetByIdAsync(Guid commentId)
    {
        return await _context.Comments
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.Id == commentId);
    }

    public async Task<Comment> CreateAsync(Comment comment)
    {
        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        return await _context.Comments
            .AsNoTracking()
            .Include(c => c.User)
            .FirstAsync(c => c.Id == comment.Id);
    }

    public async Task UpdateAsync(Comment comment)
    {
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Comment comment)
    {
        _context.Comments.Remove(comment);
        await _context.SaveChangesAsync();
    }
}