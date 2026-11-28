import type { AuthProvider, UserRole } from "./auth";

/** GET /users, /users/{id}, /users/me */
export interface UserResponse {
  id: string;
  fullName: string;
  email: string | null;
  phoneNumber: string | null;
  profileImage: string | null;
  authProvider: AuthProvider;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** PUT /users/me */
export interface UpdateUserRequest {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  profileImage?: string;
}
