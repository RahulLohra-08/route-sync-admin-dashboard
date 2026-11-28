import { apiClient } from "./client";
import type { CreateStopRequest, Stop, UpdateStopRequest } from "~/types/route";

export const stopApi = {
  /** GET /routes/{routeId}/stops/active - ordered by stopOrder. */
  async listActiveByRoute(routeId: string, signal?: AbortSignal): Promise<Stop[]> {
    return (await apiClient.get<Stop[]>(`/routes/${routeId}/stops/active`, { signal })).data;
  },
  async create(routeId: string, request: CreateStopRequest): Promise<Stop> {
    return (await apiClient.post<Stop>(`/admin/routes/${routeId}/stops`, request)).data;
  },
  async update(stopId: string, request: UpdateStopRequest): Promise<Stop> {
    return (await apiClient.put<Stop>(`/admin/stops/${stopId}`, request)).data;
  },
  async deactivate(stopId: string): Promise<void> {
    await apiClient.patch(`/admin/stops/${stopId}/deactivate`);
  },
};
