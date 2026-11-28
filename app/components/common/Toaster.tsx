import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useEffect } from "react";

import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { dismissToast, type Toast } from "~/store/slices/toastSlice";

const icons = {
  success: <CheckCircle2 className="size-4 text-emerald-600" />,
  error: <XCircle className="size-4 text-destructive" />,
  info: <Info className="size-4 text-sky-600" />,
};

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const id = window.setTimeout(() => dispatch(dismissToast(toast.id)), toast.kind === "error" ? 7000 : 4000);
    return () => window.clearTimeout(id);
  }, [dispatch, toast.id, toast.kind]);

  return (
    <div role="status" className="flex items-start gap-2.5 rounded-lg border bg-card p-3 text-sm shadow-lg">
      <span className="mt-0.5">{icons[toast.kind]}</span>
      <p className="min-w-0 flex-1 break-words">{toast.message}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => dispatch(dismissToast(toast.id))}
        className="text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useAppSelector((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
}
