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
import { driverName, licenseState } from "~/lib/driverView";
import { formatDate, formatDateTime, humanize } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { deactivateDriver, fetchDrivers } from "~/store/slices/driverSlice";
import { pushToast } from "~/store/slices/toastSlice";
import { fetchTrips } from "~/store/slices/tripSlice";
import { fetchUsers } from "~/store/slices/userSlice";
import { DRIVER_STATUSES, type Driver } from "~/types/drivers";
import type { Trip } from "~/types/trip";
import { DriverFormModal } from "../components/DriverFormModal";

export function meta() {
  return [{ title: "Drivers · RouteSync Admin" }];
}

const OPEN_STATUSES = ["SCHEDULED", "BOARDING", "IN_PROGRESS"];

function LicenseCell({ expiry }: { expiry: string }) {
  const state = licenseState(expiry);
  return (
    <div>
      <p className="text-sm">{formatDate(expiry)}</p>
      {state === "expired" && <StatusBadge value="EXPIRED" tone="red" />}
      {state === "expiring" && <StatusBadge value="EXPIRING" tone="amber" label="Expires within 30 days" />}
    </div>
  );
}

export default function DriversPage() {
  const dispatch = useAppDispatch();
  const drivers = useAppSelector((s) => s.drivers);
  const users = useAppSelector((s) => s.users);
  const trips = useAppSelector((s) => s.trips);
  useLoadOnMount(drivers.status, () => dispatch(fetchDrivers()));
  useLoadOnMount(users.status, () => dispatch(fetchUsers()));
  useLoadOnMount(trips.status, () => dispatch(fetchTrips()));

  const userMap = useMemo(() => new Map(users.items.map((u) => [u.id, u])), [users.items]);
  const tripsByDriver = useMemo(() => {
    const map = new Map<string, Trip[]>();
    for (const t of trips.items) map.set(t.driverId, [...(map.get(t.driverId) ?? []), t]);
    return map;
  }, [trips.items]);

  const [statusFilter, setStatusFilter] = useState("");
  const [formDriver, setFormDriver] = useState<Driver | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<Driver | null>(null);
  const [toDeactivate, setToDeactivate] = useState<Driver | null>(null);
  const { submitting, run } = useSubmitGuard();

  const rows = useMemo(() => (statusFilter ? drivers.items.filter((d) => d.status === statusFilter) : drivers.items), [drivers.items, statusFilter]);

  const table = useTableState<Driver>({
    rows,
    searchFields: (d) => {
      const u = userMap.get(d.userId);
      return [u?.fullName, u?.email, u?.phoneNumber, d.employeeCode, d.licenseNumber];
    },
    sorters: {
      name: (d) => driverName(d, userMap),
      code: (d) => d.employeeCode,
      expiry: (d) => d.licenseExpiryDate,
      status: (d) => d.status,
    },
    defaultSort: "name",
    extraDeps: [userMap],
  });

  const openTrips = (id: string) => (tripsByDriver.get(id) ?? []).filter((t) => OPEN_STATUSES.includes(t.status));
  const blocking = toDeactivate ? openTrips(toDeactivate.id) : [];
  const tripsUnavailable = trips.status !== "succeeded";
  const loading = drivers.status === "loading" || drivers.status === "idle";

  const columns: Column<Driver>[] = [
    {
      key: "name",
      header: "Driver",
      sortable: true,
      cell: (d) => {
        const u = userMap.get(d.userId);
        return (
          <div>
            <p className="font-medium">{u?.fullName ?? "—"}</p>
            <p className="text-xs text-muted-foreground">{u?.email ?? u?.phoneNumber ?? ""}</p>
          </div>
        );
      },
    },
    { key: "code", header: "Employee code", sortable: true, cell: (d) => d.employeeCode },
    { key: "licenseNumber", header: "Licence", cell: (d) => d.licenseNumber },
    { key: "expiry", header: "Licence expiry", sortable: true, cell: (d) => <LicenseCell expiry={d.licenseExpiryDate} /> },
    { key: "status", header: "Status", sortable: true, cell: (d) => <StatusBadge value={d.status} /> },
    {
      key: "trips",
      header: "Open trips",
      cell: (d) => (trips.status === "succeeded" ? openTrips(d.id).length : "—"),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (d) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon-sm" aria-label="View driver" onClick={() => setDetail(d)}>
            <Eye className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Edit driver"
            onClick={() => {
              setFormDriver(d);
              setFormOpen(true);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Deactivate driver" onClick={() => setToDeactivate(d)}>
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  const detailUser = detail ? userMap.get(detail.userId) : undefined;
  const history = detail ? [...(tripsByDriver.get(detail.id) ?? [])].sort((a, b) => b.scheduledStartTime.localeCompare(a.scheduledStartTime)) : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Drivers"
        description="Driver profiles linked to user accounts. Names come from the user directory; only active profiles are listed."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                void dispatch(fetchDrivers());
                void dispatch(fetchUsers());
              }}
              disabled={drivers.status === "loading"}
            >
              <RefreshCw className={`size-4 ${drivers.status === "loading" ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <Button
              onClick={() => {
                setFormDriver(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Add driver
            </Button>
          </>
        }
      />

      <Card bodyClassName="p-0">
        <Toolbar>
          <SearchBox value={table.search} onChange={table.setSearch} placeholder="Search name, email, code, licence…" />
          <FilterSelect
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              table.resetPage();
            }}
            options={DRIVER_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
          />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(d) => d.id}
          loading={loading}
          error={drivers.status === "failed" ? drivers.error : null}
          onRetry={() => dispatch(fetchDrivers())}
          emptyTitle="No drivers yet"
          emptyDescription="Create a driver profile for a user with the DRIVER role."
          filtered={!!table.search || !!statusFilter}
          sortKey={table.sortKey}
          direction={table.direction}
          onSort={table.toggleSort}
          page={table.page}
          pageCount={table.pageCount}
          total={table.total}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          onRowClick={setDetail}
        />
      </Card>

      <DriverFormModal open={formOpen} driver={formDriver} onClose={() => setFormOpen(false)} />

      <Modal open={!!detail} onClose={() => setDetail(null)} size="lg" title={detailUser?.fullName ?? "Driver"} description={detail ? `Employee ${detail.employeeCode}` : undefined}>
        {detail && (
          <div className="space-y-5">
            <DetailList
              items={[
                ["Status", <StatusBadge key="s" value={detail.status} />],
                ["Email", detailUser?.email],
                ["Phone", detailUser?.phoneNumber],
                ["Licence number", detail.licenseNumber],
                ["Licence expiry", <LicenseCell key="l" expiry={detail.licenseExpiryDate} />],
                ["Account active", detailUser ? (detailUser.active ? "Yes" : "No") : "—"],
                ["Profile created", formatDateTime(detail.createdAt)],
                ["Profile updated", formatDateTime(detail.updatedAt)],
              ]}
            />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Trip history ({history.length})</h3>
              {trips.status !== "succeeded" ? (
                <p className="text-sm text-muted-foreground">Trip data is not available.</p>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No trips assigned.</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {history.slice(0, 10).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium">{t.routeCode}</span> · Bus {t.busNumber}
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
        open={!!toDeactivate}
        destructive
        busy={submitting}
        title="Deactivate driver?"
        confirmLabel={blocking.length || tripsUnavailable ? "Unavailable" : "Deactivate"}
        onCancel={() => setToDeactivate(null)}
        onConfirm={() => {
          if (!toDeactivate || blocking.length > 0 || tripsUnavailable) return;
          void run(async () => {
            const result = await dispatch(deactivateDriver(toDeactivate.id));
            if (deactivateDriver.fulfilled.match(result)) {
              dispatch(pushToast("success", "Driver deactivated."));
              setToDeactivate(null);
            } else dispatch(pushToast("error", result.payload ?? "Could not deactivate the driver."));
          });
        }}
        message={
          tripsUnavailable
            ? "Trip data could not be loaded, so open assignments cannot be checked. Refresh and try again."
            : blocking.length > 0
              ? `This driver has ${blocking.length} open trip(s). Reassign or cancel them first.`
              : "The driver profile is soft-deleted and set to Off duty. It can no longer be assigned to trips."
        }
      />
    </div>
  );
}
