import { apiClient } from "./client";
import type { CreateTripRequest, Trip, UpdateTripRequest } from "~/types/trip";

const base = "/admin/trips";

export const tripApi = {
  /** GET /admin/trips - active trips (all statuses). */
  async list(signal?: AbortSignal): Promise<Trip[]> {
    return (await apiClient.get<Trip[]>(base, { signal })).data;
  },
  async get(id: string): Promise<Trip> {
    return (await apiClient.get<Trip>(`${base}/${id}`)).data;
  },
  async listByBus(busId: string, signal?: AbortSignal): Promise<Trip[]> {
    return (await apiClient.get<Trip[]>(`${base}/bus/${busId}`, { signal })).data;
  },
  async listByDriver(driverId: string, signal?: AbortSignal): Promise<Trip[]> {
    return (await apiClient.get<Trip[]>(`${base}/driver/${driverId}`, { signal })).data;
  },
  async listByRoute(routeId: string, signal?: AbortSignal): Promise<Trip[]> {
    return (await apiClient.get<Trip[]>(`${base}/route/${routeId}`, { signal })).data;
  },
  async create(request: CreateTripRequest): Promise<Trip> {
    return (await apiClient.post<Trip>(base, request)).data;
  },
  async update(id: string, request: UpdateTripRequest): Promise<Trip> {
    return (await apiClient.put<Trip>(`${base}/${id}`, request)).data;
  },
  async deactivate(id: string): Promise<void> {
    await apiClient.patch(`${base}/${id}/deactivate`);
  },
  async start(id: string): Promise<Trip> {
    return (await apiClient.patch<Trip>(`${base}/${id}/start`)).data;
  },
  async complete(id: string): Promise<Trip> {
    return (await apiClient.patch<Trip>(`${base}/${id}/complete`)).data;
  },
  async cancel(id: string): Promise<Trip> {
    return (await apiClient.patch<Trip>(`${base}/${id}/cancel`)).data;
  },
};
