using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Core.Infrastructure.Repositories;

public class TaskRepository : ITaskRepository
{
    private readonly BuildFlowDbContext _context;

    public TaskRepository(BuildFlowDbContext context)
    {
        _context = context;
    }

    public async Task<TaskItem> CreateAsync(TaskItem task)
    {
        _context.TaskItems.Add(task);

        await _context.SaveChangesAsync();

        // Load assignee details for the response.
        return await _context.TaskItems
            .AsNoTracking()
            .Include(t => t.AssignedToUser)
            .FirstAsync(t => t.Id == task.Id);
    }

    public async Task<IReadOnlyList<TaskItem>> GetByProjectIdAsync(
    Guid projectId)
    {
        return await _context.TaskItems
            .AsNoTracking()
            .Where(t => t.ProjectId == projectId)
            .Include(t => t.AssignedToUser)
            .OrderByDescending(t => t.CreatedAtUtc)
            .ToListAsync();
    }

    public async Task<TaskItem?> GetByIdAsync(Guid taskId)
    {
        return await _context.TaskItems.FirstOrDefaultAsync(t => t.Id == taskId);
    }

    public async Task UpdateAsync(TaskItem task)
    {
        await _context.SaveChangesAsync();
    }

    public async Task<TaskItem> GetByIdForResponseAsync(Guid taskId)
    {
        return await _context.TaskItems.AsNoTracking().Include(t => t.AssignedToUser).FirstAsync(t => t.Id == taskId);
    }
}