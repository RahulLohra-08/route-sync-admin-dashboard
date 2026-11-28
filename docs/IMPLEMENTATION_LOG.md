# Implementation Log

## Audit summary (starting point)
The supplied dashboard contained a login page and a static dashboard only. All admin routes except Overview were placeholders; the overview used hard-coded numbers. Auth state was held with tokens in Redux and `localStorage` written inside a reducer, with no session restore, route guard or refresh. `react-redux` was imported but not declared. `sockjs-client` was installed although the backend has no SockJS endpoint.

## Created
`app/lib/{tokenStorage,jwt,format,driverView,metrics,tracking}.ts` · `app/constants/tracking.ts` · `app/hooks/{useNow,useIsClient,useLoadOnMount,useTableState,useConfirmAction}.ts` · `app/types/{common,user,bus,route,trip,tracking}.ts` · `app/services/api/{client,bus.api,driver.api,user.api,route.api,stop.api,trip.api}.ts` · `app/services/tracking/trackingSocket.ts` · `app/store/{helpers.ts, slices/{bus,driver,user,route,trip,tracking,toast,ui}Slice.ts}` · `app/components/common/{Modal,ConfirmDialog,StatusBadge,states,PageHeader,fields,Toaster,DataTable}.tsx` · `app/components/maps/FleetMap.tsx` · `app/components/charts/charts.tsx` · feature pages and forms under `app/features/{buses,drivers,passengers,routes,trips,tracking,alerts,analytics,ai,profile}` · `.env.example` · `.nvmrc` · `docs/*`

## Modified
`app/app.css` (emerald design tokens, dark theme) · `app/root.tsx` · `app/routes.ts` · `app/routes/home.tsx` · `app/layouts/AdminLayout.tsx` · `app/components/layout/{Sidebar,Header}.tsx` · `app/features/auth/pages/LoginPage.tsx` · `app/features/dashboard/pages/DashboardPage.tsx` · `app/services/api/auth.api.ts` · `app/store/{index,slices/authSlice}.ts` · `app/types/{auth,drivers}.ts` · `app/components/ui/button.tsx` (radius) · `package.json`, `package-lock.json` (root entry only) · `README.md`

## Removed
`app/welcome/welcome.tsx` (template) · `app/routes/admin/*.tsx` placeholders (routes now point at feature pages) · unused Inter font link.

## Architectural changes
- Tokens moved out of Redux; session restored from the backend; ADMIN check on login and restore.
- Refresh logic aware of the backend returning 403 for expired JWTs.
- Client-side tables because the API is unpaged.
- Plain-WebSocket STOMP client instead of SockJS.
- Primary colour is `#047857` (dark green) rather than `#10B981` because white text on `#10B981` fails contrast; `#10B981` is the brand/accent colour (`--brand`, focus ring, charts).

## Bugs fixed while reviewing own code
1. Session restore discarded tokens on any failure, including being offline; now only on an HTTP rejection.
2. Driver search/sort did not refresh when the user directory finished loading (`extraDeps`).
3. Trip form capacity hint did not react to bus selection (`watch`).

## Dependency changes
`react-redux ^9.3.0` declared (already present transitively in the lockfile at 9.3.0) and `engines.node >=22.22.0` added. No other versions changed. `sockjs-client` left installed but unused.

## Remaining work
Run install/build/lint and the manual plan in TESTING_REPORT.md · add a test runner and tests · ESLint config · fix backend gaps listed in ADMIN_FEATURE_STATUS.md · remove unused dependencies after confirming.
