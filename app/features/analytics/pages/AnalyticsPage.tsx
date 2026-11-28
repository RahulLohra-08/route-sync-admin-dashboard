import { useMemo } from "react";

import { DonutChart, SimpleBarChart, TrendChart } from "~/components/charts/charts";
import { Card, PageHeader, StatCard } from "~/components/common/PageHeader";
import { EmptyState, ErrorState } from "~/components/common/states";
import { Clock, Gauge, Route as RouteIcon, Timer } from "lucide-react";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { dailyActivity, delayStats, fleetUtilization, routeUsage, tripStatusCounts } from "~/lib/metrics";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { fetchBuses } from "~/store/slices/busSlice";
import { fetchTrips } from "~/store/slices/tripSlice";

export function meta() {
  return [{ title: "Analytics · RouteSync Admin" }];
}

/**
 * Historical analytics from trip records only. The trip list returns active
 * (non-deleted) trips, so figures describe what the backend currently exposes.
 * No prediction or machine learning is performed here.
 */
export default function AnalyticsPage() {
  const dispatch = useAppDispatch();
  const trips = useAppSelector((s) => s.trips);
  const buses = useAppSelector((s) => s.buses);
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));
  useLoadOnMount(buses.status, () => dispatch(fetchBuses()));

  const activity = useMemo(() => dailyActivity(trips.items, 14), [trips.items]);
  const usage = useMemo(() => routeUsage(trips.items, 8), [trips.items]);
  const counts = useMemo(() => tripStatusCounts(trips.items), [trips.items]);
  const delay = useMemo(() => delayStats(trips.items), [trips.items]);
  const util = useMemo(() => fleetUtilization(buses.items, trips.items), [buses.items, trips.items]);

  if (trips.status === "failed") {
    return (
      <Card>
        <ErrorState message={trips.error ?? "Failed to load trips"} onRetry={() => dispatch(fetchTrips())} />
      </Card>
    );
  }

  const ready = trips.status === "succeeded";
  const completionBase = counts.COMPLETED + counts.CANCELLED;

  return (
    <div className="space-y-5">
      <PageHeader title="Analytics" description="Trip activity, start punctuality and route performance from recorded trips." />

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Trips analysed" value={ready ? trips.items.length : "—"} icon={<RouteIcon className="size-4" />} loading={!ready} />
        <StatCard
          label="Avg start delay"
          value={ready ? (delay ? `${delay.averageMinutes} min` : "—") : "—"}
          hint={delay ? `${delay.samples} started trips` : "No trips started yet"}
          icon={<Timer className="size-4" />}
          loading={!ready}
        />
        <StatCard
          label="Started within 5 min"
          value={ready ? (delay ? `${delay.onTimePercent}%` : "—") : "—"}
          icon={<Clock className="size-4" />}
          loading={!ready}
        />
        <StatCard
          label="Completion rate"
          value={ready ? (completionBase ? `${Math.round((counts.COMPLETED / completionBase) * 100)}%` : "—") : "—"}
          hint="Completed vs completed + cancelled"
          icon={<Gauge className="size-4" />}
          loading={!ready}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card title="Trip activity" description="Last 14 days by scheduled start" className="lg:col-span-2">
          {!ready || trips.items.length > 0 ? (
            <TrendChart
              data={activity}
              series={[
                { key: "total", label: "Scheduled", color: "#0ea5e9" },
                { key: "completed", label: "Completed", color: "#10b981" },
                { key: "cancelled", label: "Cancelled", color: "#ef4444" },
              ]}
            />
          ) : (
            <EmptyState title="No trips recorded" />
          )}
        </Card>
        <Card title="Fleet utilization" description="Operational buses on a boarding or in-progress trip right now">
          {buses.status === "succeeded" && ready ? (
            <div className="space-y-3 py-4">
              <p className="font-heading text-4xl font-bold tabular-nums">{util.percent}%</p>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-brand" style={{ width: `${util.percent}%` }} />
              </div>
              <p className="text-sm text-muted-foreground">
                {util.inUse} of {util.operational} operational buses in use
              </p>
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">Loading…</p>
          )}
        </Card>
        <Card title="Route performance" description="Trips per route" className="lg:col-span-2">
          {usage.length === 0 ? <EmptyState title="No route data" /> : <SimpleBarChart data={usage} horizontal height={Math.max(200, usage.length * 36)} />}
        </Card>
        <Card title="Outcomes">
          {completionBase + counts.IN_PROGRESS + counts.SCHEDULED + counts.BOARDING === 0 ? (
            <EmptyState title="No trips recorded" />
          ) : (
            <DonutChart
              data={[
                { name: "Completed", value: counts.COMPLETED, color: "#10b981" },
                { name: "Cancelled", value: counts.CANCELLED, color: "#ef4444" },
                { name: "In progress", value: counts.IN_PROGRESS, color: "#0ea5e9" },
                { name: "Upcoming", value: counts.SCHEDULED + counts.BOARDING, color: "#64748b" },
              ].filter((d) => d.value > 0)}
            />
          )}
        </Card>
      </section>
      <p className="text-xs text-muted-foreground">
        Passenger usage is not shown: the backend exposes no boarding, booking or ridership data to administrators.
      </p>
    </div>
  );
}
