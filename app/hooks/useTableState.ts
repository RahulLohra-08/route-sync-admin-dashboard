import { useMemo, useState } from "react";

export type SortDirection = "asc" | "desc";

export interface TableOptions<T> {
  rows: T[];
  searchFields: (row: T) => Array<string | number | null | undefined>;
  sorters: Record<string, (row: T) => string | number | null | undefined>;
  defaultSort: string;
  defaultDirection?: SortDirection;
  pageSize?: number;
  /** Values the search/sort callbacks read (e.g. a lookup map) so results recompute when they load. */
  extraDeps?: unknown[];
}

/**
 * Client-side search/sort/paginate. The backend list endpoints return plain
 * arrays (no server-side paging/filtering), so this is done in the browser.
 */
export function useTableState<T>({
  rows,
  searchFields,
  sorters,
  defaultSort,
  defaultDirection = "asc",
  pageSize = 10,
  extraDeps = [],
}: TableOptions<T>) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState(defaultSort);
  const [direction, setDirection] = useState<SortDirection>(defaultDirection);
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = term
      ? rows.filter((row) =>
          searchFields(row).some((v) => v !== null && v !== undefined && String(v).toLowerCase().includes(term)),
        )
      : rows;
    const getter = sorters[sortKey];
    if (!getter) return filtered;
    const factor = direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * factor;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * factor;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search, sortKey, direction, ...extraDeps]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    search,
    setSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
    sortKey,
    direction,
    toggleSort: (key: string) => {
      if (key === sortKey) setDirection((d) => (d === "asc" ? "desc" : "asc"));
      else {
        setSortKey(key);
        setDirection("asc");
      }
      setPage(1);
    },
    page: safePage,
    setPage,
    pageCount,
    pageSize,
    total: sorted.length,
    pageRows,
    resetPage: () => setPage(1),
  };
}
