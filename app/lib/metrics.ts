import { dayKey, parseServerDate } from "~/lib/format";
import type { Bus } from "~/types/bus";
import type { Driver } from "~/types/drivers";
import type { Trip, TripStatus } from "~/types/trip";
import { licenseState } from "~/lib/driverView";

export function tripStatusCounts(trips: Trip[]): Record<TripStatus, number> {
  const counts: Record<TripStatus, number> = { SCHEDULED: 0, BOARDING: 0, IN_PROGRESS: 0, COMPLETED: 0, CANCELLED: 0 };
  for (const t of trips) counts[t.status] += 1;
  return counts;
}

/** Trips grouped by scheduled-start day for the last `days` days (including today). */
export function dailyActivity(trips: Trip[], days = 7) {
  const rows: Array<{ key: string; name: string; total: number; completed: number; cancelled: number }> = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const pad = (n: number) => String(n).padStart(2, "0");
    rows.push({
      key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      name: d.toLocaleDateString(undefined, { day: "2-digit", month: "short" }),
      total: 0,
      completed: 0,
      cancelled: 0,
    });
  }
  const index = new Map(rows.map((r) => [r.key, r]));
  for (const t of trips) {
    const row = index.get(dayKey(t.scheduledStartTime) ?? "");
    if (!row) continue;
    row.total += 1;
    if (t.status === "COMPLETED") row.completed += 1;
    if (t.status === "CANCELLED") row.cancelled += 1;
  }
  return rows;
}

export function routeUsage(trips: Trip[], limit = 6) {
  const counts = new Map<string, number>();
  for (const t of trips) counts.set(t.routeCode, (counts.get(t.routeCode) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

/** Share of operational buses that currently hold a boarding or in-progress trip. */
export function fleetUtilization(buses: Bus[], trips: Trip[]) {
  const operational = buses.filter((b) => b.status === "ACTIVE");
  const busy = new Set(trips.filter((t) => t.status === "IN_PROGRESS" || t.status === "BOARDING").map((t) => t.busId));
  const inUse = operational.filter((b) => busy.has(b.id)).length;
  return { operational: operational.length, inUse, percent: operational.length ? Math.round((inUse / operational.length) * 100) : 0 };
}

/** Start delay (minutes) for trips that actually started. Early starts are negative. */
export function delayStats(trips: Trip[]) {
  const delays: number[] = [];
  for (const t of trips) {
    const actual = parseServerDate(t.actualStartTime);
    const planned = parseServerDate(t.scheduledStartTime);
    if (actual && planned) delays.push((actual.getTime() - planned.getTime()) / 60000);
  }
  if (delays.length === 0) return null;
  const avg = delays.reduce((a, b) => a + b, 0) / delays.length;
  const onTime = delays.filter((d) => d <= 5).length;
  return { samples: delays.length, averageMinutes: Math.round(avg * 10) / 10, onTimePercent: Math.round((onTime / delays.length) * 100) };
}

export type AlertSeverity = "critical" | "warning" | "info";
export interface OperationalAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
  to: string;
}

/**
 * Alerts are derived on the client from current data; the backend has no
 * alert/notification endpoint. Each rule states exactly what it checked.
 */
export function deriveAlerts(input: { trips: Trip[]; buses: Bus[]; drivers: Driver[]; now: number }): OperationalAlert[] {
  const { trips, buses, drivers, now } = input;
  const alerts: OperationalAlert[] = [];

  for (const t of trips) {
    const planned = parseServerDate(t.scheduledStartTime);
    if ((t.status === "SCHEDULED" || t.status === "BOARDING") && planned && now - planned.getTime() > 5 * 60_000) {
      alerts.push({
        id: `late-${t.id}`,
        severity: "warning",
        title: `Trip ${t.routeCode} has not started`,
        detail: `Bus ${t.busNumber} with ${t.driverName} was scheduled ${Math.round((now - planned.getTime()) / 60000)} min ago and is still ${t.status.toLowerCase()}.`,
        to: "/admin/trips",
      });
    }
    if (t.status === "IN_PROGRESS" && t.currentLatitude === null) {
      alerts.push({
        id: `nogps-${t.id}`,
        severity: "warning",
        title: `No GPS for ${t.routeCode}`,
        detail: `Bus ${t.busNumber} is in progress but no location has been recorded.`,
        to: "/admin/tracking",
      });
    }
  }
  for (const b of buses) {
    if (b.status === "MAINTENANCE") {
      alerts.push({ id: `maint-${b.id}`, severity: "info", title: `Bus ${b.busNumber} in maintenance`, detail: "Unavailable for new trips.", to: "/admin/buses" });
    }
  }
  for (const d of drivers) {
    const state = licenseState(d.licenseExpiryDate);
    if (state === "expired") {
      alerts.push({ id: `lic-${d.id}`, severity: "critical", title: `Licence expired (${d.employeeCode})`, detail: `Licence ${d.licenseNumber} expired on ${d.licenseExpiryDate}.`, to: "/admin/drivers" });
    } else if (state === "expiring") {
      alerts.push({ id: `licsoon-${d.id}`, severity: "warning", title: `Licence expiring (${d.employeeCode})`, detail: `Licence ${d.licenseNumber} expires on ${d.licenseExpiryDate}.`, to: "/admin/drivers" });
    }
  }
  const order = { critical: 0, warning: 1, info: 2 } as const;
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}
