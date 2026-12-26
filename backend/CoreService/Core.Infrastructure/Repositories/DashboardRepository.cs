using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Core.Infrastructure.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly BuildFlowDbContext _context;

    public DashboardRepository(BuildFlowDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<Project>> GetAccessibleProjectsAsync(
        Guid userId)
    {
        return await _context.Projects
            .AsNoTracking()
            .Where(p =>
                p.OwnerId == userId ||
                p.Members.Any(m => m.UserId == userId))
            .OrderByDescending(p => p.CreatedAtUtc)
            .ToListAsync();
    }

    public async Task<IReadOnlyList<TaskItem>> GetTasksByProjectIdsAsync(
        IReadOnlyCollection<Guid> projectIds)
    {
        if (projectIds.Count == 0)
        {
            return [];
        }

        return await _context.TaskItems
            .AsNoTracking()
            .Where(t =>
                projectIds.Contains(t.ProjectId) &&
                !t.IsDeleted)
            .Include(t => t.Project)
            .ToListAsync();
    }
}