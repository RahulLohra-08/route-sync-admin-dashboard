export type RouteStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export const ROUTE_STATUSES: RouteStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];

export interface BusRoute {
  id: string;
  routeCode: string;
  routeName: string;
  startLocation: string;
  endLocation: string;
  distanceKm: number;
  estimatedDurationMinutes: number;
  status: RouteStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRouteRequest {
  routeCode: string;
  routeName: string;
  startLocation: string;
  endLocation: string;
  distanceKm: number;
  estimatedDurationMinutes: number;
}

export type UpdateRouteRequest = Partial<CreateRouteRequest> & {
  status?: RouteStatus;
  active?: boolean;
};

export type StopStatus = "ACTIVE" | "INACTIVE";

export interface Stop {
  id: string;
  routeId: string;
  stopName: string;
  address: string | null;
  latitude: number;
  longitude: number;
  stopOrder: number;
  estimatedArrivalOffsetMinutes: number | null;
  status: StopStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStopRequest {
  stopName: string;
  address?: string;
  latitude: number;
  longitude: number;
  stopOrder: number;
  estimatedArrivalOffsetMinutes?: number;
}

export type UpdateStopRequest = Partial<CreateStopRequest>;
