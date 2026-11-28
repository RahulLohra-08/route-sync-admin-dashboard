/**
 * Mirrors backend property `routesync.tracking.location-freshness-seconds` (30).
 * The frontend cannot read backend config, so keep these in sync manually.
 */
export const LOCATION_FRESH_SECONDS = 30;
/** Beyond this a bus is shown as having lost its GPS feed. */
export const LOCATION_LOST_SECONDS = 120;
export const TRACKING_REFRESH_MS = 30_000;
