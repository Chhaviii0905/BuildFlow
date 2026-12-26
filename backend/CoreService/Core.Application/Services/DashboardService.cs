using Core.Application.DTOs.Dashboard;
using Core.Application.Interfaces;
using Core.Domain.Enums;
using TaskStatus = Core.Domain.Enums.TaskStatus;

namespace Core.Application.Services;

public class DashboardService : IDashboardService
{
    private readonly IDashboardRepository _dashboardRepository;

    public DashboardService(IDashboardRepository dashboardRepository)
    {
        _dashboardRepository = dashboardRepository;
    }

    public async Task<DashboardSummaryResponse> GetSummaryAsync(Guid userId)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("Invalid user ID.");
        }

        var projects = await _dashboardRepository
            .GetAccessibleProjectsAsync(userId);

        var projectIds = projects.Select(p => p.Id).ToList();

        var tasks = await _dashboardRepository
            .GetTasksByProjectIdsAsync(projectIds);

        var now = DateTime.UtcNow;

        var completedTasks = tasks.Count(t =>
            t.Status == TaskStatus.Completed);

        var response = new DashboardSummaryResponse
        {
            TotalProjects = projects.Count,
            TotalTasks = tasks.Count,

            CompletedTasks = completedTasks,

            InProgressTasks = tasks.Count(t =>
                t.Status == TaskStatus.InProgress),

            TodoTasks = tasks.Count(t =>
                t.Status == TaskStatus.Todo),

            InReviewTasks = tasks.Count(t =>
                t.Status == TaskStatus.InReview),

            OverdueTasks = tasks.Count(t =>
                t.DueDateUtc.HasValue &&
                t.DueDateUtc.Value < now &&
                t.Status != TaskStatus.Completed),

            MyTasks = tasks.Count(t =>
                t.AssignedToUserId == userId)
        };

        // Task status distribution
        response.TaskStatusDistribution = Enum
            .GetValues<TaskStatus>()
            .Select(status => new TaskStatusCountDto
            {
                Status = status.ToString(),
                Count = tasks.Count(t => t.Status == status)
            })
            .ToList();

        // Task priority distribution
        response.TaskPriorityDistribution = Enum
            .GetValues<TaskPriority>()
            .Select(priority => new TaskPriorityCountDto
            {
                Priority = priority.ToString(),
                Count = tasks.Count(t => t.Priority == priority)
            })
            .ToList();

        // Project-wise progress
        response.ProjectProgress = projects
            .Select(project =>
            {
                var projectTasks = tasks
                    .Where(t => t.ProjectId == project.Id)
                    .ToList();

                var total = projectTasks.Count;

                var completed = projectTasks.Count(t =>
                    t.Status == TaskStatus.Completed);

                return new ProjectProgressDto
                {
                    ProjectId = project.Id,
                    ProjectName = project.Name,
                    TotalTasks = total,
                    CompletedTasks = completed,
                    CompletionPercentage = total == 0
                        ? 0
                        : Math.Round((double)completed / total * 100, 2)
                };
            })
            .ToList();

        // Next five upcoming task deadlines
        response.UpcomingTasks = tasks
            .Where(t =>
                t.DueDateUtc.HasValue &&
                t.DueDateUtc.Value >= now &&
                t.Status != TaskStatus.Completed)
            .OrderBy(t => t.DueDateUtc)
            .Take(5)
            .Select(t => new UpcomingTaskDto
            {
                TaskId = t.Id,
                Title = t.Title,
                ProjectName = t.Project?.Name ?? "Unknown project",
                DueDateUtc = t.DueDateUtc!.Value,
                Priority = t.Priority.ToString(),
                Status = t.Status.ToString()
            })
            .ToList();

        return response;
    }
}