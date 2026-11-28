import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, SelectInput, TextInput } from "~/components/common/fields";
import { Modal } from "~/components/common/Modal";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { humanize } from "~/lib/format";
import { useAppDispatch } from "~/store/hooks";
import { createRoute, updateRoute } from "~/store/slices/routeSlice";
import { pushToast } from "~/store/slices/toastSlice";
import { ROUTE_STATUSES, type BusRoute, type RouteStatus, type UpdateRouteRequest } from "~/types/route";

interface Values {
  routeCode: string;
  routeName: string;
  startLocation: string;
  endLocation: string;
  distanceKm: number;
  estimatedDurationMinutes: number;
  status: RouteStatus;
}

const blank: Values = {
  routeCode: "",
  routeName: "",
  startLocation: "",
  endLocation: "",
  distanceKm: Number.NaN,
  estimatedDurationMinutes: Number.NaN,
  status: "ACTIVE",
};

const required = (label: string, max: number) => ({
  required: `${label} is required`,
  maxLength: { value: max, message: `Cannot exceed ${max} characters` },
  validate: (v: string) => v.trim().length > 0 || `${label} is required`,
});

export function RouteFormModal({ open, route, onClose }: { open: boolean; route: BusRoute | null; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { submitting, run } = useSubmitGuard();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ defaultValues: blank });

  useEffect(() => {
    if (!open) return;
    setServerError("");
    reset(route ? { ...route } : blank);
  }, [open, route, reset]);

  const onSubmit = handleSubmit((v) =>
    run(async () => {
      setServerError("");
      if (!route) {
        const result = await dispatch(
          createRoute({
            routeCode: v.routeCode.trim(),
            routeName: v.routeName.trim(),
            startLocation: v.startLocation.trim(),
            endLocation: v.endLocation.trim(),
            distanceKm: v.distanceKm,
            estimatedDurationMinutes: v.estimatedDurationMinutes,
          }),
        );
        if (createRoute.fulfilled.match(result)) {
          dispatch(pushToast("success", `Route ${result.payload.routeCode} created.`));
          onClose();
        } else setServerError(result.payload ?? "Could not create the route.");
        return;
      }
      const changes: UpdateRouteRequest = {};
      (["routeCode", "routeName", "startLocation", "endLocation"] as const).forEach((k) => {
        if (v[k].trim() !== route[k]) changes[k] = v[k].trim();
      });
      if (v.distanceKm !== route.distanceKm) changes.distanceKm = v.distanceKm;
      if (v.estimatedDurationMinutes !== route.estimatedDurationMinutes) changes.estimatedDurationMinutes = v.estimatedDurationMinutes;
      if (v.status !== route.status) changes.status = v.status;
      if (Object.keys(changes).length === 0) return onClose();
      const result = await dispatch(updateRoute({ id: route.id, changes }));
      if (updateRoute.fulfilled.match(result)) {
        dispatch(pushToast("success", "Route updated."));
        onClose();
      } else setServerError(result.payload ?? "Could not update the route.");
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={submitting}
      size="lg"
      title={route ? `Edit route ${route.routeCode}` : "Add route"}
      description="Route codes must be unique."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? "Saving…" : route ? "Save changes" : "Create route"}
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
        <Field label="Route code" required htmlFor="r-code" error={errors.routeCode?.message}>
          <TextInput id="r-code" invalid={!!errors.routeCode} {...register("routeCode", required("Route code", 30))} />
        </Field>
        <Field label="Route name" required htmlFor="r-name" error={errors.routeName?.message}>
          <TextInput id="r-name" invalid={!!errors.routeName} {...register("routeName", required("Route name", 150))} />
        </Field>
        <Field label="Start location" required htmlFor="r-start" error={errors.startLocation?.message}>
          <TextInput id="r-start" invalid={!!errors.startLocation} {...register("startLocation", required("Start location", 150))} />
        </Field>
        <Field label="End location" required htmlFor="r-end" error={errors.endLocation?.message}>
          <TextInput id="r-end" invalid={!!errors.endLocation} {...register("endLocation", required("End location", 150))} />
        </Field>
        <Field label="Distance (km)" required htmlFor="r-dist" error={errors.distanceKm?.message}>
          <TextInput
            id="r-dist"
            type="number"
            step="0.01"
            invalid={!!errors.distanceKm}
            {...register("distanceKm", {
              valueAsNumber: true,
              required: "Distance is required",
              min: { value: 0.1, message: "Distance must be greater than 0" },
              validate: (v) => Math.round(v * 100) / 100 === v || "Use at most 2 decimal places",
            })}
          />
        </Field>
        <Field label="Estimated duration (minutes)" required htmlFor="r-dur" error={errors.estimatedDurationMinutes?.message}>
          <TextInput
            id="r-dur"
            type="number"
            invalid={!!errors.estimatedDurationMinutes}
            {...register("estimatedDurationMinutes", {
              valueAsNumber: true,
              required: "Duration is required",
              min: { value: 1, message: "Duration must be greater than 0" },
              validate: (v) => Number.isInteger(v) || "Duration must be a whole number",
            })}
          />
        </Field>
        {route && (
          <Field label="Status" htmlFor="r-status">
            <SelectInput id="r-status" {...register("status")}>
              {ROUTE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </SelectInput>
          </Field>
        )}
      </form>
    </Modal>
  );
}
