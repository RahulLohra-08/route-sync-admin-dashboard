import { apiClient } from "./client";
import type { Bus, CreateBusRequest, UpdateBusRequest } from "~/types/bus";

export const busApi = {
  /** GET /buses - active buses only (backend filters active=true). */
  async list(signal?: AbortSignal): Promise<Bus[]> {
    return (await apiClient.get<Bus[]>("/buses", { signal })).data;
  },
  async get(id: string): Promise<Bus> {
    return (await apiClient.get<Bus>(`/buses/${id}`)).data;
  },
  async create(request: CreateBusRequest): Promise<Bus> {
    return (await apiClient.post<Bus>("/buses", request)).data;
  },
  async update(id: string, request: UpdateBusRequest): Promise<Bus> {
    return (await apiClient.put<Bus>(`/buses/${id}`, request)).data;
  },
  /** DELETE /buses/{id} - soft delete (active=false). */
  async deactivate(id: string): Promise<void> {
    await apiClient.delete(`/buses/${id}`);
  },
};
