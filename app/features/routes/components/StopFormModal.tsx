import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, TextInput } from "~/components/common/fields";
import { Modal } from "~/components/common/Modal";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { useAppDispatch } from "~/store/hooks";
import { createStop, updateStop } from "~/store/slices/routeSlice";
import { pushToast } from "~/store/slices/toastSlice";
import type { Stop, UpdateStopRequest } from "~/types/route";

interface Values {
  stopName: string;
  address: string;
  latitude: number;
  longitude: number;
  stopOrder: number;
  estimatedArrivalOffsetMinutes: number;
}

const maxDecimals = (v: number, places: number) => {
  const s = String(v);
  const i = s.indexOf(".");
  return i === -1 || s.length - i - 1 <= places;
};

export function StopFormModal({
  open,
  routeId,
  stop,
  existing,
  onClose,
}: {
  open: boolean;
  routeId: string;
  stop: Stop | null;
  existing: Stop[];
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { submitting, run } = useSubmitGuard();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>();

  useEffect(() => {
    if (!open) return;
    setServerError("");
    const nextOrder = existing.reduce((m, s) => Math.max(m, s.stopOrder), 0) + 1;
    reset(
      stop
        ? {
            stopName: stop.stopName,
            address: stop.address ?? "",
            latitude: stop.latitude,
            longitude: stop.longitude,
            stopOrder: stop.stopOrder,
            estimatedArrivalOffsetMinutes: stop.estimatedArrivalOffsetMinutes ?? Number.NaN,
          }
        : {
            stopName: "",
            address: "",
            latitude: Number.NaN,
            longitude: Number.NaN,
            stopOrder: nextOrder,
            estimatedArrivalOffsetMinutes: Number.NaN,
          },
    );
  }, [open, stop, existing, reset]);

  const onSubmit = handleSubmit((v) =>
    run(async () => {
      setServerError("");
      const offset = Number.isNaN(v.estimatedArrivalOffsetMinutes) ? undefined : v.estimatedArrivalOffsetMinutes;
      if (!stop) {
        const result = await dispatch(
          createStop({
            routeId,
            request: {
              stopName: v.stopName.trim(),
              address: v.address.trim() || undefined,
              latitude: v.latitude,
              longitude: v.longitude,
              stopOrder: v.stopOrder,
              estimatedArrivalOffsetMinutes: offset,
            },
          }),
        );
        if (createStop.fulfilled.match(result)) {
          dispatch(pushToast("success", `Stop “${result.payload.stopName}” added.`));
          onClose();
        } else setServerError(result.payload ?? "Could not add the stop.");
        return;
      }
      const changes: UpdateStopRequest = {};
      if (v.stopName.trim() !== stop.stopName) changes.stopName = v.stopName.trim();
      if (v.address.trim() && v.address.trim() !== (stop.address ?? "")) changes.address = v.address.trim();
      if (v.latitude !== stop.latitude) changes.latitude = v.latitude;
      if (v.longitude !== stop.longitude) changes.longitude = v.longitude;
      if (v.stopOrder !== stop.stopOrder) changes.stopOrder = v.stopOrder;
      if (offset !== undefined && offset !== stop.estimatedArrivalOffsetMinutes) changes.estimatedArrivalOffsetMinutes = offset;
      if (Object.keys(changes).length === 0) return onClose();
      const result = await dispatch(updateStop({ stopId: stop.id, changes }));
      if (updateStop.fulfilled.match(result)) {
        dispatch(pushToast("success", "Stop updated."));
        onClose();
      } else setServerError(result.payload ?? "Could not update the stop.");
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={submitting}
      title={stop ? `Edit stop “${stop.stopName}”` : "Add stop"}
      description="Coordinates are stored exactly as entered. Stop order must be unique within the route."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? "Saving…" : stop ? "Save changes" : "Add stop"}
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
          <Field label="Stop name" required htmlFor="s-name" error={errors.stopName?.message}>
            <TextInput
              id="s-name"
              invalid={!!errors.stopName}
              {...register("stopName", {
                required: "Stop name is required",
                maxLength: { value: 150, message: "Cannot exceed 150 characters" },
                validate: (v) => v.trim().length > 0 || "Stop name is required",
              })}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Address" htmlFor="s-addr" error={errors.address?.message}>
            <TextInput id="s-addr" {...register("address", { maxLength: { value: 255, message: "Cannot exceed 255 characters" } })} />
          </Field>
        </div>
        <Field label="Latitude" required htmlFor="s-lat" error={errors.latitude?.message}>
          <TextInput
            id="s-lat"
            type="number"
            step="any"
            invalid={!!errors.latitude}
            {...register("latitude", {
              valueAsNumber: true,
              required: "Latitude is required",
              min: { value: -90, message: "Latitude must be ≥ -90" },
              max: { value: 90, message: "Latitude must be ≤ 90" },
              validate: (v) => maxDecimals(v, 6) || "At most 6 decimal places",
            })}
          />
        </Field>
        <Field label="Longitude" required htmlFor="s-lng" error={errors.longitude?.message}>
          <TextInput
            id="s-lng"
            type="number"
            step="any"
            invalid={!!errors.longitude}
            {...register("longitude", {
              valueAsNumber: true,
              required: "Longitude is required",
              min: { value: -180, message: "Longitude must be ≥ -180" },
              max: { value: 180, message: "Longitude must be ≤ 180" },
              validate: (v) => maxDecimals(v, 6) || "At most 6 decimal places",
            })}
          />
        </Field>
        <Field label="Stop order" required htmlFor="s-order" error={errors.stopOrder?.message}>
          <TextInput
            id="s-order"
            type="number"
            invalid={!!errors.stopOrder}
            {...register("stopOrder", {
              valueAsNumber: true,
              required: "Stop order is required",
              min: { value: 1, message: "Stop order must be greater than 0" },
              validate: (v) =>
                !Number.isInteger(v)
                  ? "Must be a whole number"
                  : existing.some((s) => s.id !== stop?.id && s.stopOrder === v)
                    ? "Another stop already uses this order"
                    : true,
            })}
          />
        </Field>
        <Field label="Arrival offset (min from start)" htmlFor="s-off" error={errors.estimatedArrivalOffsetMinutes?.message}>
          <TextInput
            id="s-off"
            type="number"
            {...register("estimatedArrivalOffsetMinutes", {
              valueAsNumber: true,
              validate: (v) => Number.isNaN(v) || (Number.isInteger(v) && v > 0) || "Must be a positive whole number",
            })}
          />
        </Field>
      </form>
    </Modal>
  );
}
