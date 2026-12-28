export const API_ROUTES = {
  AUTH: {
    REGISTER: "/api/Auth/register",
    LOGIN: "/api/Auth/login",
    LOGOUT: "/api/Auth/logout",
  },
  PROJECTS: {
    GET_ALL: "/api/Projects",
    GET_BY_ID: (projectId: string) => `/api/Projects/${projectId}`,
    CREATE: "/api/Projects",
    GET_MEMBERS: (projectId: string) => `/api/Projects/${projectId}/members`,
    ADD_MEMBER: (projectId: string) => `/api/Projects/${projectId}/members`
  },

  TASKS: {
    CREATE: "/api/Tasks",
    GET_BY_PROJECT: (projectId: string) => `/api/Tasks/project/${projectId}`,
    UPDATE: (taskId: string) => `/api/Tasks/${taskId}`,
    UPDATE_STATUS: (taskId: string) => `/api/Tasks/${taskId}/status`,
    DELETE: (taskId: string) => `/api/Tasks/${taskId}`
  },

  DASHBOARD: {
    SUMMARY: "/api/Dashboard/summary"
  },

  NOTIFICATIONS: {
    GET_ALL: "/api/notifications",
    GET_UNREAD_COUNT: "/api/notifications/unread-count",
    MARK_AS_READ: (id: string) => `/api/notifications/${id}/read`
  },

  COMMENTS: {
    GET_BY_TASK: (taskId: string) => `/api/comments/task/${taskId}`,
    CREATE: (taskId: string) => `/api/comments/task/${taskId}`,
    UPDATE: (commentId: string) => `/api/comments/${commentId}`,
    DELETE: (commentId: string) => `/api/comments/${commentId}`
  },
};
