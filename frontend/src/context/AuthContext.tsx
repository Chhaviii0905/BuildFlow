import { useState, useMemo, useCallback, useEffect, type ReactNode } from "react";
import type { LoginRequest } from "../types/auth";
import { loginUser, logoutUser } from "../services/authService";
import { saveAuth, getStoredAuth, clearAuth, type StoredAuth } from "../utils/authStorage";
import { AuthContext } from "./AuthContextState";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => getStoredAuth());

  useEffect(() => {
    const handleAuthChanged = (event: Event) => {
      const customEvent = event as CustomEvent<StoredAuth | null>;
      setAuth(customEvent.detail);
    };

    window.addEventListener("buildflow:auth-changed", handleAuthChanged);

    return () => {
      window.removeEventListener("buildflow:auth-changed", handleAuthChanged);
    };
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    const response = await loginUser(credentials);

    if (!response.success || !response.data) {
      throw new Error(response.message || "Login failed.");
    }

    saveAuth(response.data);
  }, []);

  const logout = useCallback(async () => {
    try {
      const response = await logoutUser();
      if (!response.success || !response.data) {
        throw new Error(response.message || "Login failed.");
      }
    } finally {
      clearAuth();
    }
  }, []);

  const contextValue = useMemo(
    () => ({
      auth,
      isAuthenticated: !!auth,
      login,
      logout
    }),
    [auth, login, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}