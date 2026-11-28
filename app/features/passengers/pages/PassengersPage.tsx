import { Eye, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, FilterSelect, SearchBox, Toolbar, type Column } from "~/components/common/DataTable";
import { Modal } from "~/components/common/Modal";
import { Card, DetailList, PageHeader } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { Button } from "~/components/ui/button";
import { useLoadOnMount } from "~/hooks/useLoadOnMount";
import { useTableState } from "~/hooks/useTableState";
import { formatDateTime } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { fetchUsers } from "~/store/slices/userSlice";
import type { UserResponse } from "~/types/user";

export function meta() {
  return [{ title: "Passengers · RouteSync Admin" }];
}

/**
 * Read-only by design. GET /users returns safe profile fields only (no hashes,
 * OTPs or tokens). The backend has no per-passenger trip or booking endpoint,
 * so no trip data is shown here.
 */
export default function PassengersPage() {
  const dispatch = useAppDispatch();
  const users = useAppSelector((s) => s.users);
  useLoadOnMount(users.status, () => dispatch(fetchUsers()));

  const [statusFilter, setStatusFilter] = useState("");
  const [detail, setDetail] = useState<UserResponse | null>(null);

  const passengers = useMemo(() => users.items.filter((u) => u.role === "PASSENGER"), [users.items]);
  const rows = useMemo(
    () => (statusFilter ? passengers.filter((p) => (statusFilter === "ACTIVE" ? p.active : !p.active)) : passengers),
    [passengers, statusFilter],
  );

  const table = useTableState<UserResponse>({
    rows,
    searchFields: (p) => [p.fullName, p.email, p.phoneNumber],
    sorters: {
      name: (p) => p.fullName,
      registered: (p) => p.createdAt,
      status: (p) => (p.active ? "A" : "B"),
    },
    defaultSort: "registered",
    defaultDirection: "desc",
  });

  const columns: Column<UserResponse>[] = [
    {
      key: "name",
      header: "Passenger",
      sortable: true,
      cell: (p) => (
        <div>
          <p className="font-medium">{p.fullName}</p>
          <p className="text-xs text-muted-foreground">{p.email ?? "—"}</p>
        </div>
      ),
    },
    { key: "phone", header: "Phone", cell: (p) => p.phoneNumber ?? "—" },
    { key: "provider", header: "Sign-in", cell: (p) => (p.authProvider === "GOOGLE" ? "Google" : "One-time code") },
    {
      key: "status",
      header: "Account",
      sortable: true,
      cell: (p) => <StatusBadge value={p.active ? "ACTIVE" : "INACTIVE"} />,
    },
    { key: "registered", header: "Registered", sortable: true, cell: (p) => formatDateTime(p.createdAt) },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (p) => (
        <Button variant="ghost" size="icon-sm" aria-label={`View ${p.fullName}`} onClick={(e) => { e.stopPropagation(); setDetail(p); }}>
          <Eye className="size-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Passengers"
        description={`${passengers.length} registered passenger account(s). Profile data is read-only.`}
        actions={
          <Button variant="outline" onClick={() => dispatch(fetchUsers())} disabled={users.status === "loading"}>
            <RefreshCw className={`size-4 ${users.status === "loading" ? "animate-spin" : ""}`} /> Refresh
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <Toolbar>
          <SearchBox value={table.search} onChange={table.setSearch} placeholder="Search name, email or phone…" />
          <FilterSelect
            label="Account"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              table.resetPage();
            }}
            options={[
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ]}
          />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(p) => p.id}
          loading={users.status === "loading" || users.status === "idle"}
          error={users.status === "failed" ? users.error : null}
          onRetry={() => dispatch(fetchUsers())}
          emptyTitle="No passengers yet"
          emptyDescription="Passengers appear here after they register in the mobile app."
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

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.fullName ?? ""} description="Passenger profile">
        {detail && (
          <DetailList
            items={[
              ["Account", <StatusBadge key="a" value={detail.active ? "ACTIVE" : "INACTIVE"} />],
              ["Email", detail.email],
              ["Phone", detail.phoneNumber],
              ["Sign-in method", detail.authProvider === "GOOGLE" ? "Google" : "One-time code"],
              ["Registered", formatDateTime(detail.createdAt)],
              ["Last updated", formatDateTime(detail.updatedAt)],
            ]}
          />
        )}
      </Modal>
    </div>
  );
}
