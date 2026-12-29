
import type { LoginResponse } from "../types/auth";

const AUTH_CHANGED_EVENT = "buildflow:auth-changed";

export interface StoredAuth {
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  accessToken: string;
  expiresAtUtc: string;
}

// Module-level memory storage. Nothing is persisted in localStorage.
let currentAuth: StoredAuth | null = null;

const notifyAuthChanged = (auth: StoredAuth | null) => {
  window.dispatchEvent(
    new CustomEvent(AUTH_CHANGED_EVENT, { detail: auth })
  );
};

export const saveAuth = (data: LoginResponse): StoredAuth => {
  const auth: StoredAuth = {
    user: {
      id: data.id,
      fullName: data.fullName,
      email: data.email
    },
    accessToken: data.accessToken,
    expiresAtUtc: data.expiresAtUtc
  };

  currentAuth = auth;
  notifyAuthChanged(auth);

  return auth;
};

export const getStoredAuth = (): StoredAuth | null => {
  return currentAuth;
};

export const clearAuth = (): void => {
  currentAuth = null;
  notifyAuthChanged(null);
};
