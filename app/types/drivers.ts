export type DriverStatus = "AVAILABLE" | "ON_TRIP" | "OFF_DUTY" | "SUSPEND";
export const DRIVER_STATUSES: DriverStatus[] = ["AVAILABLE", "ON_TRIP", "OFF_DUTY", "SUSPEND"];

/** DriverResponse has no name/email; join with GET /users by userId. */
export interface Driver {
  id: string;
  userId: string;
  employeeCode: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  status: DriverStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDriverRequest {
  userId: string;
  employeeCode: string;
  licenseNumber: string;
  licenseExpiryDate: string;
}

export interface UpdateDriverRequest {
  employeeCode?: string;
  licenseNumber?: string;
  licenseExpiryDate?: string;
  status?: DriverStatus;
}
