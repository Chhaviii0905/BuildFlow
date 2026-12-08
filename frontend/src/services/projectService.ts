import api from "./api";
import { API_ROUTES } from "../config/apiRoutes";

import type { ApiResponse } from "../types/api";
import type {
  Project,
  CreateProjectRequest
} from "../types/project";

export const getMyProjects = async (): Promise<ApiResponse<Project[]>> => {
  const response = await api.get<ApiResponse<Project[]>>(
    API_ROUTES.PROJECTS.GET_ALL
  );

  return response.data;
};

export const getProjectById = async (projectId: string): Promise<ApiResponse<Project>> => {
  const response = await api.get<ApiResponse<Project>>(
    API_ROUTES.PROJECTS.GET_BY_ID(projectId)
  );

  return response.data;
};

export const createProject = async (request: CreateProjectRequest): Promise<ApiResponse<Project>> => {
  const response = await api.post<ApiResponse<Project>>(
    API_ROUTES.PROJECTS.CREATE,
    request
  );

  return response.data;
};