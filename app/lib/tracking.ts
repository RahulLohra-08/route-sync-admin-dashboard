import { LOCATION_FRESH_SECONDS, LOCATION_LOST_SECONDS } from "~/constants/tracking";
import { parseServerDate } from "~/lib/format";
import type { LiveLocation } from "~/types/tracking";

export type Freshness = "live" | "stale" | "lost" | "unknown";

/**
 * Age of the latest fix in seconds. Websocket updates are aged by the client
 * clock at receipt (immune to server/browser timezone differences); REST
 * snapshots fall back to the server timestamp.
 */
export function locationAgeSeconds(loc: LiveLocation, now: number): number | null {
  if (loc.receivedAt !== null) return Math.max(0, (now - loc.receivedAt) / 1000);
  const recorded = parseServerDate(loc.recordedAt);
  return recorded ? Math.max(0, (now - recorded.getTime()) / 1000) : null;
}

export function freshnessOf(age: number | null): Freshness {
  if (age === null) return "unknown";
  if (age <= LOCATION_FRESH_SECONDS) return "live";
  if (age <= LOCATION_LOST_SECONDS) return "stale";
  return "lost";
}
