import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from "react";
import type { LoginRequest } from "../types/auth";
import { loginUser } from "../services/authService";
import { saveAuth, getStoredAuth, clearAuth, type StoredAuth } from "../utils/authStorage";

interface AuthContextType {
  auth: StoredAuth | null;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuth] = useState<StoredAuth | null>(() => {
    return getStoredAuth();
  });

  const login = useCallback(async (credentials: LoginRequest) => {
    const response = await loginUser(credentials);

    if (!response.success || !response.data) {
      throw new Error(response.message || "Login failed.");
    }

    const savedAuth = saveAuth(response.data);

    setAuth(savedAuth);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setAuth(null);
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

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}