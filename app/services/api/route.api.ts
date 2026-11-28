import { apiClient } from "./client";
import type { BusRoute, CreateRouteRequest, UpdateRouteRequest } from "~/types/route";

export const routeApi = {
  /** GET /admin/routes - active routes only. */
  async list(signal?: AbortSignal): Promise<BusRoute[]> {
    return (await apiClient.get<BusRoute[]>("/admin/routes", { signal })).data;
  },
  async get(id: string): Promise<BusRoute> {
    return (await apiClient.get<BusRoute>(`/routes/${id}`)).data;
  },
  async create(request: CreateRouteRequest): Promise<BusRoute> {
    return (await apiClient.post<BusRoute>("/admin/routes", request)).data;
  },
  async update(id: string, request: UpdateRouteRequest): Promise<BusRoute> {
    return (await apiClient.put<BusRoute>(`/admin/routes/${id}`, request)).data;
  },
  /** PATCH /admin/routes/{id}/deactivate */
  async deactivate(id: string): Promise<void> {
    await apiClient.patch(`/admin/routes/${id}/deactivate`);
  },
};
