import type { LoginResponse } from "../types/auth";

const AUTH_STORAGE_KEY = "buildflow_auth";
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

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  notifyAuthChanged(auth);

  return auth;
};

export const getStoredAuth = (): StoredAuth | null => {
  const storedData = localStorage.getItem(AUTH_STORAGE_KEY);

  if (!storedData) {
    return null;
  }

  try {
    const auth: StoredAuth = JSON.parse(storedData);

    if (!auth.accessToken || !auth.expiresAtUtc) {
      clearAuth();
      return null;
    }

    // Keep expired access tokens until refresh is attempted.
    return auth;
  } catch {
    clearAuth();
    return null;
  }
};

export const clearAuth = (): void => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  notifyAuthChanged(null);
};
