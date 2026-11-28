import { Activity, Ban, Bus, CalendarClock, CheckCircle2, MapPin, RefreshCw, Route as RouteIcon, UserRoundCog, Users, Wrench } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";

import { DonutChart, SimpleBarChart, TrendChart } from "~/components/charts/charts";
import { Card, PageHeader, StatCard } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { EmptyState, ErrorState } from "~/components/common/states";
import { Button } from "~/components/ui/button";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { useNow } from "~/hooks/useNow";
import { formatDateTime } from "~/lib/format";
import { dailyActivity, deriveAlerts, fleetUtilization, routeUsage, tripStatusCounts } from "~/lib/metrics";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { fetchBuses } from "~/store/slices/busSlice";
import { fetchDrivers } from "~/store/slices/driverSlice";
import { fetchRoutes } from "~/store/slices/routeSlice";
import { fetchTrips } from "~/store/slices/tripSlice";
import { fetchUsers } from "~/store/slices/userSlice";

export function meta() {
  return [{ title: "Overview · RouteSync Admin" }];
}

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const now = useNow(60_000);
  const buses = useAppSelector((s) => s.buses);
  const drivers = useAppSelector((s) => s.drivers);
  const users = useAppSelector((s) => s.users);
  const routes = useAppSelector((s) => s.routes);
  const trips = useAppSelector((s) => s.trips);
  const userName = useAppSelector((s) => s.auth.user?.fullName);

  useLoadOnMount(buses.status, () => dispatch(fetchBuses()));
  useLoadOnMount(drivers.status, () => dispatch(fetchDrivers()));
  useLoadOnMount(users.status, () => dispatch(fetchUsers()));
  useLoadOnMount(routes.status, () => dispatch(fetchRoutes()));
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));

  const refreshAll = () => {
    void dispatch(fetchBuses());
    void dispatch(fetchDrivers());
    void dispatch(fetchUsers());
    void dispatch(fetchRoutes());
    void dispatch(fetchTrips());
  };

  const loading = (s: string) => s === "idle" || s === "loading";
  const ok = (s: string) => s === "succeeded";
  const anyLoading = [buses, drivers, users, routes, trips].some((x) => x.status === "loading");

  const counts = useMemo(() => tripStatusCounts(trips.items), [trips.items]);
  const activity = useMemo(() => dailyActivity(trips.items, 7), [trips.items]);
  const usage = useMemo(() => routeUsage(trips.items), [trips.items]);
  const utilization = useMemo(() => fleetUtilization(buses.items, trips.items), [buses.items, trips.items]);
  const alerts = useMemo(() => deriveAlerts({ trips: trips.items, buses: buses.items, drivers: drivers.items, now }), [trips.items, buses.items, drivers.items, now]);

  const passengers = users.items.filter((u) => u.role === "PASSENGER").length;
  const activeBuses = buses.items.filter((b) => b.status === "ACTIVE").length;
  const activeDrivers = drivers.items.filter((d) => d.status === "AVAILABLE" || d.status === "ON_TRIP").length;
  const recentTrips = useMemo(() => [...trips.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [trips.items]);
  const recentBuses = useMemo(() => [...buses.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [buses.items]);
  const liveTrips = useMemo(() => trips.items.filter((t) => t.status === "IN_PROGRESS"), [trips.items]);
  const driversOnTrip = useMemo(() => drivers.items.filter((d) => d.status === "ON_TRIP").length, [drivers.items]);

  const value = (status: string, v: number) => (ok(status) ? v : "—");

  const statusData = [
    { name: "Scheduled", value: counts.SCHEDULED + counts.BOARDING, color: "#64748b" },
    { name: "In progress", value: counts.IN_PROGRESS, color: "#0ea5e9" },
    { name: "Completed", value: counts.COMPLETED, color: "#10b981" },
    { name: "Cancelled", value: counts.CANCELLED, color: "#ef4444" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome${userName ? `, ${userName.split(" ")[0]}` : ""}`}
        description="Live summary of buses, drivers, routes and trips. Counts include active (non-deleted) records only."
        actions={
          <Button variant="outline" onClick={refreshAll} disabled={anyLoading}>
            <RefreshCw className={`size-4 ${anyLoading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        }
      />

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Total buses" value={value(buses.status, buses.items.length)} icon={<Bus className="size-4" />} loading={loading(buses.status)} />
        <StatCard label="Active buses" value={value(buses.status, activeBuses)} icon={<CheckCircle2 className="size-4" />} loading={loading(buses.status)} />
        <StatCard
          label="Inactive / maintenance"
          value={value(buses.status, buses.items.length - activeBuses)}
          icon={<Wrench className="size-4" />}
          loading={loading(buses.status)}
        />
        <StatCard label="Total drivers" value={value(drivers.status, drivers.items.length)} icon={<UserRoundCog className="size-4" />} loading={loading(drivers.status)} />
        <StatCard label="Active drivers" value={value(drivers.status, activeDrivers)} hint="Available or on a trip" icon={<UserRoundCog className="size-4" />} loading={loading(drivers.status)} />
        <StatCard label="Passengers" value={value(users.status, passengers)} icon={<Users className="size-4" />} loading={loading(users.status)} />
        <StatCard label="Routes" value={value(routes.status, routes.items.length)} icon={<RouteIcon className="size-4" />} loading={loading(routes.status)} />
        <StatCard label="Active trips" value={value(trips.status, counts.IN_PROGRESS)} icon={<Activity className="size-4" />} loading={loading(trips.status)} />
        <StatCard label="Scheduled trips" value={value(trips.status, counts.SCHEDULED + counts.BOARDING)} icon={<CalendarClock className="size-4" />} loading={loading(trips.status)} />
        <StatCard label="Completed trips" value={value(trips.status, counts.COMPLETED)} icon={<CheckCircle2 className="size-4" />} loading={loading(trips.status)} />
        <StatCard label="Cancelled trips" value={value(trips.status, counts.CANCELLED)} icon={<Ban className="size-4" />} loading={loading(trips.status)} />
        <StatCard
          label="Fleet utilization"
          value={ok(buses.status) && ok(trips.status) ? `${utilization.percent}%` : "—"}
          hint={ok(buses.status) && ok(trips.status) ? `${utilization.inUse} of ${utilization.operational} buses on a trip` : undefined}
          icon={<MapPin className="size-4" />}
          loading={loading(buses.status) || loading(trips.status)}
        />
      </section>

      {trips.status === "failed" ? (
        <Card>
          <ErrorState message={trips.error ?? "Failed to load trips"} onRetry={() => dispatch(fetchTrips())} />
        </Card>
      ) : (
        <section className="grid gap-4 lg:grid-cols-3">
          <Card title="Daily trip activity" description="Trips by scheduled start, last 7 days" className="lg:col-span-2">
            {trips.items.length === 0 && ok(trips.status) ? (
              <EmptyState title="No trips yet" description="Activity appears once trips are scheduled." />
            ) : (
              <TrendChart
                data={activity}
                series={[
                  { key: "total", label: "Scheduled", color: "#0ea5e9" },
                  { key: "completed", label: "Completed", color: "#10b981" },
                  { key: "cancelled", label: "Cancelled", color: "#ef4444" },
                ]}
              />
            )}
          </Card>
          <Card title="Trip status distribution">
            {statusData.length === 0 ? <EmptyState title="No trips yet" /> : <DonutChart data={statusData} />}
          </Card>
          <Card title="Route usage" description="Trips per route (top 6)" className="lg:col-span-2">
            {usage.length === 0 ? <EmptyState title="No route activity yet" /> : <SimpleBarChart data={usage} />}
          </Card>
          <Card title="Operational alerts" description="Derived from current data" actions={<Link to="/admin/alerts" className="text-xs font-medium text-primary hover:underline">View all</Link>}>
            {alerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No alerts right now.</p>
            ) : (
              <ul className="space-y-2">
                {alerts.slice(0, 4).map((a) => (
                  <li key={a.id} className="rounded-lg border px-3 py-2 text-sm">
                    <p className="font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <Card title="Current active trips" actions={<Link to="/admin/tracking" className="text-xs font-medium text-primary hover:underline">Live map</Link>} bodyClassName="p-0">
          {liveTrips.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No trips in progress.</p>
          ) : (
            <ul className="divide-y">
              {liveTrips.slice(0, 5).map((t) => (
                <li key={t.id} className="px-4 py-2.5 text-sm">
                  <p className="font-medium">
                    {t.routeCode} · Bus {t.busNumber}
                  </p>
                  <p className="text-xs text-muted-foreground">{t.driverName}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent trips" bodyClassName="p-0">
          {recentTrips.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No trips yet.</p>
          ) : (
            <ul className="divide-y">
              {recentTrips.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block font-medium">{t.routeCode}</span>
                    <span className="block text-xs text-muted-foreground">{formatDateTime(t.scheduledStartTime)}</span>
                  </span>
                  <StatusBadge value={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recently added buses" bodyClassName="p-0">
          {recentBuses.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No buses yet.</p>
          ) : (
            <ul className="divide-y">
              {recentBuses.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block font-medium">{b.busNumber}</span>
                    <span className="block text-xs text-muted-foreground">{b.registrationNumber}</span>
                  </span>
                  <StatusBadge value={b.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Driver activity">
          {drivers.status !== "succeeded" ? (
            <p className="text-sm text-muted-foreground">{drivers.status === "failed" ? "Driver data unavailable." : "Loading…"}</p>
          ) : (
            <dl className="space-y-2 text-sm">
              {(["AVAILABLE", "ON_TRIP", "OFF_DUTY", "SUSPEND"] as const).map((s) => (
                <div key={s} className="flex items-center justify-between">
                  <dt>
                    <StatusBadge value={s} />
                  </dt>
                  <dd className="font-medium tabular-nums">{drivers.items.filter((d) => d.status === s).length}</dd>
                </div>
              ))}
              <p className="pt-1 text-xs text-muted-foreground">{driversOnTrip} driver(s) currently on a trip.</p>
            </dl>
          )}
        </Card>
      </section>
    </div>
  );
}
