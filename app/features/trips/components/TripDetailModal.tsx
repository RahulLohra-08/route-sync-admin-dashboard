import { Ban, CheckCheck, Pencil, Play, Trash2 } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "~/components/common/ConfirmDialog";
import { Modal } from "~/components/common/Modal";
import { DetailList } from "~/components/common/PageHeader";
import { StatusBadge } from "~/components/common/StatusBadge";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { formatCoord, formatDateTime } from "~/lib/format";
import { useAppDispatch } from "~/store/hooks";
import { pushToast } from "~/store/slices/toastSlice";
import { cancelTrip, completeTrip, deactivateTrip, startTrip } from "~/store/slices/tripSlice";
import { TRIP_ACTIONS, type Trip } from "~/types/trip";

type Pending = "start" | "complete" | "cancel" | "remove" | null;

const copy: Record<Exclude<Pending, null>, { title: string; message: string; label: string; destructive: boolean }> = {
  start: {
    title: "Start this trip?",
    message:
      "Trips are normally started by the assigned driver. Starting it here records the actual start time as now and makes the trip trackable.",
    label: "Start trip",
    destructive: false,
  },
  complete: {
    title: "Mark trip as completed?",
    message: "The actual end time is recorded as now. A completed trip cannot be changed afterwards.",
    label: "Mark completed",
    destructive: false,
  },
  cancel: {
    title: "Cancel this trip?",
    message: "A cancelled trip cannot be restarted or edited.",
    label: "Cancel trip",
    destructive: true,
  },
  remove: {
    title: "Remove this trip?",
    message: "The trip is soft-deleted and disappears from all lists. In-progress trips cannot be removed.",
    label: "Remove trip",
    destructive: true,
  },
};

export function TripDetailModal({ trip, onClose, onEdit }: { trip: Trip | null; onClose: () => void; onEdit: (t: Trip) => void }) {
  const dispatch = useAppDispatch();
  const { submitting, run } = useSubmitGuard();
  const [pending, setPending] = useState<Pending>(null);

  const actions = trip ? TRIP_ACTIONS[trip.status] : [];
  const editable = trip && trip.status !== "COMPLETED" && trip.status !== "CANCELLED";
  const removable = trip && trip.status !== "IN_PROGRESS";

  const execute = () => {
    if (!trip || !pending) return;
    void run(async () => {
      const result =
        pending === "start"
          ? await dispatch(startTrip(trip.id))
          : pending === "complete"
            ? await dispatch(completeTrip(trip.id))
            : pending === "cancel"
              ? await dispatch(cancelTrip(trip.id))
              : await dispatch(deactivateTrip(trip.id));
      if (result.meta.requestStatus === "fulfilled") {
        dispatch(pushToast("success", pending === "remove" ? "Trip removed." : `Trip ${pending === "start" ? "started" : pending === "complete" ? "completed" : "cancelled"}.`));
        setPending(null);
        if (pending === "remove") onClose();
      } else {
        dispatch(pushToast("error", (result as { payload?: string }).payload ?? "The action could not be completed."));
        setPending(null);
      }
    });
  };

  return (
    <>
      <Modal
        open={!!trip}
        onClose={onClose}
        size="lg"
        title={trip ? `${trip.routeCode} · Bus ${trip.busNumber}` : ""}
        description={trip?.routeName}
        footer={
          trip && (
            <>
              {removable && (
                <Button variant="ghost" className="mr-auto text-destructive" onClick={() => setPending("remove")}>
                  <Trash2 className="size-4" /> Remove
                </Button>
              )}
              {editable && (
                <Button variant="outline" onClick={() => onEdit(trip)}>
                  <Pencil className="size-4" /> Edit
                </Button>
              )}
              {actions.includes("cancel") && (
                <Button variant="destructive" onClick={() => setPending("cancel")}>
                  <Ban className="size-4" /> Cancel trip
                </Button>
              )}
              {actions.includes("start") && (
                <Button onClick={() => setPending("start")}>
                  <Play className="size-4" /> Start trip
                </Button>
              )}
              {actions.includes("complete") && (
                <Button onClick={() => setPending("complete")}>
                  <CheckCheck className="size-4" /> Mark completed
                </Button>
              )}
            </>
          )
        }
      >
        {trip && (
          <DetailList
            items={[
              ["Status", <StatusBadge key="s" value={trip.status} />],
              ["Trip ID", <span key="id" className="font-mono text-xs">{trip.id}</span>],
              ["Driver", `${trip.driverName} (${trip.employeeCode})`],
              ["Bus", `${trip.busNumber} · ${trip.registrationNumber}`],
              ["Scheduled start", formatDateTime(trip.scheduledStartTime)],
              ["Scheduled end", formatDateTime(trip.scheduledEndTime)],
              ["Actual start", formatDateTime(trip.actualStartTime)],
              ["Actual end", formatDateTime(trip.actualEndTime)],
              ["Occupancy", `${trip.currentOccupancy} / ${trip.totalSeats} (${trip.availableSeats} free)`],
              ["Last location", trip.currentLatitude !== null ? `${formatCoord(trip.currentLatitude)}, ${formatCoord(trip.currentLongitude)}` : "No location yet"],
              ["Location updated", formatDateTime(trip.lastLocationUpdate)],
              ["Created", formatDateTime(trip.createdAt)],
            ]}
          />
        )}
      </Modal>
      {pending && (
        <ConfirmDialog
          open
          busy={submitting}
          destructive={copy[pending].destructive}
          title={copy[pending].title}
          message={copy[pending].message}
          confirmLabel={copy[pending].label}
          onCancel={() => setPending(null)}
          onConfirm={execute}
        />
      )}
    </>
  );
}
