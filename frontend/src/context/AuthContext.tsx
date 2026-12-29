
import { useState, useMemo, useCallback, useEffect, useRef, type ReactNode } from "react";
import axios from "axios";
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
  const [initializationError, setInitializationError] = useState<string | null>(null);
  const authChannelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const handleAuthChanged = () => {
      setAuth(getStoredAuth());
    };

    window.addEventListener("buildflow:auth-changed", handleAuthChanged);

    return () => {
      window.removeEventListener("buildflow:auth-changed", handleAuthChanged);
    };
  }, []);

  useEffect(() => {
    const channel = new BroadcastChannel("buildflow-auth");

    authChannelRef.current = channel;

    channel.onmessage = (event: MessageEvent) => {
      if (event.data?.type === "logout") {
        clearAuth();
      }
    };

    return () => {
      channel.close();
      authChannelRef.current = null;
    };
  }, []);

  const performSessionRestore = useCallback(async () => {
    try {
      if (!getStoredAuth()) {
        await refreshAccessToken();
      }
    } catch (error) {
      console.error("Session restoration failed:", error);

      if (
        axios.isAxiosError(error) &&
        [401, 403].includes(error.response?.status ?? 0)
      ) {
        clearAuth();
      } else {
        setInitializationError(
          "Unable to connect to BuildFlow. Please check your connection and try again."
        );
      }
    } finally {
      setIsInitializing(false);
    }
  }, []);

  const retrySessionRestore = useCallback(async () => {
    setIsInitializing(true);
    setInitializationError(null);

    await performSessionRestore();
  }, [performSessionRestore]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void performSessionRestore();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [performSessionRestore]);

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

      authChannelRef.current?.postMessage({
        type: "logout"
      });
    }
  }, []);

  const contextValue = useMemo(
    () => ({
      auth,
      isAuthenticated: !!auth,
      isInitializing,
      initializationError,
      login,
      logout,
      retrySessionRestore
    }),
    [auth, isInitializing, initializationError, login, logout, retrySessionRestore]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}
