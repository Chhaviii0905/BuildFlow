import api from "./api";
import { API_ROUTES } from "../config/apiRoutes";
import type { ApiResponse } from "../types/api";
import type { RegisterRequest, RegisterResponse, LoginRequest, LoginResponse, LogoutResponse } from "../types/auth";

export const registerUser = async (
  request: RegisterRequest
): Promise<ApiResponse<RegisterResponse>> => {
  const response = await api.post<ApiResponse<RegisterResponse>>(
    API_ROUTES.AUTH.REGISTER,
    request
  );

  return response.data;
};

export const loginUser = async (
  request: LoginRequest
): Promise<ApiResponse<LoginResponse>> => {
  const response = await api.post<ApiResponse<LoginResponse>>(
    API_ROUTES.AUTH.LOGIN,
    request
  );

  return response.data;
};

export const logoutUser = async (): Promise<ApiResponse<LogoutResponse>> => {
  const response = await api.post<ApiResponse<LogoutResponse>>(API_ROUTES.AUTH.LOGOUT);
  return response.data;
};