import { apiClient } from "./client";
import type {
  AuthResponse,
  SendEmailOtpRequest,
  SendOtpResponse,
  User,
  VerifyEmailOtpRequest,
} from "~/types/auth";
import type { UpdateUserRequest, UserResponse } from "~/types/user";

export const toUser = (u: UserResponse): User => ({
  userId: u.id,
  fullName: u.fullName,
  email: u.email,
  phoneNumber: u.phoneNumber,
  profileImage: u.profileImage,
  authProvider: u.authProvider,
  role: u.role,
  active: u.active,
});

export const authApi = {
  /** POST /auth/otp/email/send  (backend always uses purpose LOGIN) */
  async sendEmailOtp(request: SendEmailOtpRequest): Promise<SendOtpResponse> {
    const { data } = await apiClient.post<SendOtpResponse>("/auth/otp/email/send", {
      email: request.email,
    });
    return data;
  },

  /** POST /auth/otp/email/verify */
  async verifyEmailOtp(request: VerifyEmailOtpRequest): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>("/auth/otp/email/verify", {
      email: request.email,
      otp: request.otp,
      purpose: request.purpose ?? "LOGIN",
    });
    return data;
  },

  /** POST /auth/logout - revokes the refresh token server-side. */
  async logout(refreshToken: string): Promise<void> {
    await apiClient.post("/auth/logout", { refreshToken });
  },

  /** GET /users/me */
  async getMe(signal?: AbortSignal): Promise<UserResponse> {
    const { data } = await apiClient.get<UserResponse>("/users/me", { signal });
    return data;
  },

  /** PUT /users/me */
  async updateMe(request: UpdateUserRequest): Promise<UserResponse> {
    const { data } = await apiClient.put<UserResponse>("/users/me", request);
    return data;
  },
};
