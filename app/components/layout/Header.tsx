import { ChevronDown, LogOut, Menu, Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

import { ConfirmDialog } from "~/components/common/ConfirmDialog";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { logoutUser } from "~/store/slices/authSlice";
import { setSidebarOpen } from "~/store/slices/uiSlice";

const titles: Array<[string, string]> = [
  ["/admin/tracking", "Live Fleet Tracking"],
  ["/admin/trips", "Trip Management"],
  ["/admin/alerts", "Operational Alerts"],
  ["/admin/buses", "Bus Management"],
  ["/admin/drivers", "Driver Management"],
  ["/admin/routes", "Routes & Stops"],
  ["/admin/passengers", "Passengers"],
  ["/admin/analytics", "Analytics"],
  ["/admin/ai", "AI Readiness"],
  ["/admin/settings", "Profile & Settings"],
  ["/admin", "Overview"],
];

export function Header() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const title = titles.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix + "/"))?.[1] ?? "Admin";
  const initial = (user?.fullName ?? "A").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => dispatch(setSidebarOpen(true))}
          className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden"
        >
          <Menu className="size-5" />
        </button>
        <h2 className="truncate font-heading text-base font-semibold">{title}</h2>
      </div>

      <div ref={menuRef} className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
            {initial}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block max-w-40 truncate text-sm font-medium leading-none">{user?.fullName ?? "Administrator"}</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">Administrator</span>
          </span>
          <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
        </button>

        {menuOpen && (
          <div role="menu" className="absolute right-0 mt-2 w-56 rounded-lg border bg-popover p-1 shadow-lg">
            <div className="border-b px-3 py-2">
              <p className="truncate text-sm font-medium">{user?.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email ?? user?.phoneNumber ?? ""}</p>
            </div>
            <Link
              to="/admin/settings"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
            >
              <Settings className="size-4" /> Profile & Settings
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setConfirmLogout(true);
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
            >
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out?"
        message="You will need a new one-time code to sign in again."
        confirmLabel="Sign out"
        busy={loggingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          await dispatch(logoutUser());
        }}
      />
    </header>
  );
}
