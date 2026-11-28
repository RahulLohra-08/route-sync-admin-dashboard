import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { Field, SelectInput, TextInput } from "~/components/common/fields";
import { Modal } from "~/components/common/Modal";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { humanize } from "~/lib/format";
import { todayLocalIso } from "~/lib/driverView";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { createDriver, updateDriver } from "~/store/slices/driverSlice";
import { pushToast } from "~/store/slices/toastSlice";
import { DRIVER_STATUSES, type Driver, type DriverStatus, type UpdateDriverRequest } from "~/types/drivers";

interface Values {
  userId: string;
  employeeCode: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  status: DriverStatus;
}

const blank: Values = { userId: "", employeeCode: "", licenseNumber: "", licenseExpiryDate: "", status: "AVAILABLE" };

export function DriverFormModal({ open, driver, onClose }: { open: boolean; driver: Driver | null; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const users = useAppSelector((s) => s.users);
  const drivers = useAppSelector((s) => s.drivers.items);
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
    reset(
      driver
        ? {
            userId: driver.userId,
            employeeCode: driver.employeeCode,
            licenseNumber: driver.licenseNumber,
            licenseExpiryDate: driver.licenseExpiryDate,
            status: driver.status,
          }
        : blank,
    );
  }, [open, driver, reset]);

  // Only users with the DRIVER role and no driver profile yet can be onboarded.
  const candidates = useMemo(() => {
    const taken = new Set(drivers.map((d) => d.userId));
    return users.items.filter((u) => u.role === "DRIVER" && u.active && !taken.has(u.id));
  }, [users.items, drivers]);

  const duplicate = (field: "employeeCode" | "licenseNumber", value: string) =>
    drivers.some((d) => d.id !== driver?.id && d[field].toLowerCase() === value.trim().toLowerCase());

  const onSubmit = handleSubmit((v) =>
    run(async () => {
      setServerError("");
      if (!driver) {
        const result = await dispatch(
          createDriver({
            userId: v.userId,
            employeeCode: v.employeeCode.trim(),
            licenseNumber: v.licenseNumber.trim(),
            licenseExpiryDate: v.licenseExpiryDate,
          }),
        );
        if (createDriver.fulfilled.match(result)) {
          dispatch(pushToast("success", "Driver profile created."));
          onClose();
        } else setServerError(result.payload ?? "Could not create the driver.");
        return;
      }
      const changes: UpdateDriverRequest = {};
      if (v.employeeCode.trim() !== driver.employeeCode) changes.employeeCode = v.employeeCode.trim();
      if (v.licenseNumber.trim() !== driver.licenseNumber) changes.licenseNumber = v.licenseNumber.trim();
      if (v.licenseExpiryDate !== driver.licenseExpiryDate) changes.licenseExpiryDate = v.licenseExpiryDate;
      if (v.status !== driver.status) changes.status = v.status;
      if (Object.keys(changes).length === 0) return onClose();
      const result = await dispatch(updateDriver({ id: driver.id, changes }));
      if (updateDriver.fulfilled.match(result)) {
        dispatch(pushToast("success", "Driver updated."));
        onClose();
      } else setServerError(result.payload ?? "Could not update the driver.");
    }),
  );

  const userName = driver ? users.items.find((u) => u.id === driver.userId)?.fullName : undefined;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={submitting}
      title={driver ? `Edit driver${userName ? ` · ${userName}` : ""}` : "Add driver"}
      description="Employee code and licence number must be unique."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={() => void onSubmit()} disabled={submitting || (!driver && candidates.length === 0)}>
            {submitting ? "Saving…" : driver ? "Save changes" : "Create driver"}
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
        {!driver && (
          <div className="sm:col-span-2">
            <Field
              label="Driver account"
              required
              htmlFor="d-user"
              error={errors.userId?.message}
              hint="Accounts with the DRIVER role that have no driver profile yet."
            >
              <SelectInput id="d-user" invalid={!!errors.userId} {...register("userId", { required: "Select a driver account" })}>
                <option value="">Select account…</option>
                {candidates.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} · {u.email ?? u.phoneNumber ?? u.id.slice(0, 8)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            {candidates.length === 0 && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                No eligible accounts. The backend has no endpoint to assign the DRIVER role from this console, so a user with the DRIVER role must already exist
                (backend dependency).
              </p>
            )}
          </div>
        )}
        <Field label="Employee code" required htmlFor="d-code" error={errors.employeeCode?.message}>
          <TextInput
            id="d-code"
            invalid={!!errors.employeeCode}
            {...register("employeeCode", {
              required: "Employee code is required",
              maxLength: { value: 30, message: "Cannot exceed 30 characters" },
              validate: (v) => (v.trim().length === 0 ? "Employee code is required" : duplicate("employeeCode", v) ? "This employee code is already in use" : true),
            })}
          />
        </Field>
        <Field label="Licence number" required htmlFor="d-lic" error={errors.licenseNumber?.message}>
          <TextInput
            id="d-lic"
            invalid={!!errors.licenseNumber}
            {...register("licenseNumber", {
              required: "Licence number is required",
              maxLength: { value: 50, message: "Cannot exceed 50 characters" },
              validate: (v) => (v.trim().length === 0 ? "Licence number is required" : duplicate("licenseNumber", v) ? "This licence number is already in use" : true),
            })}
          />
        </Field>
        <Field
          label="Licence expiry date"
          required
          htmlFor="d-exp"
          error={errors.licenseExpiryDate?.message}
          hint={driver ? "Leave unchanged to keep the current date." : undefined}
        >
          <TextInput
            id="d-exp"
            type="date"
            invalid={!!errors.licenseExpiryDate}
            {...register("licenseExpiryDate", {
              required: "Expiry date is required",
              validate: (v) =>
                driver && v === driver.licenseExpiryDate ? true : v >= todayLocalIso() || "Expiry date must be today or in the future",
            })}
          />
        </Field>
        {driver && (
          <Field label="Status" htmlFor="d-status">
            <SelectInput id="d-status" {...register("status")}>
              {DRIVER_STATUSES.map((s) => (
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
