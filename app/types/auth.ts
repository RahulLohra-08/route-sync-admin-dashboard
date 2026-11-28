export type UserRole = "PASSENGER" | "DRIVER" | "ADMIN";
export type AuthProvider = "OTP" | "GOOGLE";

/** Authenticated admin, as held in Redux (no tokens). */
export interface User {
  userId: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  profileImage: string | null;
  authProvider: AuthProvider;
  role: UserRole;
  active: boolean;
}

export interface SendEmailOtpRequest {
  email: string;
}

export interface VerifyEmailOtpRequest {
  email: string;
  otp: string;
  purpose?: "LOGIN";
}

/** POST /auth/otp/email/verify */
export interface AuthResponse {
  userId: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  profileImage: string | null;
  authProvider: AuthProvider;
  role: UserRole;
  active: boolean;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  message: string;
}

/** POST /auth/refresh */
export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface SendOtpResponse {
  message: string;
  expiresIn: number;
}
