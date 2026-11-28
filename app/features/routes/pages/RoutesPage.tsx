import { Eye, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog } from "~/components/common/ConfirmDialog";
import { DataTable, FilterSelect, SearchBox, Toolbar, type Column } from "~/components/common/DataTable";
import { Card, PageHeader } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { useTableState } from "~/hooks/useTableState";
import { formatDuration, humanize } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { deactivateRoute, fetchRoutes } from "~/store/slices/routeSlice";
import { pushToast } from "~/store/slices/toastSlice";
import { fetchTrips } from "~/store/slices/tripSlice";
import { ROUTE_STATUSES, type BusRoute } from "~/types/route";
import { RouteDetailModal } from "../components/RouteDetailModal";
import { RouteFormModal } from "../components/RouteFormModal";

export function meta() {
  return [{ title: "Routes & Stops · RouteSync Admin" }];
}

const OPEN_STATUSES = ["SCHEDULED", "BOARDING", "IN_PROGRESS"];

export default function RoutesPage() {
  const dispatch = useAppDispatch();
  const routes = useAppSelector((s) => s.routes);
  const trips = useAppSelector((s) => s.trips);
  useLoadOnMount(routes.status, () => dispatch(fetchRoutes()));
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));

  const [statusFilter, setStatusFilter] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [formRoute, setFormRoute] = useState<BusRoute | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDeactivate, setToDeactivate] = useState<BusRoute | null>(null);
  const { submitting, run } = useSubmitGuard();

  const detailRoute = useMemo(() => routes.items.find((r) => r.id === detailId) ?? null, [routes.items, detailId]);
  const tripCount = useMemo(() => {
    const map = new Map<string, { total: number; open: number }>();
    for (const t of trips.items) {
      const c = map.get(t.routeId) ?? { total: 0, open: 0 };
      c.total += 1;
      if (OPEN_STATUSES.includes(t.status)) c.open += 1;
      map.set(t.routeId, c);
    }
    return map;
  }, [trips.items]);

  const rows = useMemo(() => (statusFilter ? routes.items.filter((r) => r.status === statusFilter) : routes.items), [routes.items, statusFilter]);
  const table = useTableState<BusRoute>({
    rows,
    searchFields: (r) => [r.routeCode, r.routeName, r.startLocation, r.endLocation],
    sorters: {
      code: (r) => r.routeCode,
      name: (r) => r.routeName,
      distance: (r) => r.distanceKm,
      duration: (r) => r.estimatedDurationMinutes,
      status: (r) => r.status,
    },
    defaultSort: "code",
  });

  const openCount = toDeactivate ? (tripCount.get(toDeactivate.id)?.open ?? 0) : 0;
  const tripsUnavailable = trips.status !== "succeeded";

  const columns: Column<BusRoute>[] = [
    { key: "code", header: "Code", sortable: true, cell: (r) => <span className="font-medium">{r.routeCode}</span> },
    {
      key: "name",
      header: "Route",
      sortable: true,
      cell: (r) => (
        <div>
          <p className="font-medium">{r.routeName}</p>
          <p className="text-xs text-muted-foreground">
            {r.startLocation} → {r.endLocation}
          </p>
        </div>
      ),
    },
    { key: "distance", header: "Distance", sortable: true, cell: (r) => `${r.distanceKm} km` },
    { key: "duration", header: "Duration", sortable: true, cell: (r) => formatDuration(r.estimatedDurationMinutes) },
    { key: "status", header: "Status", sortable: true, cell: (r) => <StatusBadge value={r.status} /> },
    { key: "trips", header: "Trips", cell: (r) => (trips.status === "succeeded" ? (tripCount.get(r.id)?.total ?? 0) : "—") },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (r) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon-sm" aria-label={`View ${r.routeCode}`} onClick={() => setDetailId(r.id)}>
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${r.routeCode}`}
            onClick={() => {
              setFormRoute(r);
              setFormOpen(true);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Deactivate ${r.routeCode}`} onClick={() => setToDeactivate(r)}>
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Routes & Stops"
        description="Define routes and their ordered stops. Only active routes are listed by the backend."
        actions={
          <>
            <Button variant="outline" onClick={() => dispatch(fetchRoutes())} disabled={routes.status === "loading"}>
              <RefreshCw className={`size-4 ${routes.status === "loading" ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              onClick={() => {
                setFormRoute(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Add route
            </Button>
          </>
        }
      />

      <Card bodyClassName="p-0">
        <Toolbar>
          <SearchBox value={table.search} onChange={table.setSearch} placeholder="Search code, name, location…" />
          <FilterSelect
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              table.resetPage();
            }}
            options={ROUTE_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
          />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(r) => r.id}
          loading={routes.status === "loading" || routes.status === "idle"}
          error={routes.status === "failed" ? routes.error : null}
          onRetry={() => dispatch(fetchRoutes())}
          emptyTitle="No routes yet"
          emptyDescription="Create a route, then add its stops."
          filtered={!!table.search || !!statusFilter}
          sortKey={table.sortKey}
          direction={table.direction}
          onSort={table.toggleSort}
          page={table.page}
          pageCount={table.pageCount}
          total={table.total}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          onRowClick={(r) => setDetailId(r.id)}
        />
      </Card>

      <RouteFormModal open={formOpen} route={formRoute} onClose={() => setFormOpen(false)} />
      <RouteDetailModal
        route={detailRoute}
        onClose={() => setDetailId(null)}
        onEdit={(r) => {
          setFormRoute(r);
          setFormOpen(true);
        }}
      />

      <ConfirmDialog
        open={!!toDeactivate}
        destructive
        busy={submitting}
        title={`Deactivate route ${toDeactivate?.routeCode ?? ""}?`}
        confirmLabel={openCount || tripsUnavailable ? "Unavailable" : "Deactivate"}
        onCancel={() => setToDeactivate(null)}
        onConfirm={() => {
          if (!toDeactivate || openCount > 0 || tripsUnavailable) return;
          void run(async () => {
            const r = await dispatch(deactivateRoute(toDeactivate.id));
            if (deactivateRoute.fulfilled.match(r)) {
              dispatch(pushToast("success", `Route ${toDeactivate.routeCode} deactivated.`));
              setToDeactivate(null);
            } else dispatch(pushToast("error", r.payload ?? "Could not deactivate the route."));
          });
        }}
        message={
          tripsUnavailable
            ? "Trip data could not be loaded, so open trips cannot be checked. Refresh and try again."
            : openCount > 0
              ? `${openCount} open trip(s) use this route. Cancel or reassign them first.`
              : "The route is hidden from the active list and cannot be used for new trips."
        }
      />
    </div>
  );
}
