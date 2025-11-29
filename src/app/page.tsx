"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SetupChecker } from "@/components/SetupChecker";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

function HomeContent() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in, redirect to dashboard
    const checkAuth = async () => {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();
      if (user) {
        router.push("/dashboard");
      }
    };
    void checkAuth();
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
      <main className="w-full max-w-md rounded-xl border bg-white p-8 shadow" suppressHydrationWarning>
        <h1 className="mb-4 text-2xl font-bold tracking-tight text-zinc-900">
          Jira Lite AI
        </h1>
        <p className="mb-6 text-sm text-zinc-600">
          AI-Powered Issue Tracking Application
        </p>
        
        <div className="space-y-3">
          <Link
            href="/login"
            className="block w-full rounded-md bg-black px-4 py-2 text-center text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="block w-full rounded-md border border-zinc-300 px-4 py-2 text-center text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Sign Up
          </Link>
        </div>

      </main>
    </div>
  );
}

export default function Home() {
  return (
    <SetupChecker>
      <HomeContent />
    </SetupChecker>
  );
}
