export type BusStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";
export type BusType = "CITY" | "EXPRESS" | "AC" | "NON_AC" | "ELECTRIC";
export type FuelType = "DIESEL" | "CNG" | "ELECTRIC" | "HYBRID";

export const BUS_STATUSES: BusStatus[] = ["ACTIVE", "INACTIVE", "MAINTENANCE"];
export const BUS_TYPES: BusType[] = ["CITY", "EXPRESS", "AC", "NON_AC", "ELECTRIC"];
export const FUEL_TYPES: FuelType[] = ["DIESEL", "CNG", "ELECTRIC", "HYBRID"];

export interface Bus {
  id: string;
  registrationNumber: string;
  busNumber: string;
  model: string | null;
  manufacturer: string | null;
  capacity: number;
  busType: BusType;
  fuelType: FuelType;
  status: BusStatus;
  yearOfManufacture: number | null;
  currentLatitude: number | null;
  currentLongitude: number | null;
  lastLocationUpdate: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBusRequest {
  registrationNumber: string;
  busNumber: string;
  model?: string;
  manufacturer?: string;
  capacity: number;
  busType: BusType;
  fuelType: FuelType;
  yearOfManufacture?: number;
}

export type UpdateBusRequest = Partial<CreateBusRequest> & { status?: BusStatus };
