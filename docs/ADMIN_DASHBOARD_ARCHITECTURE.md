# Admin Dashboard Architecture

## Layout of `app/`
```
routes.ts                    route table (login + AdminLayout children)
root.tsx                     Redux Provider, theme bootstrap, error boundary
layouts/AdminLayout.tsx      client-side auth guard + shell (Sidebar, Header, Toaster)
features/<module>/pages|components
components/common|layout|maps|charts|ui
services/api/*.api.ts        one file per backend resource
services/tracking/trackingSocket.ts   STOMP client wrapper
store/slices/*               Redux Toolkit slices; store/index.ts root reducer
hooks/ lib/ constants/ types/
```

## Authentication
- Login: `POST /auth/otp/email/send` then `/auth/otp/email/verify`. The response carries the role; non-ADMIN responses are rejected before any token is stored.
- Tokens are kept in `localStorage` (`lib/tokenStorage.ts`), **never in Redux**. Redux holds only the user profile and a status (`idle | checking | authenticated | unauthenticated`). The backend returns tokens in the JSON body, so httpOnly cookies are not possible without backend changes; localStorage is exposed to XSS, which is the accepted trade-off of the existing design.
- Session restore (`restoreSession`): `GET /users/me`, requires `role === ADMIN && active`. Tokens are discarded only on an HTTP rejection, not on a network failure.
- **Expired JWTs produce 403, not 401.** The backend has no authentication entry point, so an invalid token reaches Spring Security as anonymous. `services/api/client.ts` therefore (1) refreshes proactively when the token expires within 30 s (reads only the `exp` claim), and (2) on 401, or on 403 when the local token is expired, refreshes once and retries. A 403 on a valid token is surfaced as a permission error.
- Refresh is single-flight (`POST /auth/refresh`, rotated refresh token stored). Failure clears storage and dispatches `loggedOut("expired")`, which resets every slice and redirects to `/login`.
- Route guard: `AdminLayout` renders a spinner until the session is verified, then redirects to `/login` if unauthenticated. This only hides the UI; the backend remains the authority (`/api/v1/admin/**`, `/buses` writes, `/users` are ADMIN-only in `SecurityConfig`).

## State management
Entity slices (`buses`, `drivers`, `users`, `routes` with `stopsByRoute`, `trips`) share one shape: `items`, `status`, `error`, `fetchedAt`. Thunks pass an AbortSignal to Axios. After a successful mutation the returned entity is upserted (or removed for soft deletes) so tables update without a refetch. Pages load once while `status === "idle"` and never auto-retry a failure.

The backend list endpoints return plain arrays, **not pages**, so search, sort, filter and pagination are client-side (`hooks/useTableState.ts`). Lists only contain active (non-deleted) records.

## Live tracking
- Endpoint `/ws` is a plain STOMP-over-WebSocket endpoint (no SockJS), so `brokerURL` is used, with `Authorization: Bearer` in the CONNECT headers (refreshed in `beforeConnect`).
- Topic `/topic/trips/{tripId}/location`, payload `TripLocationWebSocketMessage` (`speed` in km/h, confirmed against the mobile client which converts m/s to km/h before sending).
- The backend authorises a SUBSCRIBE only for **active** trips; a rejected subscribe closes the socket. The client therefore subscribes only to `IN_PROGRESS` active trips, keeps one subscription per trip (a `Map`), re-syncs every 30 s and after any broker error, and clears its desired set on STOMP errors to avoid reconnect loops.
- Snapshot recovery: `GET /admin/trips` carries the last stored coordinates; they seed the map until a live message replaces them. There is no admin-readable per-trip location endpoint (passenger tracking endpoints are `PASSENGER`-only).
- Freshness: WebSocket fixes are aged by the browser clock at receipt; snapshots by the server timestamp. 30 s = live (mirrors `routesync.tracking.location-freshness-seconds`), up to 120 s = stale, beyond = signal lost.
- Map: `components/maps/FleetMap.tsx` creates the Leaflet map once and mutates markers in place; Leaflet is imported dynamically because the app is server-rendered.

## Timestamps
The backend serialises `LocalDateTime` without a zone. The browser parses it as local time, which is correct only if browser and server share a timezone.

## Security notes
No tokens, OTPs or password data are rendered or logged. Passenger data is limited to fields returned by `GET /users`. `dangerouslySetInnerHTML` is used only for a static theme bootstrap string; map markers are built with DOM APIs, not HTML strings.
