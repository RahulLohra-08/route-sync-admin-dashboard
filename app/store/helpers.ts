import type { LoadStatus } from "~/types/common";

export interface ListState<T> {
  items: T[];
  status: LoadStatus;
  error: string | null;
  /** epoch ms of the last successful fetch */
  fetchedAt: number | null;
}

export const initialList = <T,>(): ListState<T> => ({
  items: [],
  status: "idle",
  error: null,
  fetchedAt: null,
});

export function upsert<T extends { id: string }>(items: T[], item: T) {
  const index = items.findIndex((x) => x.id === item.id);
  if (index >= 0) items[index] = item;
  else items.unshift(item);
}

export function removeById<T extends { id: string }>(items: T[], id: string) {
  const index = items.findIndex((x) => x.id === id);
  if (index >= 0) items.splice(index, 1);
}

export type ThunkConfig = { rejectValue: string };
