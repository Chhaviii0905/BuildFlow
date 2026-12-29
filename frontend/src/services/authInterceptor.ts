
import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { getStoredAuth, saveAuth, clearAuth } from "../utils/authStorage";
import type { LoginResponse } from "../types/auth";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

const coreApiBaseUrl = import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, "");

let refreshPromise: Promise<string> | null = null;

const performRefresh = async (): Promise<string> => {
  try {
    const response = await axios.post(`${coreApiBaseUrl}/api/Auth/refresh`, {}, { withCredentials: true });
    const loginResponse = response.data?.data as LoginResponse | undefined;

    if (!loginResponse?.accessToken) {
      throw new Error("Invalid refresh response.");
    }
    return saveAuth(loginResponse).accessToken;
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      (error.response?.status === 401 || error.response?.status === 403)
    ) {
      clearAuth();
    }

    throw error;
  }
};

export const refreshAccessToken = async (): Promise<string> => {
  // Serialize refresh requests across tabs sharing the same cookie.
  if (!navigator.locks) {
    return performRefresh();
  }

  return navigator.locks.request(
    "buildflow-auth-refresh",
    () => performRefresh()
  );
};

export const attachAuthInterceptors = (client: AxiosInstance) => {
  client.interceptors.request.use(
    (config) => {
      const auth = getStoredAuth();

      if (auth?.accessToken) {
        config.headers.Authorization = `Bearer ${auth.accessToken}`;
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as InternalAxiosRequestConfig | undefined;

      if (error.response?.status !== 401 || !originalRequest) {
        return Promise.reject(error);
      }

      const requestUrl = originalRequest.url?.toLowerCase() ?? "";

      const excludedEndpoints = [
        "/api/Auth/login",
        "/api/Auth/register",
        "/api/Auth/refresh",
        "/api/Auth/logout"
      ];

      if (excludedEndpoints.some((endpoint) => requestUrl.includes(endpoint))) {
        return Promise.reject(error);
      }

      if (originalRequest._retry) {
        clearAuth();
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
          });
        }

        const newAccessToken = await refreshPromise;

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return client(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }
  );
};
