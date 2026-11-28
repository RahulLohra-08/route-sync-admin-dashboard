# RouteSync Admin Dashboard

Operations console for the RouteSync public-transport platform: fleet, drivers, routes and stops, trips, passengers and live bus tracking. It talks to the existing Spring Boot backend (`route-sync-backend`) and does not modify it.

> **Status:** the code was written and statically reviewed, but it has **not been installed, built or run against the backend** (the authoring environment had no network access). See `docs/TESTING_REPORT.md` for exactly what was and was not verified.

## Stack
React 19 · React Router v8 (framework mode, SSR enabled) · Redux Toolkit · Tailwind CSS v4 · shadcn/base-ui primitives · Recharts · Leaflet (loaded client-side only) · Axios · `@stomp/stompjs` (native WebSocket).

## Requirements
- **Node.js >= 22.22.0.** `@react-router/*` 8.x declares `node >=22.22.0`, so the Node 20.20.2 warning is a genuine engine mismatch. Upgrade the runtime (`.nvmrc` pins 22); no dependency downgrade is needed. The Dockerfile already uses Node 24.
- The backend running with a CORS origin that includes the dev server (backend allows `http://localhost:3000` and `http://localhost:5173`).

## Setup
```bash
cp .env.example .env     # adjust the API address if needed
npm ci
npm run dev              # http://localhost:5173
npm run typecheck        # react-router typegen + tsc
npm run build && npm start
```

### Environment variables
| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | REST base URL |
| `VITE_WS_URL` | derived from the API URL (`ws://host:port/ws`) | STOMP endpoint |

## Signing in
Only email one-time-code login is exposed in this console (`/auth/otp/email/*`). The account must have role `ADMIN`; other roles are rejected client-side and by the backend.

## Modules
| Route | Module |
|---|---|
| `/admin` | Overview: counts, charts, recent activity, derived alerts |
| `/admin/tracking` | Live map of in-progress trips over STOMP |
| `/admin/trips` | Schedule, edit, start/complete/cancel, remove trips |
| `/admin/buses` | Bus CRUD (soft delete) |
| `/admin/drivers` | Driver profile CRUD (soft delete) |
| `/admin/routes` | Routes, ordered stops, map |
| `/admin/passengers` | Read-only passenger directory |
| `/admin/alerts` | Alerts derived in the browser from current data |
| `/admin/analytics` | Trip activity, start punctuality, route usage |
| `/admin/ai` | Documentation of future AI extension points (nothing implemented) |
| `/admin/settings` | Profile, theme, connection info, sign out |

More detail: `docs/ADMIN_DASHBOARD_ARCHITECTURE.md`, `docs/ADMIN_FEATURE_STATUS.md`, `docs/IMPLEMENTATION_LOG.md`, `docs/TESTING_REPORT.md`.
