using Core.Application.Interfaces;
using Core.Domain.Entities;
using Core.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Core.Infrastructure.Repositories;

public class ProjectRepository : IProjectRepository
{
    private readonly BuildFlowDbContext _context;

    public ProjectRepository(BuildFlowDbContext context)
    {
        _context = context;
    }

    public async Task<Project> CreateAsync(
        Project project,
        ProjectMember ownerMembership)
    {
        await _context.Projects.AddAsync(project);

        await _context.ProjectMembers.AddAsync(ownerMembership);

        await _context.SaveChangesAsync();

        return project;
    }

    public async Task<IReadOnlyList<Project>> GetByUserIdAsync(
    Guid userId)
    {
        return await _context.Projects
            .AsNoTracking()
            .Where(p => p.Members.Any(m => m.UserId == userId))
            .OrderByDescending(p => p.CreatedAtUtc)
            .ToListAsync();
    }

    public async Task<Project?> GetByIdForUserAsync(
        Guid projectId,
        Guid userId)
    {
        return await _context.Projects
            .AsNoTracking()
            .FirstOrDefaultAsync(p =>
                p.Id == projectId &&
                p.Members.Any(m => m.UserId == userId));
    }
}