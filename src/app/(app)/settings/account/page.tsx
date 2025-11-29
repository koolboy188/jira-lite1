"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

export default function AccountDeletionPage() {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ownedTeams, setOwnedTeams] = useState<any[]>([]);
  const [isOAuthUser, setIsOAuthUser] = useState(false);

  useEffect(() => {
    void loadData();
  }, []);

  async function loadData() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    // Check if OAuth user
    const { data: { user: userData } } = await supabaseBrowserClient.auth.getUser();
    setIsOAuthUser(userData?.app_metadata?.provider === "google");

    // Check for owned teams
    const { data: teams } = await supabaseBrowserClient
      .from("teams")
      .select("id, name")
      .eq("owner_id", user.id)
      .is("deleted_at", null);

    setOwnedTeams(teams || []);
    setLoading(false);
  }

  async function handleDelete() {
    if (confirmText !== "DELETE") {
      setError('Please type "DELETE" to confirm');
      return;
    }

    if (!isOAuthUser && !password) {
      setError("Please enter your password");
      return;
    }

    if (ownedTeams.length > 0) {
      setError(
        "Please delete owned teams or transfer ownership first. You cannot delete your account while you own teams."
      );
      return;
    }

    setDeleting(true);
    setError(null);

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Verify password for non-OAuth users
    if (!isOAuthUser) {
      const { error: verifyError } =
        await supabaseBrowserClient.auth.signInWithPassword({
          email: user.email!,
          password: password,
        });

      if (verifyError) {
        setError("Password is incorrect");
        setDeleting(false);
        return;
      }
    }

    // Soft delete profile
    const { error: deleteError } = await supabaseBrowserClient
      .from("profiles")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", user.id);

    if (deleteError) {
      setError(deleteError.message);
      setDeleting(false);
      return;
    }

    // Sign out
    await supabaseBrowserClient.auth.signOut();
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-red-600">
        Delete Account
      </h1>

      <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4">
        <p className="mb-2 text-sm font-semibold text-red-800">
          Warning: This action cannot be undone
        </p>
        <p className="text-sm text-red-700">
          Deleting your account will permanently remove all your data including
          teams, projects, and issues you own. This action is irreversible.
        </p>
      </div>

      {ownedTeams.length > 0 && (
        <div className="mb-6 rounded-md border border-yellow-200 bg-yellow-50 p-4">
          <p className="mb-2 text-sm font-semibold text-yellow-800">
            Cannot delete account
          </p>
          <p className="mb-2 text-sm text-yellow-700">
            You own the following teams. Please delete them or transfer ownership
            first:
          </p>
          <ul className="list-disc pl-5 text-sm text-yellow-700">
            {ownedTeams.map((team) => (
              <li key={team.id}>{team.name}</li>
            ))}
          </ul>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleDelete();
        }}
        className="space-y-4"
      >
        {!isOAuthUser && (
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-zinc-700">
              Password *
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-zinc-700">
            Type <span className="font-mono font-bold">DELETE</span> to confirm
            *
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            required
            placeholder="DELETE"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={deleting || ownedTeams.length > 0}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {deleting ? "Deleting..." : "Delete Account"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

