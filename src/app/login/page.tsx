"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, UserPlus } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useStore();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [resetStep, setResetStep] = useState<"request" | "confirm">("request");
  const [resetOtp, setResetOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Invalid credentials");
        } else {
          showToast(`Welcome back, ${data.user.fullName}!`);
          router.push(data.user.role === "admin" ? "/admin" : "/account");
          router.refresh();
        }
      } else if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, phone, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Could not create account");
        } else {
          showToast("Account created!");
          router.push("/account");
          router.refresh();
        }
      } else if (resetStep === "request") {
        const res = await fetch("/api/auth/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "request", email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Could not send OTP");
        } else {
          setResetToken(data.resetToken || "");
          setDevOtpHint(data.devPreviewOtp || "");
          setMessage(data.message);
          setResetStep("confirm");
        }
      } else {
        const res = await fetch("/api/auth/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "confirm",
            email,
            otp: resetOtp,
            resetToken,
            newPassword: password,
          }),
        });
        const data = await res.json();
        if (!res.ok) setError(data.error || "Reset failed");
        else {
          setMessage(data.message);
          setResetStep("request");
          setResetOtp("");
          setDevOtpHint("");
          setMode("login");
        }
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-ivory-300 bg-white p-6 sm:p-8 shadow-card dark:border-ink-700/60 dark:bg-[#201B18]">
        <div className="flex gap-2 rounded-xl bg-ivory-100 p-1 text-xs font-bold dark:bg-[#292320]">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 rounded-lg py-2 ${
              mode === "login" ? "bg-maroon-600 text-white" : "text-ink-700 dark:text-ivory-200"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            className={`flex-1 rounded-lg py-2 ${
              mode === "signup" ? "bg-maroon-600 text-white" : "text-ink-700 dark:text-ivory-200"
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("reset");
              setResetStep("request");
              setError("");
            }}
            className={`flex-1 rounded-lg py-2 ${
              mode === "reset" ? "bg-maroon-600 text-white" : "text-ink-700 dark:text-ivory-200"
            }`}
          >
            Reset
          </button>
        </div>

        <h1 className="mt-6 font-serif text-2xl font-bold text-ink-900 dark:text-ivory-50">
          {mode === "login"
            ? "Sign In to R K & Sons"
            : mode === "signup"
              ? "Create Customer Account"
              : "Reset Password via OTP"}
        </h1>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
            {message}
            {devOtpHint && (
              <span className="mt-1 block font-mono font-bold">
                Dev Preview OTP: {devOtpHint}
              </span>
            )}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <label className="block text-xs font-bold">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your Name"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold">10-Digit Mobile</label>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="9839012345"
                  className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
            />
          </div>

          {mode === "reset" && resetStep === "confirm" && (
            <div>
              <label className="block text-xs font-bold">6-Digit OTP</label>
              <input
                required
                inputMode="numeric"
                maxLength={6}
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit OTP"
                className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 font-mono text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
          )}

          {(mode !== "reset" || resetStep === "confirm") && (
            <div>
              <label className="block text-xs font-bold">
                {mode === "reset" ? "New Password" : "Password"}
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1 h-11 w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 text-base sm:text-sm dark:border-ink-700 dark:bg-[#292320]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-maroon-600 text-sm font-bold text-white hover:bg-maroon-700 disabled:opacity-60"
          >
            {mode === "login" ? (
              <LogIn className="h-4 w-4" />
            ) : mode === "signup" ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : mode === "signup"
                  ? "Create Account"
                  : resetStep === "request"
                    ? "Send 6-Digit Reset OTP"
                    : "Verify OTP & Update Password"}
          </button>
        </form>

        {(process.env.NODE_ENV !== "production" ||
          process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS === "true") && (
          <div className="mt-6 rounded-2xl border border-ivory-200 bg-ivory-50 p-3.5 text-xs text-ink-600 dark:border-ink-700 dark:bg-[#292320] dark:text-ink-300">
            <p className="font-bold text-ink-900 dark:text-ivory-100">Demo Preview Credentials:</p>
            <p className="mt-1">Customer: <code>customer@rkandsons.in</code> / <code>Customer@123</code></p>
            <p>Admin: <code>admin@rkandsons.in</code> / <code>RkSons@Tanda2026</code></p>
          </div>
        )}
      </div>
    </div>
  );
}
