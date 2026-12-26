import api from "./api";
import { API_ROUTES } from "../config/apiRoutes";
import type { ApiResponse } from "../types/api";
import type { DashboardSummary } from "../types/dashboard";

export const getDashboardSummary = async (): Promise<ApiResponse<DashboardSummary>> => {
  const response = await api.get<ApiResponse<DashboardSummary>>(
    API_ROUTES.DASHBOARD.SUMMARY
  );

  return response.data;
};