
import axios from "axios";
import { attachAuthInterceptors } from "./authInterceptor";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

attachAuthInterceptors(api);

export default api;
