"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Activity = {
  id: string;
  event_type: string;
  target_type: string | null;
  target_id: string | null;
  metadata: any;
  created_at: string;
  actor_name: string | null;
  target_name: string | null;
};

export default function TeamActivityPage() {
  const params = useParams<{ teamId: string }>();
  const teamId = params.teamId;

  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 20;

  useEffect(() => {
    void loadActivities();
  }, [teamId, page]);

  async function loadActivities() {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabaseBrowserClient
      .from("activity_logs")
      .select(
        `
        id,
        event_type,
        target_type,
        target_id,
        metadata,
        created_at,
        actor_id,
        profiles!activity_logs_actor_id_fkey(name)
      `
      )
      .eq("team_id", teamId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("Error loading activities:", error);
      setLoading(false);
      return;
    }

    if (data) {
      const activityList = (data as any[]).map((a) => ({
        id: a.id,
        event_type: a.event_type,
        target_type: a.target_type,
        target_id: a.target_id,
        metadata: a.metadata,
        created_at: a.created_at,
        actor_name: a.profiles?.name || null,
        target_name: null, // Could be enhanced to load target names
      }));

      if (page === 1) {
        setActivities(activityList);
      } else {
        setActivities((prev) => [...prev, ...activityList]);
      }

      setHasMore(data.length === pageSize);
    }

    setLoading(false);
  }

  function formatActivity(activity: Activity): string {
    const actor = activity.actor_name || "Someone";
    const metadata = activity.metadata || {};

    switch (activity.event_type) {
      case "member_joined":
        return `${actor} joined the team`;
      case "member_left":
        return `${actor} left the team`;
      case "member_kicked":
        return `${actor} removed a member`;
      case "role_changed":
        return `${actor} changed role to ${metadata.new_role || "unknown"}`;
      case "project_created":
        return `${actor} created a project`;
      case "project_deleted":
        return `${actor} deleted a project`;
      case "project_archived":
        return `${actor} archived a project`;
      case "project_restored":
        return `${actor} restored a project`;
      case "team_updated":
        return `${actor} updated team information`;
      default:
        return `${actor} performed ${activity.event_type}`;
    }
  }

  if (loading && page === 1) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading activity...</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold">Team Activity Log</h1>

      <div className="space-y-2">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className="rounded border bg-white p-3"
          >
            <p className="text-sm">{formatActivity(activity)}</p>
            <p className="mt-1 text-xs text-zinc-400">
              {new Date(activity.created_at).toLocaleString()}
            </p>
          </div>
        ))}
        {activities.length === 0 && (
          <p className="text-sm text-zinc-400">No activity yet</p>
        )}
        {hasMore && (
          <button
            onClick={() => {
              setPage((prev) => prev + 1);
              void loadActivities();
            }}
            className="w-full rounded border px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
          >
            Load More
          </button>
        )}
      </div>
    </div>
  );
}

