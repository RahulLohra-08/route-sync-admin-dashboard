import { Brain, CheckCircle2, CircleDashed } from "lucide-react";

import { Card, PageHeader } from "~/components/common/PageHeader";

export function meta() {
  return [{ title: "AI Readiness · RouteSync Admin" }];
}

const available = [
  "Real-time vehicle positions (latitude, longitude, speed, heading, accuracy) over STOMP",
  "Trip records with scheduled and actual start/end times, occupancy and status",
  "Route stops with ordered coordinates and arrival offsets",
  "Driver, bus and route relationships on every trip",
];

const planned = [
  { name: "Dynamic ETA", needs: "Position history plus stop sequence. The backend computes a rule-based ETA for passengers; no learned model exists." },
  { name: "Delay prediction", needs: "A labelled history of scheduled vs actual times per route, driver and time of day." },
  { name: "Occupancy prediction", needs: "Per-stop boarding counts. Only a trip-level occupancy figure is stored today." },
  { name: "Smart route recommendations", needs: "Ridership demand data and road-network geometry, neither of which is available." },
  { name: "Predictive fleet analytics", needs: "Maintenance records, mileage and fuel data, which the backend does not store." },
];

export default function AiReadinessPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="AI readiness" description="What data exists today and what future transport-intelligence features would need." />
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <Brain className="mt-0.5 size-4 shrink-0" />
        <p>No AI or machine-learning features are implemented. Nothing on this page is a prediction. It documents extension points only.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Data available now">
          <ul className="space-y-2.5">
            {available.map((a) => (
              <li key={a} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {a}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Not implemented · extension points">
          <ul className="space-y-3">
            {planned.map((p) => (
              <li key={p.name} className="flex items-start gap-2.5 text-sm">
                <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span>
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">{p.needs}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
