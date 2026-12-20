
export const TaskStatus = {
  Todo: 1,
  InProgress: 2,
  InReview: 3,
  Completed: 4
} as const;

export type TaskStatus =
  (typeof TaskStatus)[keyof typeof TaskStatus];

export const TaskPriority = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4
} as const;

export type TaskPriority =
  (typeof TaskPriority)[keyof typeof TaskPriority];

export interface CreateTaskRequest {
  projectId: string;
  title: string;
  description: string;
  assignedToUserId: string | null;
  priority: TaskPriority;
  dueDateUtc: string | null;
}

export interface UpdateTaskRequest {
  title: string;
  description: string;
  assignedToUserId: string | null;
  priority: TaskPriority;
  dueDateUtc: string | null;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export interface TaskResponse {
  id: string;
  projectId: string;
  title: string;
  description: string;
  createdByUserId: string;
  assignedToUserId: string | null;
  assignedToUserName: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDateUtc: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}
