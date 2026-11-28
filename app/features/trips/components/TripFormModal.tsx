import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, SelectInput, TextInput } from "~/components/common/fields";
import { Modal } from "~/components/common/Modal";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { toLocalInputValue, toServerDateTime } from "~/lib/format";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { pushToast } from "~/store/slices/toastSlice";
import { createTrip, updateTrip } from "~/store/slices/tripSlice";
import type { Trip, UpdateTripRequest } from "~/types/trip";

interface Values {
  routeId: string;
  busId: string;
  driverId: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  currentOccupancy: number;
}

const blank: Values = { routeId: "", busId: "", driverId: "", scheduledStartTime: "", scheduledEndTime: "", currentOccupancy: 0 };

export function TripFormModal({ open, trip, onClose }: { open: boolean; trip: Trip | null; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const routes = useAppSelector((s) => s.routes.items);
  const buses = useAppSelector((s) => s.buses.items);
  const drivers = useAppSelector((s) => s.drivers.items);
  const users = useAppSelector((s) => s.users.items);
  const { submitting, run } = useSubmitGuard();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    watch,
    formState: { errors },
  } = useForm<Values>({ defaultValues: blank });

  useEffect(() => {
    if (!open) return;
    setServerError("");
    reset(
      trip
        ? {
            routeId: trip.routeId,
            busId: trip.busId,
            driverId: trip.driverId,
            scheduledStartTime: toLocalInputValue(trip.scheduledStartTime),
            scheduledEndTime: toLocalInputValue(trip.scheduledEndTime),
            currentOccupancy: trip.currentOccupancy,
          }
        : blank,
    );
  }, [open, trip, reset]);

  const userNames = useMemo(() => new Map(users.map((u) => [u.id, u.fullName])), [users]);
  // Offer only resources the backend will accept (active records); keep the current assignment visible when editing.
  const routeOptions = routes.filter((r) => r.status === "ACTIVE" || r.id === trip?.routeId);
  const busOptions = buses.filter((b) => b.status === "ACTIVE" || b.id === trip?.busId);
  const driverOptions = drivers.filter((d) => (d.status !== "SUSPEND" && d.status !== "OFF_DUTY") || d.id === trip?.driverId);
  const watchedBusId = watch("busId");
  const selectedBus = buses.find((b) => b.id === watchedBusId) ?? buses.find((b) => b.id === trip?.busId);

  const editingSchedule = !trip || trip.status === "SCHEDULED" || trip.status === "BOARDING";

  const onSubmit = handleSubmit((v) =>
    run(async () => {
      setServerError("");
      if (!trip) {
        const result = await dispatch(
          createTrip({
            routeId: v.routeId,
            busId: v.busId,
            driverId: v.driverId,
            scheduledStartTime: toServerDateTime(v.scheduledStartTime),
            scheduledEndTime: toServerDateTime(v.scheduledEndTime),
          }),
        );
        if (createTrip.fulfilled.match(result)) {
          dispatch(pushToast("success", "Trip scheduled."));
          onClose();
        } else setServerError(result.payload ?? "Could not create the trip.");
        return;
      }
      // Times carry @Future on the backend, so unchanged times must not be re-sent.
      const changes: UpdateTripRequest = {};
      if (v.routeId !== trip.routeId) changes.routeId = v.routeId;
      if (v.busId !== trip.busId) changes.busId = v.busId;
      if (v.driverId !== trip.driverId) changes.driverId = v.driverId;
      if (v.scheduledStartTime !== toLocalInputValue(trip.scheduledStartTime)) changes.scheduledStartTime = toServerDateTime(v.scheduledStartTime);
      if (v.scheduledEndTime !== toLocalInputValue(trip.scheduledEndTime)) changes.scheduledEndTime = toServerDateTime(v.scheduledEndTime);
      if (v.currentOccupancy !== trip.currentOccupancy) changes.currentOccupancy = v.currentOccupancy;
      if (Object.keys(changes).length === 0) return onClose();
      const result = await dispatch(updateTrip({ id: trip.id, changes }));
      if (updateTrip.fulfilled.match(result)) {
        dispatch(pushToast("success", "Trip updated."));
        onClose();
      } else setServerError(result.payload ?? "Could not update the trip.");
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={submitting}
      size="lg"
      title={trip ? "Edit trip" : "Schedule trip"}
      description={
        trip
          ? "Status changes use the Start / Complete / Cancel actions on the trip."
          : "The backend rejects overlapping assignments for the same bus or driver."
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? "Saving…" : trip ? "Save changes" : "Schedule trip"}
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4 sm:grid-cols-2" noValidate>
        {serverError && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2" role="alert">
            {serverError}
          </p>
        )}
        <div className="sm:col-span-2">
          <Field label="Route" required htmlFor="t-route" error={errors.routeId?.message}>
            <SelectInput id="t-route" invalid={!!errors.routeId} {...register("routeId", { required: "Select a route" })}>
              <option value="">Select route…</option>
              {routeOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} · {r.routeName}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <Field label="Bus" required htmlFor="t-bus" error={errors.busId?.message}>
          <SelectInput id="t-bus" invalid={!!errors.busId} {...register("busId", { required: "Select a bus" })}>
            <option value="">Select bus…</option>
            {busOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.busNumber} · {b.registrationNumber} ({b.capacity} seats)
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Driver" required htmlFor="t-driver" error={errors.driverId?.message}>
          <SelectInput id="t-driver" invalid={!!errors.driverId} {...register("driverId", { required: "Select a driver" })}>
            <option value="">Select driver…</option>
            {driverOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {userNames.get(d.userId) ?? d.employeeCode} · {d.employeeCode}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Scheduled start" required htmlFor="t-start" error={errors.scheduledStartTime?.message}>
          <TextInput
            id="t-start"
            type="datetime-local"
            disabled={!editingSchedule}
            invalid={!!errors.scheduledStartTime}
            {...register("scheduledStartTime", {
              required: "Start time is required",
              validate: (v) =>
                trip && v === toLocalInputValue(trip.scheduledStartTime) ? true : new Date(v).getTime() > Date.now() || "Start time must be in the future",
            })}
          />
        </Field>
        <Field label="Scheduled end" required htmlFor="t-end" error={errors.scheduledEndTime?.message}>
          <TextInput
            id="t-end"
            type="datetime-local"
            disabled={!editingSchedule}
            invalid={!!errors.scheduledEndTime}
            {...register("scheduledEndTime", {
              required: "End time is required",
              validate: (v) => {
                const start = getValues("scheduledStartTime");
                if (start && new Date(v).getTime() <= new Date(start).getTime()) return "End time must be after the start time";
                if (trip && v === toLocalInputValue(trip.scheduledEndTime)) return true;
                return new Date(v).getTime() > Date.now() || "End time must be in the future";
              },
            })}
          />
        </Field>
        {trip && (
          <Field
            label="Current occupancy"
            htmlFor="t-occ"
            error={errors.currentOccupancy?.message}
            hint={`Capacity ${selectedBus?.capacity ?? trip.totalSeats} seats`}
          >
            <TextInput
              id="t-occ"
              type="number"
              {...register("currentOccupancy", {
                valueAsNumber: true,
                min: { value: 0, message: "Cannot be negative" },
                validate: (v) =>
                  !Number.isInteger(v)
                    ? "Must be a whole number"
                    : v <= (selectedBus?.capacity ?? trip.totalSeats) || "Exceeds the bus capacity",
              })}
            />
          </Field>
        )}
      </form>
    </Modal>
  );
}
