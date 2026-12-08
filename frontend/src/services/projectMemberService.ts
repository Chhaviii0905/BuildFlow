import api from "./api";
import { API_ROUTES } from "../config/apiRoutes";

import type { ApiResponse } from "../types/api";
import type { ProjectMember, AddProjectMemberRequest} from "../types/projectMember";

export const getProjectMembers = async (projectId: string): Promise<ApiResponse<ProjectMember[]>> => {
  const response = await api.get<ApiResponse<ProjectMember[]>>(
    API_ROUTES.PROJECTS.GET_MEMBERS(projectId)
  );

  return response.data;
};

export const addProjectMember = async (projectId: string, request: AddProjectMemberRequest): Promise<ApiResponse<ProjectMember>> => {
  const response = await api.post<ApiResponse<ProjectMember>>(
    API_ROUTES.PROJECTS.ADD_MEMBER(projectId),
    request
  );

  return response.data;
};