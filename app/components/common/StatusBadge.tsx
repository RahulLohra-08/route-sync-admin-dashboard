import { cn } from "~/lib/utils";
import { humanize } from "~/lib/format";

const tones = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300",
  red: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300",
} as const;

export type Tone = keyof typeof tones;

const map: Record<string, Tone> = {
  ACTIVE: "green",
  AVAILABLE: "green",
  COMPLETED: "green",
  IN_PROGRESS: "blue",
  ON_TRIP: "blue",
  BOARDING: "violet",
  SCHEDULED: "slate",
  MAINTENANCE: "amber",
  OFF_DUTY: "slate",
  SUSPENDED: "amber",
  SUSPEND: "amber",
  INACTIVE: "slate",
  CANCELLED: "red",
};

export function StatusBadge({ value, tone, label }: { value: string; tone?: Tone; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone ?? map[value] ?? "slate"],
      )}
    >
      {label ?? humanize(value)}
    </span>
  );
}
