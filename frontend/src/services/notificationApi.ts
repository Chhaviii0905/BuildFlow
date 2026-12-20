
import axios from "axios";
import { getStoredAuth } from "../utils/authStorage";

const notificationApi = axios.create({
  baseURL: import.meta.env.VITE_NOTIFICATION_API_BASE_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

notificationApi.interceptors.request.use(
  (config) => {
    const auth = getStoredAuth();

    if (auth?.accessToken) {
      config.headers.Authorization = `Bearer ${auth.accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default notificationApi;
