import { ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { authApi } from "~/services/api/auth.api";
import { getApiErrorMessage } from "~/services/api/client";
import { useAppDispatch, useAppSelector } from "~/store/hooks";
import { restoreSession, verifyOtpLogin } from "~/store/slices/authSlice";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function meta() {
  return [{ title: "Sign in · RouteSync Admin" }];
}

export default function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);
  const notice = useAppSelector((s) => s.auth.notice);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // An existing valid admin session skips the form.
  useEffect(() => {
    if (status === "idle") void dispatch(restoreSession());
    if (status === "authenticated") navigate("/admin", { replace: true });
  }, [status, dispatch, navigate]);

  const handleSendOtp = async () => {
    if (loading) return;
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await authApi.sendEmailOtp({ email: value });
      setOtpSent(true);
      setOtp("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to send the code. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (loading) return;
    if (!/^\d{6}$/.test(otp)) {
      setError("The code must be exactly 6 digits.");
      return;
    }
    setLoading(true);
    setError("");
    const result = await dispatch(verifyOtpLogin({ email: email.trim(), otp }));
    setLoading(false);
    if (verifyOtpLogin.rejected.match(result)) {
      setError(result.payload ?? "Invalid code. Please try again.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="rounded-xl border bg-card p-8">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck className="size-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight">RouteSync Admin</h1>
            <p className="mt-2 text-sm text-muted-foreground">Secure access to the public transport operations console</p>
          </div>

          {notice && !error && (
            <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" role="status">
              {notice}
            </p>
          )}

          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void (otpSent ? handleVerifyOtp() : handleSendOtp());
            }}
            noValidate
          >
            {!otpSent ? (
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium">
                  Administrator email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="otp" className="mb-2 block text-sm font-medium">
                  One-time code
                </label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  autoFocus
                  className="h-12 w-full rounded-lg border border-input bg-background text-center text-xl font-semibold tracking-[0.5em] outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25"
                />
                <p className="mt-2 text-xs text-muted-foreground">Code sent to {email}</p>
              </div>
            )}

            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {otpSent ? (loading ? "Verifying…" : "Verify & continue") : loading ? "Sending code…" : "Send code"}
              {!loading && !otpSent && <ArrowRight className="size-4" />}
            </button>

            {otpSent && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <button
                  type="button"
                  className="hover:text-foreground"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp("");
                    setError("");
                  }}
                >
                  Use a different email
                </button>
                <button type="button" className="hover:text-foreground disabled:opacity-50" disabled={loading} onClick={() => void handleSendOtp()}>
                  Resend code
                </button>
              </div>
            )}
          </form>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">RouteSync · Real-time public transport management</p>
      </div>
    </main>
  );
}
