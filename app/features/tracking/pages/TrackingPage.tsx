import { Radio, WifiOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Card, DetailList, PageHeader } from "~/components/common/PageHeader";
import { StatusBadge, type Tone } from "~/components/common/StatusBadge";
import { EmptyState, ErrorState, Skeleton } from "~/components/common/states";
import { FleetMap, type MapMarker } from "~/components/maps/FleetMap";
import { LOCATION_FRESH_SECONDS, TRACKING_REFRESH_MS } from "~/constants/tracking";
import { useIsClient } from "~/hooks/useIsClient";
import { useNow } from "~/hooks/useNow";
import { formatAge, formatCoord, formatDateTime } from "~/lib/format";
import { freshnessOf, locationAgeSeconds, type Freshness } from "~/lib/tracking";
import { cn } from "~/lib/utils";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { refreshTracking, startTracking, stopTracking } from "~/store/slices/trackingSlice";

export function meta() {
  return [{ title: "Live Tracking · RouteSync Admin" }];
}

const freshTone: Record<Freshness, { tone: Tone; label: string }> = {
  live: { tone: "green", label: "Live" },
  stale: { tone: "amber", label: "Stale" },
  lost: { tone: "red", label: "Signal lost" },
  unknown: { tone: "slate", label: "Unknown" },
};

const socketLabel = {
  connected: { tone: "green", label: "Connected" },
  connecting: { tone: "amber", label: "Connecting…" },
  disconnected: { tone: "slate", label: "Disconnected" },
  error: { tone: "red", label: "Connection error" },
} as const;

