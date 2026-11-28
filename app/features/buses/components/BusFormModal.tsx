import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, SelectInput, TextInput } from "~/components/common/fields";
import { Modal } from "~/components/common/Modal";
import { Button } from "~/components/ui/button";
import { humanize } from "~/lib/format";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { useAppDispatch } from "~/store/hooks";
import { createBus, updateBus } from "~/store/slices/busSlice";
import { pushToast } from "~/store/slices/toastSlice";
import {
  BUS_STATUSES,
  BUS_TYPES,
  FUEL_TYPES,
  type Bus,
  type BusStatus,
  type BusType,
  type FuelType,
  type UpdateBusRequest,
} from "~/types/bus";

interface Values {
  registrationNumber: string;
  busNumber: string;
  model: string;
  manufacturer: string;
  capacity: number;
  busType: BusType;
  fuelType: FuelType;
  status: BusStatus;
  yearOfManufacture: number;
}

const blank: Values = {
  registrationNumber: "",
  busNumber: "",
  model: "",
  manufacturer: "",
  capacity: Number.NaN,
  busType: "CITY",
  fuelType: "DIESEL",
  status: "ACTIVE",
  yearOfManufacture: Number.NaN,
};

const fromBus = (b: Bus): Values => ({
  registrationNumber: b.registrationNumber,
  busNumber: b.busNumber,
  model: b.model ?? "",
  manufacturer: b.manufacturer ?? "",
  capacity: b.capacity,
  busType: b.busType,
  fuelType: b.fuelType,
  status: b.status,
  yearOfManufacture: b.yearOfManufacture ?? Number.NaN,
});

export function BusFormModal({ open, bus, onClose }: { open: boolean; bus: Bus | null; onClose: () => void }) {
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
    if (open) {
      reset(bus ? fromBus(bus) : blank);
      setServerError("");
    }
  }, [open, bus, reset]);

  const onSubmit = handleSubmit((values) =>
    run(async () => {
      setServerError("");
      const year = Number.isNaN(values.yearOfManufacture) ? undefined : values.yearOfManufacture;
      const text = (v: string) => v.trim() || undefined;

      if (!bus) {
        const result = await dispatch(
          createBus({
            registrationNumber: values.registrationNumber.trim(),
            busNumber: values.busNumber.trim(),
            model: text(values.model),
            manufacturer: text(values.manufacturer),
            capacity: values.capacity,
            busType: values.busType,
            fuelType: values.fuelType,
            yearOfManufacture: year,
          }),
        );
        if (createBus.fulfilled.match(result)) {
          dispatch(pushToast("success", `Bus ${result.payload.busNumber} created.`));
          onClose();
        } else setServerError(result.payload ?? "Could not create the bus.");
        return;
      }

      // Only send fields that changed.
      const changes: UpdateBusRequest = {};
      if (values.registrationNumber.trim() !== bus.registrationNumber) changes.registrationNumber = values.registrationNumber.trim();
      if (values.busNumber.trim() !== bus.busNumber) changes.busNumber = values.busNumber.trim();
      if (text(values.model) && text(values.model) !== (bus.model ?? "")) changes.model = text(values.model);
      if (text(values.manufacturer) && text(values.manufacturer) !== (bus.manufacturer ?? "")) changes.manufacturer = text(values.manufacturer);
      if (values.capacity !== bus.capacity) changes.capacity = values.capacity;
      if (values.busType !== bus.busType) changes.busType = values.busType;
      if (values.fuelType !== bus.fuelType) changes.fuelType = values.fuelType;
      if (values.status !== bus.status) changes.status = values.status;
      if (year !== undefined && year !== bus.yearOfManufacture) changes.yearOfManufacture = year;

      if (Object.keys(changes).length === 0) {
        onClose();
        return;
      }
      const result = await dispatch(updateBus({ id: bus.id, changes }));
      if (updateBus.fulfilled.match(result)) {
        dispatch(pushToast("success", `Bus ${result.payload.busNumber} updated.`));
        onClose();
      } else setServerError(result.payload ?? "Could not update the bus.");
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={submitting}
      size="lg"
      title={bus ? `Edit bus ${bus.busNumber}` : "Add bus"}
      description="Registration and bus numbers must be unique."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? "Saving…" : bus ? "Save changes" : "Create bus"}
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
        <Field label="Registration number" required htmlFor="b-reg" error={errors.registrationNumber?.message}>
          <TextInput
            id="b-reg"
            invalid={!!errors.registrationNumber}
            {...register("registrationNumber", {
              required: "Registration number is required",
              maxLength: { value: 20, message: "Cannot exceed 20 characters" },
              validate: (v) => v.trim().length > 0 || "Registration number is required",
            })}
          />
        </Field>
        <Field label="Bus number" required htmlFor="b-num" error={errors.busNumber?.message}>
          <TextInput
            id="b-num"
            invalid={!!errors.busNumber}
            {...register("busNumber", {
              required: "Bus number is required",
              maxLength: { value: 20, message: "Cannot exceed 20 characters" },
              validate: (v) => v.trim().length > 0 || "Bus number is required",
            })}
          />
        </Field>
        <Field label="Manufacturer" htmlFor="b-man" error={errors.manufacturer?.message}>
          <TextInput id="b-man" {...register("manufacturer", { maxLength: { value: 100, message: "Cannot exceed 100 characters" } })} />
        </Field>
        <Field label="Model" htmlFor="b-model" error={errors.model?.message}>
          <TextInput id="b-model" {...register("model", { maxLength: { value: 100, message: "Cannot exceed 100 characters" } })} />
        </Field>
        <Field label="Capacity (seats)" required htmlFor="b-cap" error={errors.capacity?.message}>
          <TextInput
            id="b-cap"
            type="number"
            inputMode="numeric"
            invalid={!!errors.capacity}
            {...register("capacity", {
              valueAsNumber: true,
              required: "Capacity is required",
              min: { value: 1, message: "Capacity must be at least 1" },
              max: { value: 500, message: "Capacity cannot exceed 500" },
              validate: (v) => Number.isInteger(v) || "Capacity must be a whole number",
            })}
          />
        </Field>
        <Field label="Year of manufacture" htmlFor="b-year" error={errors.yearOfManufacture?.message}>
          <TextInput
            id="b-year"
            type="number"
            inputMode="numeric"
            {...register("yearOfManufacture", {
              valueAsNumber: true,
              validate: (v) => Number.isNaN(v) || (Number.isInteger(v) && v >= 1950 && v <= 2100) || "Enter a year between 1950 and 2100",
            })}
          />
        </Field>
        <Field label="Bus type" required htmlFor="b-type">
          <SelectInput id="b-type" {...register("busType", { required: true })}>
            {BUS_TYPES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Fuel type" required htmlFor="b-fuel">
          <SelectInput id="b-fuel" {...register("fuelType", { required: true })}>
            {FUEL_TYPES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </SelectInput>
        </Field>
        {bus && (
          <Field label="Operational status" htmlFor="b-status" hint="Set to Maintenance or Inactive to take the bus out of service.">
            <SelectInput id="b-status" {...register("status")}>
              {BUS_STATUSES.map((t) => (
                <option key={t} value={t}>
                  {humanize(t)}
                </option>
              ))}
            </SelectInput>
          </Field>
        )}
      </form>
    </Modal>
  );
}
