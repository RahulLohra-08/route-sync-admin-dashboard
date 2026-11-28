import { useEffect } from "react";
import { Navigate, Outlet } from "react-router";

import { Toaster } from "~/components/common/Toaster";
import { Header } from "~/components/layout/Header";
import { Sidebar } from "~/components/layout/Sidebar";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { restoreSession } from "~/store/slices/authSlice";

/**
 * Client-side route guard. Session state lives in browser storage, so the
 * server render only ever shows the loading shell. This hides the UI from
 * non-admins; the backend remains the authority and rejects non-ADMIN calls.
 */
export default function AdminLayout() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);

  useEffect(() => {
    if (status === "idle") void dispatch(restoreSession());
  }, [status, dispatch]);

  if (status === "unauthenticated") return <Navigate to="/login" replace />;

  if (status !== "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-label="Loading">
        <div className="size-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
      <Toaster />
    </div>
  );
}
