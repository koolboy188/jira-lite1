"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);

  useEffect(() => {
    // Check environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || supabaseUrl.includes("placeholder") || !supabaseAnonKey || supabaseAnonKey.includes("placeholder")) {
      setSetupError("Environment variables not configured. Please check .env.local file and restart the server.");
    }
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: signInError } =
      await supabaseBrowserClient.auth.signInWithPassword({
        email,
        password,
      });

    if (signInError) {
      setError("Email or password is incorrect");
      setLoading(false);
    } else {
      // Check for redirect parameter
      const redirectTo = searchParams.get("redirect");
      if (redirectTo) {
        router.push(decodeURIComponent(redirectTo));
      } else {
        // Default redirect to dashboard
        router.push("/dashboard");
      }
    }
  };

  const signInWithGoogle = async () => {
    setError(null);
    const redirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/` : "/";
    const { error } = await supabaseBrowserClient.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) setError(error.message);
  };

  if (setupError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
        <div className="w-full max-w-md rounded-lg border border-red-200 bg-red-50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-red-800">
            ⚠️ Setup Required
          </h2>
          <p className="mb-4 text-sm text-red-700">{setupError}</p>
          <div className="space-y-2 text-xs text-red-600">
            <p className="font-medium">Quick Fix:</p>
            <ol className="list-inside list-decimal space-y-1 ml-2">
              <li>Create <code className="bg-red-100 px-1 rounded">.env.local</code> file in project root</li>
              <li>Add your Supabase keys (see SETUP_SUPABASE.md)</li>
              <li>Restart the development server</li>
            </ol>
          </div>
          <Link
            href="/"
            className="mt-4 block w-full rounded bg-red-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-red-700"
          >
            Go to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-xl bg-white p-8 shadow"
        suppressHydrationWarning
      >
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Log in</h1>
        {error && (
          <p className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-700">Email</label>
          <input
            type="email"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-zinc-700">Password</label>
            <Link
              href="/reset-password"
              className="text-xs text-zinc-600 hover:text-zinc-900 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? "Logging in..." : "Log In"}
        </button>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="flex w-full items-center justify-center rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          Continue with Google
        </button>
      </form>
    </div>
  );
}


