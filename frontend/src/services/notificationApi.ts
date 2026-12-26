
import axios from "axios";
import { attachAuthInterceptors } from "./authInterceptor";

const notificationApi = axios.create({
  baseURL: import.meta.env.VITE_NOTIFICATION_API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

attachAuthInterceptors(notificationApi);

export default notificationApi;
