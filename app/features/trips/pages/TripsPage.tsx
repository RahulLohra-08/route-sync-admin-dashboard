import { Eye, Plus, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, FilterSelect, SearchBox, Toolbar, type Column } from "~/components/common/DataTable";
import { Card, PageHeader } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { Button } from "~/components/ui/button";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { useTableState } from "~/hooks/useTableState";
import { cn } from "~/lib/utils";
import { formatDateTime } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { fetchBuses } from "~/store/slices/busSlice";
import { fetchDrivers } from "~/store/slices/driverSlice";
import { fetchRoutes } from "~/store/slices/routeSlice";
import { fetchTrips } from "~/store/slices/tripSlice";
import { fetchUsers } from "~/store/slices/userSlice";
import type { Trip } from "~/types/trip";
import { TripDetailModal } from "../components/TripDetailModal";
import { TripFormModal } from "../components/TripFormModal";

export function meta() {
  return [{ title: "Trips · RouteSync Admin" }];
}

const TABS: Array<{ key: string; label: string; match: (t: Trip) => boolean }> = [
  { key: "all", label: "All", match: () => true },
  { key: "scheduled", label: "Scheduled", match: (t) => t.status === "SCHEDULED" || t.status === "BOARDING" },
  { key: "active", label: "Active", match: (t) => t.status === "IN_PROGRESS" },
  { key: "completed", label: "Completed", match: (t) => t.status === "COMPLETED" },
  { key: "cancelled", label: "Cancelled", match: (t) => t.status === "CANCELLED" },
];

export default function TripsPage() {
  const dispatch = useAppDispatch();
  const trips = useAppSelector((s) => s.trips);
  const routes = useAppSelector((s) => s.routes);
  const buses = useAppSelector((s) => s.buses);
  const drivers = useAppSelector((s) => s.drivers);
  const users = useAppSelector((s) => s.users);
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));
  useLoadOnMount(routes.status, () => dispatch(fetchRoutes()));
  useLoadOnMount(buses.status, () => dispatch(fetchBuses()));
  useLoadOnMount(drivers.status, () => dispatch(fetchDrivers()));
  useLoadOnMount(users.status, () => dispatch(fetchUsers()));

  const [tab, setTab] = useState("all");
  const [routeFilter, setRouteFilter] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [formTrip, setFormTrip] = useState<Trip | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, trips.items.filter(t.match).length])), [trips.items]);
  const detail = useMemo(() => trips.items.find((t) => t.id === detailId) ?? null, [trips.items, detailId]);
  const rows = useMemo(() => {
    const matcher = TABS.find((t) => t.key === tab)?.match ?? (() => true);
    return trips.items.filter((t) => matcher(t) && (!routeFilter || t.routeId === routeFilter));
  }, [trips.items, tab, routeFilter]);

  const table = useTableState<Trip>({
    rows,
    searchFields: (t) => [t.routeCode, t.routeName, t.busNumber, t.registrationNumber, t.driverName, t.employeeCode, t.id],
    sorters: {
      start: (t) => t.scheduledStartTime,
      route: (t) => t.routeCode,
      bus: (t) => t.busNumber,
      driver: (t) => t.driverName,
      status: (t) => t.status,
    },
    defaultSort: "start",
    defaultDirection: "desc",
  });

  const resourcesReady = routes.status === "succeeded" && buses.status === "succeeded" && drivers.status === "succeeded";
  const loading = trips.status === "loading" || trips.status === "idle";

  const columns: Column<Trip>[] = [
    {
      key: "route",
      header: "Route",
      sortable: true,
      cell: (t) => (
        <div>
          <p className="font-medium">{t.routeCode}</p>
          <p className="text-xs text-muted-foreground">{t.routeName}</p>
        </div>
      ),
    },
    {
      key: "bus",
      header: "Bus",
      sortable: true,
      cell: (t) => (
        <div>
          <p>{t.busNumber}</p>
          <p className="text-xs text-muted-foreground">{t.registrationNumber}</p>
        </div>
      ),
    },
    { key: "driver", header: "Driver", sortable: true, cell: (t) => t.driverName },
    { key: "start", header: "Scheduled", sortable: true, cell: (t) => formatDateTime(t.scheduledStartTime) },
    { key: "status", header: "Status", sortable: true, cell: (t) => <StatusBadge value={t.status} /> },
    { key: "occupancy", header: "Occupancy", cell: (t) => `${t.currentOccupancy}/${t.totalSeats}` },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (t) => (
        <Button variant="ghost" size="icon-sm" aria-label="View trip" onClick={(e) => { e.stopPropagation(); setDetailId(t.id); }}>
          <Eye className="size-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trips"
        description="Schedule trips and manage their lifecycle. The backend enforces status transitions and bus/driver availability."
        actions={
          <>
            <Button variant="outline" onClick={() => dispatch(fetchTrips())} disabled={trips.status === "loading"}>
              <RefreshCw className={`size-4 ${trips.status === "loading" ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              disabled={!resourcesReady}
              title={resourcesReady ? undefined : "Waiting for routes, buses and drivers to load"}
              onClick={() => {
                setFormTrip(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Schedule trip
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Trip status">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => {
              setTab(t.key);
              table.resetPage();
            }}
            className={cn(
              "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
              tab === t.key ? "border-primary bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {t.label} <span className="ml-1 tabular-nums opacity-70">{trips.status === "succeeded" ? counts[t.key] : "–"}</span>
          </button>
        ))}
      </div>

      <Card bodyClassName="p-0">
        <Toolbar>
          <SearchBox value={table.search} onChange={table.setSearch} placeholder="Search route, bus, driver, trip ID…" />
          <FilterSelect
            label="Route"
            value={routeFilter}
            onChange={(v) => {
              setRouteFilter(v);
              table.resetPage();
            }}
            options={routes.items.map((r) => ({ value: r.id, label: r.routeCode }))}
          />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(t) => t.id}
          loading={loading}
          error={trips.status === "failed" ? trips.error : null}
          onRetry={() => dispatch(fetchTrips())}
          emptyTitle="No trips yet"
          emptyDescription="Schedule a trip by assigning a route, bus and driver."
          filtered={!!table.search || !!routeFilter || tab !== "all"}
          sortKey={table.sortKey}
          direction={table.direction}
          onSort={table.toggleSort}
          page={table.page}
          pageCount={table.pageCount}
          total={table.total}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          onRowClick={(t) => setDetailId(t.id)}
        />
      </Card>

      <TripFormModal open={formOpen} trip={formTrip} onClose={() => setFormOpen(false)} />
      <TripDetailModal
        trip={detail}
        onClose={() => setDetailId(null)}
        onEdit={(t) => {
          setFormTrip(t);
          setFormOpen(true);
        }}
      />
    </div>
  );
}
