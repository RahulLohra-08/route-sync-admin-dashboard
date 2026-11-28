import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";

import { Card, PageHeader } from "~/components/common/PageHeader";
import { ErrorState, Skeleton } from "~/components/common/states";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { useNow } from "~/hooks/useNow";
import { deriveAlerts, type AlertSeverity } from "~/lib/metrics";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { fetchBuses } from "~/store/slices/busSlice";
import { fetchDrivers } from "~/store/slices/driverSlice";
import { fetchTrips } from "~/store/slices/tripSlice";

export function meta() {
  return [{ title: "Alerts · RouteSync Admin" }];
}

const style: Record<AlertSeverity, { icon: React.ReactNode; box: string }> = {
  critical: { icon: <OctagonAlert className="size-4 text-red-600" />, box: "border-red-200 bg-red-50/60 dark:border-red-500/30 dark:bg-red-500/10" },
  warning: { icon: <AlertTriangle className="size-4 text-amber-600" />, box: "border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/10" },
  info: { icon: <Info className="size-4 text-sky-600" />, box: "border-sky-200 bg-sky-50/60 dark:border-sky-500/30 dark:bg-sky-500/10" },
};

export default function AlertsPage() {
  const dispatch = useAppDispatch();
  const now = useNow(30_000);
  const trips = useAppSelector((s) => s.trips);
  const buses = useAppSelector((s) => s.buses);
  const drivers = useAppSelector((s) => s.drivers);
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));
  useLoadOnMount(buses.status, () => dispatch(fetchBuses()));
  useLoadOnMount(drivers.status, () => dispatch(fetchDrivers()));

  const failed = [trips, buses, drivers].find((s) => s.status === "failed");
  const ready = [trips, buses, drivers].every((s) => s.status === "succeeded");
  const alerts = useMemo(
    () => (ready ? deriveAlerts({ trips: trips.items, buses: buses.items, drivers: drivers.items, now }) : []),
    [ready, trips.items, buses.items, drivers.items, now],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operational alerts"
        description="The backend has no alert feed, so these are computed in the browser from current trips, buses and drivers."
      />
      <Card>
        {failed ? (
          <ErrorState
            message={failed.error ?? "Failed to load data"}
            onRetry={() => {
              void dispatch(fetchTrips());
              void dispatch(fetchBuses());
              void dispatch(fetchDrivers());
            }}
          />
        ) : !ready ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <CheckCircle2 className="size-8 text-emerald-600" />
            <p className="font-medium">All clear</p>
            <p className="text-sm text-muted-foreground">No delayed starts, missing GPS, maintenance or licence issues detected.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li key={a.id}>
                <Link to={a.to} className={`flex items-start gap-3 rounded-lg border p-3 hover:opacity-90 ${style[a.severity].box}`}>
                  <span className="mt-0.5">{style[a.severity].icon}</span>
                  <span>
                    <span className="block text-sm font-medium">{a.title}</span>
                    <span className="block text-xs text-muted-foreground">{a.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Rules checked">
        <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
          <li>Scheduled or boarding trips more than 5 minutes past their scheduled start.</li>
          <li>In-progress trips with no recorded location.</li>
          <li>Buses in maintenance.</li>
          <li>Driver licences expired or expiring within 30 days.</li>
        </ul>
      </Card>
    </div>
  );
}
