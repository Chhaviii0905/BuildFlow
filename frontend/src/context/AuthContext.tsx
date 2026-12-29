import { useState, useMemo, useCallback, useEffect, type ReactNode } from "react";
import type { LoginRequest } from "../types/auth";
import { loginUser, logoutUser } from "../services/authService";
import { saveAuth, getStoredAuth, clearAuth, type StoredAuth } from "../utils/authStorage";
import { refreshAccessToken } from "../services/authInterceptor";
import { AuthContext } from "./AuthContextState";
import { showError } from "../utils/swal";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => getStoredAuth());
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const handleAuthChanged = () => {
      setAuth(getStoredAuth());
    };

    window.addEventListener("buildflow:auth-changed", handleAuthChanged);

    return () => {
      window.removeEventListener("buildflow:auth-changed", handleAuthChanged);
    };
  }, []);

  // Restore the session after a browser reload.
  useEffect(() => {
    const restoreSession = async () => {
      try {
        await refreshAccessToken();
      } catch (error) {
        console.error("Session restoration failed:", error);
        clearAuth();
      } finally {
        setIsInitializing(false);
      }
    };

    if (!auth) {
      void restoreSession();
    } else {
      setIsInitializing(false);
    }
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
      await logoutUser();
    } catch {
      showError(
        "Server logout failed",
        "You're signed out here, but the server session may still be active."
      );
    } finally {
      clearAuth();
    }
  }, []);

  const contextValue = useMemo(
    () => ({ auth, isAuthenticated: !!auth, isInitializing, login, logout }),
    [auth, isInitializing, login, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}
