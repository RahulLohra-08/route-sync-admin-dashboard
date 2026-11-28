# Feature Status

"Implemented" means the code exists and was reviewed against the backend source. **Nothing has been executed against a running backend** (see TESTING_REPORT.md).

## Implemented (unverified at runtime)
Login with email OTP (ADMIN only) · token refresh · route guard · overview with real counts and charts · buses CRUD · drivers CRUD · routes CRUD · stop add/edit/remove/reorder · trip create/edit/start/complete/cancel/remove · live tracking · passenger directory · derived alerts · analytics · profile edit and theme · sign out.

## Partially implemented / constrained
| Area | Limitation | Cause |
|---|---|---|
| Pagination/search/sort | Client-side only | Backend returns unpaged arrays |
| Inactive records | Deactivated buses, drivers, routes, trips are not listed | Backend lists `active=true` only |
| Metrics "inactive buses" | Counts INACTIVE + MAINTENANCE among listed buses | Soft-deleted buses are invisible |
| Driver names | Joined from `GET /users` by `userId` | `DriverResponse` has no name |
| Bus/driver/route deactivation | Blocked in the UI when open trips exist | Backend does **not** check this itself (frontend guard only, not a security control) |
| Stop reordering | Done as three sequential updates | Stop order is unique per route; not atomic, reloads on failure |
| Route geometry | Dashed line joins stops in order | No road geometry in backend |
| Alerts | Computed in the browser | No alert endpoint |
| Analytics | Trip-based only | No passenger/boarding data |

## Missing / requires backend support
- **Assigning the DRIVER role.** No endpoint changes `role`; "Add driver" only offers existing DRIVER-role users without a profile.
- **Validation error responses.** There is no `MethodArgumentNotValidException` handler (only a catch-all), so server-side bean-validation failures come back as a generic error. The forms mirror DTO constraints client-side to compensate.
- **Admin trip location history / snapshot endpoint.**
- **Passenger trip history, create/edit/deactivate passengers.** Backend exposes `PUT/DELETE /users/{id}` to admins; deliberately not surfaced.
- Dashboard aggregate endpoint (counts are derived from list calls).
- Google sign-in in this console (backend supports it; not wired).
- Automated tests (no test runner is configured in the project).

## Future (not implemented, no claims made)
Dynamic ETA, delay prediction, occupancy prediction, route recommendations, predictive fleet analytics. See `/admin/ai`.
