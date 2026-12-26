namespace Core.Application.DTOs.Dashboard;

public class DashboardSummaryResponse
{
    public int TotalProjects { get; set; }
    public int TotalTasks { get; set; }
    public int CompletedTasks { get; set; }
    public int InProgressTasks { get; set; }
    public int TodoTasks { get; set; }
    public int InReviewTasks { get; set; }
    public int OverdueTasks { get; set; }
    public int MyTasks { get; set; }

    public List<TaskStatusCountDto> TaskStatusDistribution { get; set; } = [];
    public List<TaskPriorityCountDto> TaskPriorityDistribution { get; set; } = [];
    public List<ProjectProgressDto> ProjectProgress { get; set; } = [];
    public List<UpcomingTaskDto> UpcomingTasks { get; set; } = [];
}