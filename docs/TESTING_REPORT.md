# Testing Report

## Environment limits
The authoring sandbox had **no network access**, so `npm ci` could not run: no `node_modules`, no build, no lint, no dev server, no backend, no database. Node v22.23.5 was available.

## Executed
| Check | Result |
|---|---|
| Static import-resolution script (every `~/` and relative import in `app/` resolves to a file) | Passed |
| `tsc --noEmit` (TypeScript 6.0.3, strict, with module types absent) | **No syntax errors.** About 360 type errors remain, all attributable to the missing `@types/react`, `axios`, vite and react-router packages (implicit `any`, `key` props on untyped components, `import.meta.env`, `React` namespace). Not a valid type check |
| Manual review of every page against backend controllers/DTOs/services | Done; three defects found and fixed (see IMPLEMENTATION_LOG) |

## Not executed (must be run before relying on this code)
`npm ci` · `npm run typecheck` · `npm run build` · `npm run dev` · ESLint (no config exists in the project) · all runtime behaviour below.

## Manual test plan (expected results)
Needs: backend + PostgreSQL, an ADMIN user able to receive an email OTP, at least one DRIVER-role user.

| # | Scenario | Expected |
|---|---|---|
| 1 | Log in as ADMIN | Redirect to `/admin`; no tokens in Redux DevTools |
| 2 | Log in as DRIVER/PASSENGER | "Access denied" message, no session stored |
| 3 | Open `/admin` logged out | Redirect to `/login` |
| 4 | Expire the access token, navigate | Silent refresh, request succeeds; if refresh fails, back at login with notice |
| 5 | Overview | Cards show counts; skeletons while loading; error card if a list call fails |
| 6 | Create/edit/deactivate bus | Request reaches `/api/v1/buses`; duplicate registration shows backend message; deactivate blocked with open trips |
| 7 | Create driver | Account list limited to DRIVER users without profile; duplicate code/licence rejected |
| 8 | Route + stops | Add stops, reorder, remove; map shows numbered markers and a dashed (illustrative) line |
| 9 | Create trip | Past start rejected client-side; overlapping bus/driver rejected by backend message |
| 10 | Start trip (admin) then watch tracking | Trip appears; marker moves as a driver app posts locations |
| 11 | Stop the driver app | Marker turns amber after 30 s, "Signal lost" after 120 s |
| 12 | Kill backend / restore it | Stream shows reconnecting, then connected, with subscriptions restored without duplicates |
| 13 | Search/sort/page every table | Client-side behaviour, page resets on filter |
| 14 | Dark theme toggle, reload | Persists, no flash |
| 15 | Sign out | Refresh token revoked, state wiped, redirect to login |

## Known risks to check first
1. The `react-redux` dependency was added to `package.json` and the lockfile root by hand; run `npm install` once to confirm the lockfile is consistent.
2. Recharts 3 / React 19 rendering and Leaflet dynamic import under SSR have not been exercised.
3. Server and browser timezones should match, or snapshot-based freshness will be wrong.
