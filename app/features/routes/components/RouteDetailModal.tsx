import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ConfirmDialog } from "~/components/common/ConfirmDialog";
import { Modal } from "~/components/common/Modal";
import { DetailList } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { EmptyState, ErrorState, TableSkeleton } from "~/components/common/states";
import { FleetMap, type MapStop } from "~/components/maps/FleetMap";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { formatCoord, formatDateTime, formatDuration, humanize } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { deactivateStop, fetchStops, updateStop } from "~/store/slices/routeSlice";
import { pushToast } from "~/store/slices/toastSlice";
import type { BusRoute, Stop } from "~/types/route";
import { StopFormModal } from "./StopFormModal";

export function RouteDetailModal({ route, onClose, onEdit }: { route: BusRoute | null; onClose: () => void; onEdit: (r: BusRoute) => void }) {
  const dispatch = useAppDispatch();
  const stopsEntry = useAppSelector((s) => (route ? s.routes.stopsByRoute[route.id] : undefined));
  const trips = useAppSelector((s) => s.trips);
  const { submitting, run } = useSubmitGuard();
  const [stopForm, setStopForm] = useState<{ open: boolean; stop: Stop | null }>({ open: false, stop: null });
  const [stopToRemove, setStopToRemove] = useState<Stop | null>(null);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    if (route) void dispatch(fetchStops(route.id));
  }, [route?.id, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const stops = stopsEntry?.items ?? [];
  const mapStops: MapStop[] = useMemo(
    () => stops.map((s) => ({ id: s.id, lat: s.latitude, lng: s.longitude, order: s.stopOrder, name: s.stopName })),
    [stops],
  );
  const routeTrips = useMemo(() => (route ? trips.items.filter((t) => t.routeId === route.id) : []), [route, trips.items]);
  const buses = useMemo(() => [...new Set(routeTrips.map((t) => t.busNumber))], [routeTrips]);

  /**
   * Stop orders are unique per route, so a swap cannot be done in one update.
   * It is performed as A→temp, B→A's order, A→B's order; on failure the list is reloaded.
   */
  const move = async (index: number, delta: -1 | 1) => {
    if (!route || reordering) return;
    const a = stops[index];
    const b = stops[index + delta];
    if (!a || !b) return;
    setReordering(true);
    const temp = stops.reduce((m, s) => Math.max(m, s.stopOrder), 0) + 1;
    const step = async (stop: Stop, order: number) => {
      const r = await dispatch(updateStop({ stopId: stop.id, changes: { stopOrder: order } }));
      if (!updateStop.fulfilled.match(r)) throw new Error(r.payload ?? "Could not reorder the stops.");
    };
    try {
      await step(a, temp);
      await step(b, a.stopOrder);
      await step(a, b.stopOrder);
    } catch (error) {
      dispatch(pushToast("error", error instanceof Error ? error.message : "Could not reorder the stops."));
      void dispatch(fetchStops(route.id));
    } finally {
      setReordering(false);
    }
  };

  return (
    <>
      <Modal
        open={!!route}
        onClose={onClose}
        size="xl"
        title={route ? `${route.routeCode} · ${route.routeName}` : ""}
        description={route ? `${route.startLocation} → ${route.endLocation}` : undefined}
        footer={
          route && (
            <Button variant="outline" onClick={() => onEdit(route)}>
              <Pencil className="size-4" /> Edit route
            </Button>
          )
        }
      >
        {route && (
          <div className="space-y-6">
            <DetailList
              items={[
                ["Status", <StatusBadge key="s" value={route.status} />],
                ["Distance", `${route.distanceKm} km`],
                ["Estimated duration", formatDuration(route.estimatedDurationMinutes)],
                ["Updated", formatDateTime(route.updatedAt)],
                ["Buses on this route", trips.status === "succeeded" ? (buses.length ? buses.join(", ") : "None assigned") : "—"],
                ["Trips", trips.status === "succeeded" ? routeTrips.length : "—"],
              ]}
            />

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Stops ({stops.length})</h3>
                <Button size="sm" onClick={() => setStopForm({ open: true, stop: null })}>
                  <Plus className="size-4" /> Add stop
                </Button>
              </div>

              {stopsEntry?.status === "failed" ? (
                <ErrorState message={stopsEntry.error ?? "Failed to load stops"} onRetry={() => void dispatch(fetchStops(route.id))} />
              ) : !stopsEntry || (stopsEntry.status === "loading" && stops.length === 0) ? (
                <TableSkeleton rows={3} columns={4} />
              ) : stops.length === 0 ? (
                <EmptyState title="No stops yet" description="Add stops in travel order to draw this route on the map." />
              ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[420px] text-sm">
                      <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 text-left">#</th>
                          <th className="px-3 py-2 text-left">Stop</th>
                          <th className="px-3 py-2 text-left">Offset</th>
                          <th className="px-3 py-2" />
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {stops.map((s, i) => (
                          <tr key={s.id}>
                            <td className="px-3 py-2 font-medium tabular-nums">{s.stopOrder}</td>
                            <td className="px-3 py-2">
                              <p className="font-medium">{s.stopName}</p>
                              <p className="text-xs text-muted-foreground">
                                {s.address ? `${s.address} · ` : ""}
                                {formatCoord(s.latitude)}, {formatCoord(s.longitude)}
                              </p>
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">{s.estimatedArrivalOffsetMinutes ? `${s.estimatedArrivalOffsetMinutes} min` : "—"}</td>
                            <td className="px-3 py-2">
                              <div className="flex justify-end gap-0.5">
                                <Button variant="ghost" size="icon-xs" aria-label="Move up" disabled={i === 0 || reordering} onClick={() => void move(i, -1)}>
                                  <ArrowUp />
                                </Button>
                                <Button variant="ghost" size="icon-xs" aria-label="Move down" disabled={i === stops.length - 1 || reordering} onClick={() => void move(i, 1)}>
                                  <ArrowDown />
                                </Button>
                                <Button variant="ghost" size="icon-xs" aria-label="Edit stop" onClick={() => setStopForm({ open: true, stop: s })}>
                                  <Pencil />
                                </Button>
                                <Button variant="ghost" size="icon-xs" aria-label="Remove stop" onClick={() => setStopToRemove(s)}>
                                  <Trash2 className="text-destructive" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <div className="h-72 overflow-hidden rounded-lg border">
                      <FleetMap stops={mapStops} connectStops />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Dashed line joins stops in sequence for illustration only. It is not road geometry.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Trips on this route</h3>
              {trips.status !== "succeeded" ? (
                <p className="text-sm text-muted-foreground">Trip data is not available.</p>
              ) : routeTrips.length === 0 ? (
                <p className="text-sm text-muted-foreground">No trips scheduled for this route.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {routeTrips.slice(0, 6).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span>
                        Bus {t.busNumber} · {t.driverName}
                        <span className="block text-xs text-muted-foreground">{formatDateTime(t.scheduledStartTime)}</span>
                      </span>
                      <StatusBadge value={t.status} label={humanize(t.status)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      {route && <StopFormModal open={stopForm.open} routeId={route.id} stop={stopForm.stop} existing={stops} onClose={() => setStopForm({ open: false, stop: null })} />}

      <ConfirmDialog
        open={!!stopToRemove}
        destructive
        busy={submitting}
        title={`Remove stop “${stopToRemove?.stopName ?? ""}”?`}
        message="The stop is deactivated and removed from this route's sequence. Remaining stops keep their current order numbers."
        confirmLabel="Remove stop"
        onCancel={() => setStopToRemove(null)}
        onConfirm={() => {
          if (!route || !stopToRemove) return;
          void run(async () => {
            const r = await dispatch(deactivateStop({ routeId: route.id, stopId: stopToRemove.id }));
            if (deactivateStop.fulfilled.match(r)) {
              dispatch(pushToast("success", "Stop removed."));
              setStopToRemove(null);
            } else dispatch(pushToast("error", r.payload ?? "Could not remove the stop."));
          });
        }}
      />
    </>
  );
}
