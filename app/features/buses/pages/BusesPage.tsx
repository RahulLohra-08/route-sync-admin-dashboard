import { Eye, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog } from "~/components/common/ConfirmDialog";
import { DataTable, FilterSelect, SearchBox, Toolbar, type Column } from "~/components/common/DataTable";
import { Modal } from "~/components/common/Modal";
import { Card, DetailList, PageHeader } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { useTableState } from "~/hooks/useTableState";
import { formatDateTime, humanize } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { deactivateBus, fetchBuses } from "~/store/slices/busSlice";
import { pushToast } from "~/store/slices/toastSlice";
import { fetchTrips } from "~/store/slices/tripSlice";
import { BUS_STATUSES, type Bus } from "~/types/bus";
import type { Trip } from "~/types/trip";
import { BusFormModal } from "../components/BusFormModal";

export function meta() {
  return [{ title: "Buses · RouteSync Admin" }];
}

const OPEN_STATUSES = ["SCHEDULED", "BOARDING", "IN_PROGRESS"];

export default function BusesPage() {
  const dispatch = useAppDispatch();
  const buses = useAppSelector((s) => s.buses);
  const trips = useAppSelector((s) => s.trips);
  useLoadOnMount(buses.status, () => dispatch(fetchBuses()));
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));

  const [statusFilter, setStatusFilter] = useState("");
  const [formBus, setFormBus] = useState<Bus | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detailBus, setDetailBus] = useState<Bus | null>(null);
  const [deleteBus, setDeleteBus] = useState<Bus | null>(null);
  const { submitting, run } = useSubmitGuard();

  const tripsByBus = useMemo(() => {
    const map = new Map<string, Trip[]>();
    for (const t of trips.items) map.set(t.busId, [...(map.get(t.busId) ?? []), t]);
    return map;
  }, [trips.items]);

  const currentTrip = (busId: string) =>
    (tripsByBus.get(busId) ?? [])
      .filter((t) => OPEN_STATUSES.includes(t.status))
      .sort((a, b) => (a.status === "IN_PROGRESS" ? -1 : b.status === "IN_PROGRESS" ? 1 : a.scheduledStartTime.localeCompare(b.scheduledStartTime)))[0];

  const rows = useMemo(
    () => (statusFilter ? buses.items.filter((b) => b.status === statusFilter) : buses.items),
    [buses.items, statusFilter],
  );

  const table = useTableState<Bus>({
    rows,
    searchFields: (b) => [b.busNumber, b.registrationNumber, b.model, b.manufacturer],
    sorters: {
      busNumber: (b) => b.busNumber,
      capacity: (b) => b.capacity,
      status: (b) => b.status,
      updated: (b) => b.lastLocationUpdate ?? "",
    },
    defaultSort: "busNumber",
  });

  const openDelete = (bus: Bus) => setDeleteBus(bus);
  const blockingTrips = deleteBus ? (tripsByBus.get(deleteBus.id) ?? []).filter((t) => OPEN_STATUSES.includes(t.status)) : [];
  const tripsUnavailable = trips.status !== "succeeded";

  const columns: Column<Bus>[] = [
    {
      key: "busNumber",
      header: "Bus",
      sortable: true,
      cell: (b) => (
        <div>
          <p className="font-medium">{b.busNumber}</p>
          <p className="text-xs text-muted-foreground">{b.registrationNumber}</p>
        </div>
      ),
    },
    { key: "type", header: "Type / Fuel", cell: (b) => `${humanize(b.busType)} · ${humanize(b.fuelType)}` },
    { key: "capacity", header: "Seats", sortable: true, cell: (b) => b.capacity },
    { key: "status", header: "Status", sortable: true, cell: (b) => <StatusBadge value={b.status} /> },
    {
      key: "assignment",
      header: "Current / next trip",
      cell: (b) => {
        const trip = currentTrip(b.id);
        if (trips.status !== "succeeded") return <span className="text-muted-foreground">—</span>;
        return trip ? (
          <div>
            <p className="text-sm">
              {trip.routeCode} · {trip.driverName}
            </p>
            <StatusBadge value={trip.status} />
          </div>
        ) : (
          <span className="text-muted-foreground">No open trip</span>
        );
      },
    },
    { key: "updated", header: "Last GPS", sortable: true, cell: (b) => formatDateTime(b.lastLocationUpdate) },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (b) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon-sm" aria-label={`View ${b.busNumber}`} onClick={() => setDetailBus(b)}>
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${b.busNumber}`}
            onClick={() => {
              setFormBus(b);
              setFormOpen(true);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Deactivate ${b.busNumber}`} onClick={() => openDelete(b)}>
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  const detailTrips = detailBus ? [...(tripsByBus.get(detailBus.id) ?? [])].sort((a, b) => b.scheduledStartTime.localeCompare(a.scheduledStartTime)) : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Buses"
        description="Fleet registry. Only active buses are listed by the backend; deactivated buses are hidden."
        actions={
          <>
            <Button variant="outline" onClick={() => dispatch(fetchBuses())} disabled={buses.status === "loading"}>
              <RefreshCw className={`size-4 ${buses.status === "loading" ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              onClick={() => {
                setFormBus(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Add bus
            </Button>
          </>
        }
      />

      <Card bodyClassName="p-0">
        <Toolbar>
          <SearchBox value={table.search} onChange={table.setSearch} placeholder="Search bus number, registration, model…" />
          <FilterSelect
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              table.resetPage();
            }}
            options={BUS_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
          />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(b) => b.id}
          loading={buses.status === "loading" || buses.status === "idle"}
          error={buses.status === "failed" ? buses.error : null}
          onRetry={() => dispatch(fetchBuses())}
          emptyTitle="No buses yet"
          emptyDescription="Add the first bus to start building the fleet."
          filtered={!!table.search || !!statusFilter}
          sortKey={table.sortKey}
          direction={table.direction}
          onSort={table.toggleSort}
          page={table.page}
          pageCount={table.pageCount}
          total={table.total}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          onRowClick={setDetailBus}
        />
      </Card>

      <BusFormModal open={formOpen} bus={formBus} onClose={() => setFormOpen(false)} />

      <Modal
        open={!!detailBus}
        onClose={() => setDetailBus(null)}
        title={detailBus ? `Bus ${detailBus.busNumber}` : ""}
        description={detailBus?.registrationNumber}
        size="lg"
      >
        {detailBus && (
          <div className="space-y-5">
            <DetailList
              items={[
                ["Status", <StatusBadge key="s" value={detailBus.status} />],
                ["Capacity", `${detailBus.capacity} seats`],
                ["Type", humanize(detailBus.busType)],
                ["Fuel", humanize(detailBus.fuelType)],
                ["Manufacturer", detailBus.manufacturer],
                ["Model", detailBus.model],
                ["Year", detailBus.yearOfManufacture],
                ["Last GPS update", formatDateTime(detailBus.lastLocationUpdate)],
                ["Created", formatDateTime(detailBus.createdAt)],
                ["Updated", formatDateTime(detailBus.updatedAt)],
              ]}
            />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Trips ({detailTrips.length})</h3>
              {trips.status !== "succeeded" ? (
                <p className="text-sm text-muted-foreground">Trip data is not available.</p>
              ) : detailTrips.length === 0 ? (
                <p className="text-sm text-muted-foreground">No trips assigned to this bus.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {detailTrips.slice(0, 8).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium">{t.routeCode}</span> · {t.driverName}
                        <span className="block text-xs text-muted-foreground">{formatDateTime(t.scheduledStartTime)}</span>
                      </span>
                      <StatusBadge value={t.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteBus}
        destructive
        busy={submitting}
        title={`Deactivate bus ${deleteBus?.busNumber ?? ""}?`}
        confirmLabel={blockingTrips.length || tripsUnavailable ? "Unavailable" : "Deactivate"}
        onCancel={() => setDeleteBus(null)}
        onConfirm={() => {
          if (!deleteBus || blockingTrips.length > 0 || tripsUnavailable) return;
          void run(async () => {
            const result = await dispatch(deactivateBus(deleteBus.id));
            if (deactivateBus.fulfilled.match(result)) {
              dispatch(pushToast("success", `Bus ${deleteBus.busNumber} deactivated.`));
              setDeleteBus(null);
            } else dispatch(pushToast("error", result.payload ?? "Could not deactivate the bus."));
          });
        }}
        message={
          tripsUnavailable ? (
            "Trip data could not be loaded, so it is not possible to confirm this bus has no open trips. Refresh and try again."
          ) : blockingTrips.length > 0 ? (
            `This bus is assigned to ${blockingTrips.length} open trip(s) (scheduled, boarding or in progress). Cancel or reassign them first.`
          ) : (
            "The bus will be hidden from the fleet list (soft delete). Completed and cancelled trips keep their history."
          )
        }
      />
    </div>
  );
}
