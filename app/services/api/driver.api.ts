import { apiClient } from "./client";
import type { CreateDriverRequest, Driver, UpdateDriverRequest } from "~/types/drivers";

export const driverApi = {
  /** GET /drivers - active drivers only. */
  async list(signal?: AbortSignal): Promise<Driver[]> {
    return (await apiClient.get<Driver[]>("/drivers", { signal })).data;
  },
  async get(id: string): Promise<Driver> {
    return (await apiClient.get<Driver>(`/drivers/${id}`)).data;
  },
  /** POST /admin/drivers */
  async create(request: CreateDriverRequest): Promise<Driver> {
    return (await apiClient.post<Driver>("/admin/drivers", request)).data;
  },
  /** PUT /admin/drivers/{id} */
  async update(id: string, request: UpdateDriverRequest): Promise<Driver> {
    return (await apiClient.put<Driver>(`/admin/drivers/${id}`, request)).data;
  },
  /** DELETE /admin/drivers/{id} - soft delete, sets status OFF_DUTY. */
  async deactivate(id: string): Promise<void> {
    await apiClient.delete(`/admin/drivers/${id}`);
  },
};
