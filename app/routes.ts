import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  route("login", "features/auth/pages/LoginPage.tsx"),

  layout("layouts/AdminLayout.tsx", [
    route("admin", "features/dashboard/pages/DashboardPage.tsx"),
    route("admin/tracking", "features/tracking/pages/TrackingPage.tsx"),
    route("admin/trips", "features/trips/pages/TripsPage.tsx"),
    route("admin/buses", "features/buses/pages/BusesPage.tsx"),
    route("admin/drivers", "features/drivers/pages/DriversPage.tsx"),
    route("admin/routes", "features/routes/pages/RoutesPage.tsx"),
    route("admin/passengers", "features/passengers/pages/PassengersPage.tsx"),
    route("admin/alerts", "features/alerts/pages/AlertsPage.tsx"),
    route("admin/analytics", "features/analytics/pages/AnalyticsPage.tsx"),
    route("admin/ai", "features/ai/pages/AiReadinessPage.tsx"),
    route("admin/settings", "features/profile/pages/SettingsPage.tsx"),
  ]),
] satisfies RouteConfig;
