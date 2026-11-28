import { LogOut, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "~/components/common/ConfirmDialog";
import { Field, TextInput } from "~/components/common/fields";
import { Card, DetailList, PageHeader } from "~/components/common/PageHeader";
import { Button } from "~/components/ui/button";
import { useSubmitGuard } from "~/hooks/useConfirmAction";
import { cn } from "~/lib/utils";
import { API_BASE_URL } from "~/services/api/client";
import { getWsUrl } from "~/services/tracking/trackingSocket";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { logoutUser, updateProfile } from "~/store/slices/authSlice";
import { pushToast } from "~/store/slices/toastSlice";
import { setTheme, type ThemeMode } from "~/store/slices/uiSlice";

export function meta() {
  return [{ title: "Profile & Settings · RouteSync Admin" }];
}

interface Values {
  fullName: string;
  phoneNumber: string;
}

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const theme = useAppSelector((s) => s.ui.theme);
  const { submitting, run } = useSubmitGuard();
  const [serverError, setServerError] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values>({ defaultValues: { fullName: "", phoneNumber: "" } });

  useEffect(() => {
    if (user) reset({ fullName: user.fullName, phoneNumber: user.phoneNumber ?? "" });
  }, [user, reset]);

  if (!user) return null;

  const onSubmit = handleSubmit((v) =>
    run(async () => {
      setServerError("");
      const payload: { fullName: string; phoneNumber?: string } = { fullName: v.fullName.trim() };
      // The backend rejects a phone number that is already registered, so only send it when it changed.
      if (v.phoneNumber.trim() && v.phoneNumber.trim() !== (user.phoneNumber ?? "")) payload.phoneNumber = v.phoneNumber.trim();
      const result = await dispatch(updateProfile(payload));
      if (updateProfile.fulfilled.match(result)) dispatch(pushToast("success", "Profile updated."));
      else setServerError(result.payload ?? "Could not update your profile.");
    }),
  );

  const themes: Array<{ value: ThemeMode; label: string; icon: React.ReactNode }> = [
    { value: "light", label: "Light", icon: <Sun className="size-4" /> },
    { value: "dark", label: "Dark", icon: <Moon className="size-4" /> },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Profile & settings" description="Your administrator account and console preferences." />

      <Card title="Account">
        <DetailList
          items={[
            ["Name", user.fullName],
            ["Email", user.email],
            ["Phone", user.phoneNumber],
            ["Role", "Administrator"],
            ["Sign-in method", user.authProvider === "GOOGLE" ? "Google" : "One-time code"],
            ["Account status", user.active ? "Active" : "Inactive"],
          ]}
        />
      </Card>

      <Card title="Edit profile" description="Email is read-only because it is your sign-in identity.">
        <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4 sm:grid-cols-2" noValidate>
          {serverError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2" role="alert">
              {serverError}
            </p>
          )}
          <Field label="Full name" required htmlFor="p-name" error={errors.fullName?.message}>
            <TextInput
              id="p-name"
              invalid={!!errors.fullName}
              {...register("fullName", {
                required: "Name is required",
                validate: (v) => (v.trim().length >= 2 && v.trim().length <= 100) || "Name must be between 2 and 100 characters",
              })}
            />
          </Field>
          <Field label="Phone number" htmlFor="p-phone" error={errors.phoneNumber?.message} hint="10–15 digits, optional leading +">
            <TextInput
              id="p-phone"
              inputMode="tel"
              invalid={!!errors.phoneNumber}
              {...register("phoneNumber", {
                validate: (v) => v.trim() === "" || /^[+]?[0-9]{10,15}$/.test(v.trim()) || "Please provide a valid phone number",
              })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={submitting || !isDirty}>
              {submitting ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Appearance">
        <div className="flex gap-2" role="radiogroup" aria-label="Theme">
          {themes.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={theme === t.value}
              onClick={() => dispatch(setTheme(t.value))}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium",
                theme === t.value ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted",
              )}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Saved in this browser only.</p>
      </Card>

      <Card title="Connection">
        <DetailList
          items={[
            ["API address", <span key="a" className="font-mono text-xs">{API_BASE_URL}</span>],
            ["Live tracking address", <span key="w" className="font-mono text-xs">{getWsUrl()}</span>],
          ]}
        />
        <p className="mt-2 text-xs text-muted-foreground">Set with VITE_API_BASE_URL and VITE_WS_URL at build time.</p>
      </Card>

      <Card title="Session">
        <Button variant="destructive" onClick={() => setConfirmLogout(true)}>
          <LogOut className="size-4" /> Sign out
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmLogout}
        title="Sign out?"
        message="You will need a new one-time code to sign in again."
        confirmLabel="Sign out"
        busy={loggingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          await dispatch(logoutUser());
        }}
      />
    </div>
  );
}
