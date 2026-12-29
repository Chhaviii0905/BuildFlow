import { createContext } from "react";
import type { LoginRequest } from "../types/auth";
import type { StoredAuth } from "../utils/authStorage";

export interface AuthContextType {
  auth: StoredAuth | null;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  isInitializing: boolean;
  initializationError: string | null;
  retrySessionRestore: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);