import {
  Activity,
  BarChart3,
  Bus,
  CircleAlert,
  LayoutDashboard,
  Map,
  Route as RouteIcon,
  Settings,
  Sparkles,
  Users,
  UserRoundCog,
  X,
} from "lucide-react";
import { useEffect } from "react";
import { NavLink, useLocation } from "react-router";

import { cn } from "~/lib/utils";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { setSidebarOpen } from "~/store/slices/uiSlice";

const groups = [
  {
    label: "Operations",
    items: [
      { label: "Overview", icon: LayoutDashboard, to: "/admin", end: true },
      { label: "Live Tracking", icon: Activity, to: "/admin/tracking" },
      { label: "Trips", icon: RouteIcon, to: "/admin/trips" },
      { label: "Alerts", icon: CircleAlert, to: "/admin/alerts" },
    ],
  },
  {
    label: "Fleet & Network",
    items: [
      { label: "Buses", icon: Bus, to: "/admin/buses" },
      { label: "Drivers", icon: UserRoundCog, to: "/admin/drivers" },
      { label: "Routes & Stops", icon: Map, to: "/admin/routes" },
      { label: "Passengers", icon: Users, to: "/admin/passengers" },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { label: "Analytics", icon: BarChart3, to: "/admin/analytics" },
      { label: "AI Readiness", icon: Sparkles, to: "/admin/ai" },
    ],
  },
];

function NavItems() {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map(({ label, icon: Icon, to, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-muted hover:text-foreground",
                  )
                }
              >
                <Icon className="size-[18px] shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Bus className="size-5" />
      </div>
      <div>
        <p className="font-heading text-base font-semibold leading-tight tracking-tight">RouteSync</p>
        <p className="text-[11px] text-sidebar-foreground/60">Admin Console</p>
      </div>
    </div>
  );
}

function SettingsLink() {
  return (
    <div className="border-t p-3">
      <NavLink
        to="/admin/settings"
        className={({ isActive }) =>
          cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground/70 hover:bg-muted hover:text-foreground",
          )
        }
      >
        <Settings className="size-[18px]" />
        <span>Profile & Settings</span>
      </NavLink>
    </div>
  );
}

export function Sidebar() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.sidebarOpen);
  const { pathname } = useLocation();

  useEffect(() => {
    dispatch(setSidebarOpen(false));
  }, [pathname, dispatch]);

  return (
    <>
      <aside className="hidden w-60 shrink-0 flex-col border-r bg-sidebar lg:flex">
        <div className="flex h-14 items-center border-b px-4">
          <Brand />
        </div>
        <NavItems />
        <SettingsLink />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => dispatch(setSidebarOpen(false))} aria-hidden="true" />
          <aside className="relative flex h-full w-64 flex-col bg-sidebar shadow-xl">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <Brand />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => dispatch(setSidebarOpen(false))}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <NavItems />
            <SettingsLink />
          </aside>
        </div>
      )}
    </>
  );
}
