"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import Link from "next/link";

type Team = {
  id: string;
  name: string;
  owner_id: string;
};

type CurrentUserRole = {
  role: "OWNER" | "ADMIN" | "MEMBER" | null;
  user_id: string | null;
};

export default function TeamDetailPage() {
  const params = useParams<{ teamId: string }>();
  const router = useRouter();
  const teamId = params.teamId;

  const [team, setTeam] = useState<Team | null>(null);
  const [currentUserRole, setCurrentUserRole] =
    useState<CurrentUserRole>({
      role: null,
      user_id: null,
    });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    void loadData();
  }, [teamId]);

  async function loadData() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Load team
    const { data: teamData } = await supabaseBrowserClient
      .from("teams")
      .select("id, name, owner_id")
      .eq("id", teamId)
      .is("deleted_at", null)
      .single();

    if (!teamData) {
      setError("Team not found");
      setLoading(false);
      return;
    }

    setTeam(teamData as Team);
    setEditName(teamData.name);

    // Load current user's role
    const { data: userMember } = await supabaseBrowserClient
      .from("team_members")
      .select("role, user_id")
      .eq("team_id", teamId)
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .single();

    if (userMember) {
      setCurrentUserRole({
        role: userMember.role,
        user_id: user.id,
      });
    }

    setLoading(false);
  }

  async function handleUpdate() {
    if (editName.length < 1 || editName.length > 50) {
      alert("Team name must be 1-50 characters");
      return;
    }

    const { error: updateError } = await supabaseBrowserClient
      .from("teams")
      .update({
        name: editName.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", teamId);

    if (updateError) {
      alert("Error: " + updateError.message);
      return;
    }

    // Log activity
    await logActivity("team_updated");

    setTeam({ ...team!, name: editName.trim() });
    setIsEditing(false);
  }

  async function handleDelete() {
    if (
      !confirm(
        "Are you sure you want to delete this team? All projects and issues will be soft deleted."
      )
    )
      return;

    const { error: deleteError } = await supabaseBrowserClient
      .from("teams")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", teamId);

    if (deleteError) {
      alert("Error: " + deleteError.message);
      return;
    }

    router.push("/teams");
  }

  async function logActivity(eventType: string, metadata: any = {}) {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    await supabaseBrowserClient.from("activity_logs").insert({
      team_id: teamId,
      actor_id: user.id,
      event_type: eventType,
      target_type: "team",
      target_id: teamId,
      metadata,
    });
  }

  const canEdit = currentUserRole.role === "OWNER" || currentUserRole.role === "ADMIN";
  const isOwner = currentUserRole.role === "OWNER";

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading team...</p>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">{error ?? "Team not found"}</p>
        <button
          onClick={() => router.push("/teams")}
          className="mt-2 rounded bg-black px-4 py-2 text-sm text-white"
        >
          Back to Teams
        </button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        {isEditing ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="rounded border px-3 py-2 text-xl font-semibold"
              maxLength={50}
            />
            <button
              onClick={handleUpdate}
              className="rounded bg-black px-3 py-2 text-sm text-white"
            >
              Save
            </button>
            <button
              onClick={() => {
                setIsEditing(false);
                setEditName(team.name);
              }}
              className="rounded border px-3 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-semibold">{team.name}</h1>
            {canEdit && (
              <div className="flex gap-2">
                <button
                  onClick={() => setIsEditing(true)}
                  className="rounded border px-3 py-2 text-sm"
                >
                  Edit Name
                </button>
                {isOwner && (
                  <button
                    onClick={handleDelete}
                    className="rounded bg-red-600 px-3 py-2 text-sm text-white"
                  >
                    Delete Team
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="mb-6 flex gap-4 border-b">
        <Link
          href={`/teams/${teamId}/projects`}
          className="border-b-2 border-black px-4 py-2 text-sm font-medium"
        >
          Projects
        </Link>
        <Link
          href={`/teams/${teamId}/members`}
          className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900"
        >
          Members
        </Link>
        <Link
          href={`/teams/${teamId}/activity`}
          className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900"
        >
          Activity Log
        </Link>
        <Link
          href={`/teams/${teamId}/stats`}
          className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900"
        >
          Statistics
        </Link>
      </div>

      <div className="rounded border bg-white p-4">
        <p className="text-sm text-zinc-600">
          Team ID: <span className="font-mono text-xs">{team.id}</span>
        </p>
        <p className="mt-2 text-sm text-zinc-600">
          Use the navigation above to manage projects, members, and view activity.
        </p>
      </div>
    </div>
  );
}

