import type { Driver } from "~/types/drivers";
import type { UserResponse } from "~/types/user";

export function todayLocalIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function licenseState(expiry: string): "expired" | "expiring" | "valid" {
  const today = todayLocalIso();
  if (expiry < today) return "expired";
  const soon = new Date();
  soon.setDate(soon.getDate() + 30);
  const pad = (n: number) => String(n).padStart(2, "0");
  const limit = `${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}`;
  return expiry <= limit ? "expiring" : "valid";
}

export function driverName(driver: Driver, users: Map<string, UserResponse>): string {
  return users.get(driver.userId)?.fullName ?? driver.employeeCode;
}
