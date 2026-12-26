export interface TaskStatusCount {
  status: string;
  count: number;
}

export interface TaskPriorityCount {
  priority: string;
  count: number;
}

export interface ProjectProgress {
  projectId: string;
  projectName: string;
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
}

export interface UpcomingTask {
  taskId: string;
  title: string;
  projectName: string;
  dueDateUtc: string;
  priority: string;
  status: string;
}

export interface DashboardSummary {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  inReviewTasks: number;
  overdueTasks: number;
  myTasks: number;
  taskStatusDistribution: TaskStatusCount[];
  taskPriorityDistribution: TaskPriorityCount[];
  projectProgress: ProjectProgress[];
  upcomingTasks: UpcomingTask[];
}