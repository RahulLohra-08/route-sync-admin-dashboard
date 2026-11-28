import { useEffect } from "react";
import { Navigate } from "react-router";

import type { Route } from "./+types/home";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { restoreSession } from "~/store/slices/authSlice";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "RouteSync Admin" },
    { name: "description", content: "RouteSync public transport operations console" },
  ];
}

/** Entry point: sends the visitor to the console or the login page. */
export default function Home() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);

  useEffect(() => {
    if (status === "idle") void dispatch(restoreSession());
  }, [status, dispatch]);

  if (status === "authenticated") return <Navigate to="/admin" replace />;
  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
      <div className="size-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
    </div>
  );
}
