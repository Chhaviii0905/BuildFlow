export const API_ROUTES = {
  AUTH: {
    REGISTER: "/api/Auth/register",
    LOGIN: "/api/Auth/login"
  },
  PROJECTS: {
    GET_ALL: "/api/Projects",
    GET_BY_ID: (projectId: string) => `/api/Projects/${projectId}`,
    CREATE: "/api/Projects",
    GET_MEMBERS: (projectId: string) => `/api/Projects/${projectId}/members`,
    ADD_MEMBER: (projectId: string) => `/api/Projects/${projectId}/members`
  }
};