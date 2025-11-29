"use client";

import { useEffect, useState, FormEvent } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import Link from "next/link";

type Team = {
  id: string;
  name: string;
};

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTeams = async () => {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();
      if (!user) return;

      const { data, error } = await supabaseBrowserClient
        .from("teams")
        .select("id, name, team_members!inner(user_id)")
        .eq("team_members.user_id", user.id)
        .is("deleted_at", null);

      if (error) {
        setError(error.message);
        return;
      }

      setTeams(
        (data ?? []).map((row: any) => ({
          id: row.id,
          name: row.name,
        }))
      );
    };

    void loadTeams();
  }, []);

  const onCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) {
      setError("You must be logged in.");
      setLoading(false);
      return;
    }

    if (name.length < 1 || name.length > 50) {
      setError("Team name must be 1-50 characters.");
      setLoading(false);
      return;
    }

    const profileRes = await supabaseBrowserClient
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileRes.error) {
      setError(profileRes.error.message);
      setLoading(false);
      return;
    }

    const { data: team, error: teamError } = await supabaseBrowserClient
      .from("teams")
      .insert({
        name,
        owner_id: user.id,
      })
      .select("id, name")
      .single();

    if (teamError || !team) {
      setError(teamError?.message ?? "Failed to create team");
      setLoading(false);
      return;
    }

    const { error: memberError } = await supabaseBrowserClient
      .from("team_members")
      .insert({
        team_id: team.id,
        user_id: user.id,
        role: "OWNER",
      });

    if (memberError) {
      setError(memberError.message);
    } else {
      setTeams((prev) => [...prev, { id: team.id, name: team.name }]);
      setName("");
    }

    setLoading(false);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">Teams</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Create and manage teams you belong to.
        </p>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={onCreateTeam} className="flex gap-2">
        <input
          className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          placeholder="Team name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? "Creating..." : "Create Team"}
        </button>
      </form>

      <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
        {teams.map((team) => (
          <li key={team.id} className="flex items-center justify-between p-3">
            <span className="text-sm font-medium text-zinc-900">{team.name}</span>
            <div className="flex gap-2">
              <Link
                href={`/teams/${team.id}/projects`}
                className="text-xs font-medium text-blue-600 transition-colors hover:text-blue-800"
              >
                Projects
              </Link>
              <Link
                href={`/teams/${team.id}/members`}
                className="text-xs font-medium text-blue-600 transition-colors hover:text-blue-800"
              >
                Members
              </Link>
            </div>
          </li>
        ))}
        {teams.length === 0 && (
          <li className="p-3 text-sm text-zinc-500">No teams yet.</li>
        )}
      </ul>
    </div>
  );
}


