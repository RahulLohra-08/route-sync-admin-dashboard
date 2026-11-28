export type TripStatus = "SCHEDULED" | "BOARDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export const TRIP_STATUSES: TripStatus[] = [
  "SCHEDULED",
  "BOARDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

export interface Trip {
  id: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  busId: string;
  busNumber: string;
  registrationNumber: string;
  driverId: string;
  employeeCode: string;
  driverName: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  actualStartTime: string | null;
  actualEndTime: string | null;
  status: TripStatus;
  totalSeats: number;
  currentOccupancy: number;
  availableSeats: number;
  currentLatitude: number | null;
  currentLongitude: number | null;
  lastLocationUpdate: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTripRequest {
  routeId: string;
  busId: string;
  driverId: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
}

export interface UpdateTripRequest {
  routeId?: string;
  busId?: string;
  driverId?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  currentOccupancy?: number;
}

/** Mirrors TripServiceImpl.validateStatusTransition / start / complete / cancel. */
export const TRIP_ACTIONS: Record<TripStatus, Array<"start" | "complete" | "cancel">> = {
  SCHEDULED: ["start", "cancel"],
  BOARDING: ["start", "cancel"],
  IN_PROGRESS: ["complete", "cancel"],
  COMPLETED: [],
  CANCELLED: [],
};
