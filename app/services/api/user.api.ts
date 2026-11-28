import { apiClient } from "./client";
import type { UserResponse } from "~/types/user";

export const userApi = {
  /** GET /users - ADMIN only; returns users of every role, including inactive. */
  async list(signal?: AbortSignal): Promise<UserResponse[]> {
    return (await apiClient.get<UserResponse[]>("/users", { signal })).data;
  },
  async get(id: string): Promise<UserResponse> {
    return (await apiClient.get<UserResponse>(`/users/${id}`)).data;
  },
};
