"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState<"request" | "reset">("request");
  const [checkingSession, setCheckingSession] = useState(true);

  const token = searchParams.get("token");

  useEffect(() => {
    // Check if user has a recovery session (from email link)
    const checkRecoverySession = async () => {
      try {
        // Check URL hash for Supabase recovery token
        // Supabase redirects with: #access_token=...&type=recovery
        if (typeof window !== "undefined") {
          const hash = window.location.hash;
          const hasRecoveryHash = hash.includes("type=recovery") || hash.includes("access_token");
          
          if (hasRecoveryHash) {
            // Immediately show reset form when recovery hash is detected
            setStep("reset");
            
            // Supabase will automatically process the hash and create a session
            // Listen for auth state changes to ensure session is ready
            const { data: { subscription } } = supabaseBrowserClient.auth.onAuthStateChange((event, session) => {
              if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
                // Session is ready, form is already shown
                setCheckingSession(false);
                subscription.unsubscribe();
              }
            });

            // Fallback: check session after a delay
            setTimeout(async () => {
              const { data: { session } } = await supabaseBrowserClient.auth.getSession();
              setCheckingSession(false);
              subscription.unsubscribe();
            }, 1000);

            return;
          }
        }

        // Check for token in query params (fallback)
        if (token) {
          setStep("reset");
          setCheckingSession(false);
          return;
        }

        // Check for existing session (user might already be authenticated from recovery)
        const { data: { session } } = await supabaseBrowserClient.auth.getSession();
        if (session) {
          setStep("reset");
        }
        setCheckingSession(false);
      } catch (err) {
        console.error("Error checking session:", err);
        setCheckingSession(false);
      }
    };

    void checkRecoverySession();
  }, [token]);

  async function handleRequestReset(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }

    setLoading(true);

    const { error: resetError } =
      await supabaseBrowserClient.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

    if (resetError) {
      setError(resetError.message);
    } else {
      setSuccess(true);
    }

    setLoading(false);
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword.length < 6 || newPassword.length > 100) {
      setError("Password must be between 6 and 100 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    const { error: updateError } = await supabaseBrowserClient.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    }

    setLoading(false);
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
        <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow">
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
        <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow">
          <h1 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-900">Reset Password</h1>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-zinc-700">
                New Password *
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                maxLength={100}
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
              <p className="text-xs text-zinc-500">6-100 characters</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-zinc-700">
                Confirm New Password *
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                maxLength={100}
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                Password reset successfully! Redirecting to login...
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
      <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-900">Reset Password</h1>

        <form onSubmit={handleRequestReset} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-zinc-700">Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              Password reset link has been sent to your email. Please check your
              inbox and click the link to reset your password.
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link
            href="/login"
            className="text-sm text-zinc-600 transition-colors hover:text-zinc-900"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

