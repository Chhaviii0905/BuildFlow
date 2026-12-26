
import api from "./api";
import { API_ROUTES } from "../config/apiRoutes";

import type { CreateTaskRequest, UpdateTaskRequest, UpdateTaskStatusRequest, TaskResponse, TaskStatus, TaskPriority } from "../types/task";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface TaskFilters {
    search?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedToUserId?: string;
}

export const getProjectTasks = async (projectId: string, filters?: TaskFilters): Promise<TaskResponse[]> => {
    const response = await api.get<ApiResponse<TaskResponse[]>>(
        API_ROUTES.TASKS.GET_BY_PROJECT(projectId),
        {
            params: filters
        }
    );
    return response.data.data;
};

export const createTask = async (request: CreateTaskRequest): Promise<TaskResponse> => {
  const response = await api.post<ApiResponse<TaskResponse>>(
    API_ROUTES.TASKS.CREATE,
    request
  );

  return response.data.data;
};

export const updateTask = async (taskId: string, request: UpdateTaskRequest): Promise<TaskResponse> => {
  const response = await api.put<ApiResponse<TaskResponse>>(
    API_ROUTES.TASKS.UPDATE(taskId),
    request
  );

  return response.data.data;
};

export const updateTaskStatus = async (taskId: string, request: UpdateTaskStatusRequest): Promise<TaskResponse> => {
  const response = await api.patch<ApiResponse<TaskResponse>>(
    API_ROUTES.TASKS.UPDATE_STATUS(taskId),
    request
  );

  return response.data.data;
};

export const deleteTask = async (taskId: string): Promise<void> => {
  await api.delete(API_ROUTES.TASKS.DELETE(taskId));
};