export default function TrackingPage() {
  const dispatch = useAppDispatch();
  const isClient = useIsClient();
  const now = useNow(5000);
  const socketStatus = useAppSelector((s) => s.tracking.status);
  const locations = useAppSelector((s) => s.tracking.byTripId);
  const trips = useAppSelector((s) => s.trips);

  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "live" | "attention">("all");

  useEffect(() => {
    void dispatch(startTracking());
    const id = window.setInterval(() => void dispatch(refreshTracking()), TRACKING_REFRESH_MS);
    return () => {
      window.clearInterval(id);
      void dispatch(stopTracking());
    };
  }, [dispatch]);

  const activeTrips = useMemo(() => trips.items.filter((t) => t.active && t.status === "IN_PROGRESS"), [trips.items]);

  const entries = useMemo(
    () =>
      activeTrips.map((trip) => {
        const loc = locations[trip.id];
        const age = loc ? locationAgeSeconds(loc, now) : null;
        return { trip, loc, age, freshness: loc ? freshnessOf(age) : ("unknown" as Freshness) };
      }),
    [activeTrips, locations, now],
  );

  const visible = entries.filter((e) => (filter === "all" ? true : filter === "live" ? e.freshness === "live" : e.freshness !== "live"));
  const selected = entries.find((e) => e.trip.id === selectedTripId) ?? null;

  const markers: MapMarker[] = useMemo(
    () =>
      visible.flatMap((e) =>
        e.loc
          ? [
              {
                id: e.trip.id,
                lat: e.loc.latitude,
                lng: e.loc.longitude,
                label: e.trip.busNumber,
                heading: e.loc.heading,
                tone: e.trip.id === selectedTripId ? ("selected" as const) : e.freshness === "live" ? ("fresh" as const) : ("stale" as const),
              },
            ]
          : [],
      ),
    [visible, selectedTripId],
  );

  const initialLoading = trips.status === "idle" || (trips.status === "loading" && trips.items.length === 0);
  const sock = socketLabel[socketStatus];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Fleet Tracking"
        description="Buses on in-progress trips, updated from the backend STOMP stream."
        actions={
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Stream</span>
            <StatusBadge value={socketStatus} tone={sock.tone} label={sock.label} />
          </div>
        }
      />

      {trips.status === "failed" && activeTrips.length === 0 ? (
        <Card>
          <ErrorState message={trips.error ?? "Failed to load trips"} onRetry={() => void dispatch(refreshTracking())} />
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Card bodyClassName="p-0" className="overflow-hidden">
            <div className="relative h-[55vh] min-h-[360px] xl:h-[calc(100vh-14rem)]">
              {isClient ? <FleetMap markers={markers} selectedId={selectedTripId} onSelect={setSelectedTripId} /> : <Skeleton className="h-full w-full rounded-none" />}
              {!initialLoading && activeTrips.length === 0 && (
                <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center p-6">
                  <div className="pointer-events-auto rounded-xl border bg-card/95 shadow-lg">
                    <EmptyState
                      icon={<Radio className="size-5" />}
                      title="No active buses"
                      description="Buses appear here when a trip is in progress and sharing its location."
                    />
                  </div>
                </div>
              )}
              {socketStatus !== "connected" && activeTrips.length > 0 && (
                <div className="absolute left-3 top-3 z-[500] flex items-center gap-2 rounded-lg border bg-card/95 px-3 py-1.5 text-xs shadow">
                  <WifiOff className="size-3.5 text-amber-600" /> Live stream {socketStatus === "error" ? "error" : "reconnecting"}; positions may be out of date.
                </div>
              )}
            </div>
          </Card>

          <div className="space-y-4">
            <Card
              title={`Active buses (${entries.length})`}
              bodyClassName="p-0"
              actions={
                <select
                  aria-label="Filter buses"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as typeof filter)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="all">All</option>
                  <option value="live">Live only</option>
                  <option value="attention">Stale / no GPS</option>
                </select>
              }
            >
              {initialLoading ? (
                <div className="space-y-2 p-4">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-12" />
                  ))}
                </div>
              ) : visible.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">{entries.length === 0 ? "No buses are on an active trip." : "No buses match this filter."}</p>
              ) : (
                <ul className="max-h-72 divide-y overflow-y-auto">
                  {visible.map((e) => (
                    <li key={e.trip.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedTripId(e.trip.id)}
                        aria-pressed={e.trip.id === selectedTripId}
                        className={cn("flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-muted/50", e.trip.id === selectedTripId && "bg-accent")}
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">
                            Bus {e.trip.busNumber} · {e.trip.routeCode}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {e.trip.driverName} · {e.loc ? formatAge(e.age) : "Awaiting GPS"}
                          </span>
                        </span>
                        <StatusBadge value={e.freshness} tone={freshTone[e.freshness].tone} label={e.loc ? freshTone[e.freshness].label : "No GPS"} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={selected ? `Bus ${selected.trip.busNumber}` : "Selected bus"} description={selected?.trip.routeName}>
              {!selected ? (
                <p className="text-sm text-muted-foreground">Select a bus on the map or in the list to see its details.</p>
              ) : (
                <DetailList
                  items={[
                    ["Route", `${selected.trip.routeCode} · ${selected.trip.routeName}`],
                    ["Driver", `${selected.trip.driverName} (${selected.trip.employeeCode})`],
                    ["Trip", <StatusBadge key="t" value={selected.trip.status} />],
                    ["Occupancy", `${selected.trip.currentOccupancy} / ${selected.trip.totalSeats}`],
                    ["Position", selected.loc ? `${formatCoord(selected.loc.latitude)}, ${formatCoord(selected.loc.longitude)}` : "No location yet"],
                    ["Speed", selected.loc?.speed != null ? `${Math.round(selected.loc.speed)} km/h` : "—"],
                    ["Heading", selected.loc?.heading != null ? `${Math.round(selected.loc.heading)}°` : "—"],
                    ["Accuracy", selected.loc?.accuracy != null ? `±${Math.round(selected.loc.accuracy)} m` : "—"],
                    [
                      "Last update",
                      selected.loc ? (
                        <span key="u">
                          {formatAge(selected.age)}
                          <span className="block text-xs font-normal text-muted-foreground">{formatDateTime(selected.loc.recordedAt)}</span>
                        </span>
                      ) : (
                        "—"
                      ),
                    ],
                    ["Source", selected.loc ? (selected.loc.source === "websocket" ? "Live stream" : "Last stored location") : "—"],
                  ]}
                />
              )}
              {selected?.loc && selected.freshness !== "live" && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                  No fix for over {LOCATION_FRESH_SECONDS}s. The marker shows the last known position.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
