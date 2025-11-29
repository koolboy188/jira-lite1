"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function SetupChecker({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    // Check if environment variables are set
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || supabaseUrl.includes("placeholder") || !supabaseAnonKey || supabaseAnonKey.includes("placeholder")) {
      setHasError(true);
      setErrorMessage("Environment variables are not configured. Please check your .env.local file.");
      return;
    }

    // Test Supabase connection
    const testConnection = async () => {
      try {
        const response = await fetch(`${supabaseUrl}/rest/v1/`, {
          headers: {
            apikey: supabaseAnonKey,
          },
        });
        
        if (!response.ok && response.status !== 404) {
          setHasError(true);
          setErrorMessage("Cannot connect to Supabase. Please check your API keys.");
        }
      } catch (error) {
        setHasError(true);
        setErrorMessage("Cannot connect to Supabase. Please check your configuration.");
      }
    };

    void testConnection();
  }, []);

  if (hasError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
        <div className="w-full max-w-md rounded-lg border border-red-200 bg-red-50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-red-800">
            Setup Required
          </h2>
          <p className="mb-4 text-sm text-red-700">{errorMessage}</p>
          <div className="space-y-2 text-xs text-red-600">
            <p className="font-medium">Please ensure:</p>
            <ul className="list-inside list-disc space-y-1">
              <li>File <code className="bg-red-100 px-1 rounded">.env.local</code> exists in the project root</li>
              <li><code>NEXT_PUBLIC_SUPABASE_URL</code> is set correctly</li>
              <li><code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> is set correctly</li>
              <li>Development server has been restarted after creating .env.local</li>
            </ul>
          </div>
          <div className="mt-4 space-y-2">
            <Link
              href="/"
              className="block w-full rounded bg-red-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-red-700"
            >
              Go to Home
            </Link>
            <p className="text-xs text-red-600">
              See <Link href="https://github.com" className="underline">SETUP_SUPABASE.md</Link> for detailed instructions.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

