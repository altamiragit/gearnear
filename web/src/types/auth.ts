export type Role = "renter" | "supplier" | "driver" | "admin";

export interface UserSession {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string; // ISO string
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: Role;
}

export interface LoginRequest {
  email: string;
  password: string;
}
