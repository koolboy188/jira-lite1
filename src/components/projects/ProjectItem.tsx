"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Project = {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  is_archived: boolean;
  is_favorite: boolean;
};

export default function ProjectItem({
  project,
  teamId,
  onUpdate,
}: {
  project: Project;
  teamId: string;
  onUpdate: () => void;
}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(project.name);
  const [editDescription, setEditDescription] = useState(
    project.description || ""
  );
  const [loading, setLoading] = useState(false);
  const [canEdit, setCanEdit] = useState(false);

  useEffect(() => {
    void checkPermissions();
  }, []);

  async function checkPermissions() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    setCanEdit(user?.id === project.owner_id);
  }

  async function handleToggleFavorite() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    if (project.is_favorite) {
      await supabaseBrowserClient
        .from("project_favorites")
        .delete()
        .eq("project_id", project.id)
        .eq("user_id", user.id);
    } else {
      await supabaseBrowserClient.from("project_favorites").insert({
        project_id: project.id,
        user_id: user.id,
      });
    }

    void onUpdate();
  }

  async function handleToggleArchive() {
    if (
      !confirm(
        project.is_archived
          ? "Restore this project?"
          : "Archive this project? Issues will become read-only."
      )
    )
      return;

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    const { error } = await supabaseBrowserClient
      .from("projects")
      .update({ is_archived: !project.is_archived })
      .eq("id", project.id);

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    // Log activity
    await logActivity(
      project.is_archived ? "project_restored" : "project_archived"
    );

    void onUpdate();
  }

  async function logActivity(eventType: string) {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Get project's team_id
    const { data: projectData } = await supabaseBrowserClient
      .from("projects")
      .select("team_id")
      .eq("id", project.id)
      .single();

    if (projectData) {
      await supabaseBrowserClient.from("activity_logs").insert({
        team_id: projectData.team_id,
        actor_id: user.id,
        event_type: eventType,
        target_type: "project",
        target_id: project.id,
      });
    }
  }

  async function handleUpdate() {
    if (editName.length < 1 || editName.length > 100) {
      alert("Project name must be 1-100 characters");
      return;
    }

    if (editDescription.length > 2000) {
      alert("Description must be max 2000 characters");
      return;
    }

    setLoading(true);
    const { error } = await supabaseBrowserClient
      .from("projects")
      .update({
        name: editName.trim(),
        description: editDescription.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);

    if (error) {
      alert("Error: " + error.message);
    } else {
      // Log activity
      await logActivity("project_updated");
      setIsEditing(false);
      void onUpdate();
    }

    setLoading(false);
  }

  async function handleDelete() {
    if (
      !confirm(
        "Are you sure you want to delete this project? All issues will be soft deleted."
      )
    )
      return;

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Get project's team_id before deleting
    const { data: projectData } = await supabaseBrowserClient
      .from("projects")
      .select("team_id")
      .eq("id", project.id)
      .single();

    const { error } = await supabaseBrowserClient
      .from("projects")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", project.id);

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    // Log activity
    if (projectData) {
      await supabaseBrowserClient.from("activity_logs").insert({
        team_id: projectData.team_id,
        actor_id: user.id,
        event_type: "project_deleted",
        target_type: "project",
        target_id: project.id,
      });
    }

    void onUpdate();
  }

  if (isEditing) {
    return (
      <li className="p-3">
        <div className="space-y-2">
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            maxLength={100}
          />
          <textarea
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            maxLength={2000}
            rows={2}
          />
          <div className="flex gap-2">
            <button
              onClick={handleUpdate}
              disabled={loading}
              className="rounded-md bg-black px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60"
            >
              Save
            </button>
            <button
              onClick={() => {
                setIsEditing(false);
                setEditName(project.name);
                setEditDescription(project.description || "");
              }}
              className="rounded-md border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              Cancel
            </button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between p-3 transition-colors hover:bg-zinc-50">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleFavorite}
            className="text-yellow-400 transition-colors hover:text-yellow-600"
            aria-label={project.is_favorite ? "Remove from favorites" : "Add to favorites"}
          >
            {project.is_favorite ? "★" : "☆"}
          </button>
          <Link
            href={`/teams/${teamId}/projects/${project.id}`}
            className="text-sm font-medium text-zinc-900 transition-colors hover:text-zinc-700 hover:underline truncate"
          >
            {project.name}
          </Link>
          {project.is_archived && (
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 whitespace-nowrap">
              Archived
            </span>
          )}
        </div>
        {project.description && (
          <p className="mt-1 text-xs text-zinc-600 line-clamp-2">{project.description}</p>
        )}
      </div>
      <div className="flex items-center gap-2 ml-2 flex-shrink-0">
        {canEdit && (
          <>
            <button
              onClick={() => setIsEditing(true)}
              className="text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              Edit
            </button>
            <button
              onClick={handleToggleArchive}
              className="text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              {project.is_archived ? "Restore" : "Archive"}
            </button>
            <button
              onClick={handleDelete}
              className="text-xs font-medium text-red-600 transition-colors hover:text-red-800"
            >
              Delete
            </button>
          </>
        )}
        <Link
          href={`/teams/${teamId}/projects/${project.id}`}
          className="text-xs font-medium text-blue-600 transition-colors hover:text-blue-800"
        >
          Open
        </Link>
      </div>
    </li>
  );
}

