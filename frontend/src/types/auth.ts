
export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  id: string;
  fullName: string;
  email: string;
  createdAtUtc: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  id: string;
  fullName: string;
  email: string;
  accessToken: string;
  expiresAtUtc: string;
}

export interface LogoutResponse {
  status: number;
  message: string;
  success: boolean;
  data: []
}
