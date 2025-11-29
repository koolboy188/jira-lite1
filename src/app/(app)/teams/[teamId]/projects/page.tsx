"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import ProjectItem from "@/components/projects/ProjectItem";

type Project = {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  is_archived: boolean;
  is_favorite: boolean;
};

export default function TeamProjectsPage() {
  const params = useParams<{ teamId: string }>();
  const teamId = params.teamId;

  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadProjects();
  }, [teamId]);

  async function loadProjects() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Load projects with favorites
    const { data: projectsData, error } = await supabaseBrowserClient
      .from("projects")
      .select("id, name, description, owner_id, is_archived")
      .eq("team_id", teamId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    // Load favorites
    const { data: favoritesData } = await supabaseBrowserClient
      .from("project_favorites")
      .select("project_id")
      .eq("user_id", user.id)
      .in(
        "project_id",
        (projectsData || []).map((p) => p.id)
      );

    const favoriteIds = new Set(
      (favoritesData || []).map((f: any) => f.project_id)
    );

    const projectsWithFavorites = (projectsData || []).map((p) => ({
      ...p,
      is_favorite: favoriteIds.has(p.id),
    })) as Project[];

    // Sort: favorites first, then by created_at desc
    projectsWithFavorites.sort((a, b) => {
      if (a.is_favorite && !b.is_favorite) return -1;
      if (!a.is_favorite && b.is_favorite) return 1;
      return 0;
    });

    setProjects(projectsWithFavorites);
  }

  const onCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (name.length < 1 || name.length > 100) {
      setError("Project name must be 1-100 characters.");
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) {
      setError("You must be logged in.");
      setLoading(false);
      return;
    }

    // Check project limit (max 15 per team)
    const { data: existingProjects } = await supabaseBrowserClient
      .from("projects")
      .select("id")
      .eq("team_id", teamId)
      .is("deleted_at", null);

    if (existingProjects && existingProjects.length >= 15) {
      setError("Maximum 15 projects per team");
      setLoading(false);
      return;
    }

    const { data: project, error: insertError } = await supabaseBrowserClient
      .from("projects")
      .insert({
        team_id: teamId,
        owner_id: user.id,
        name,
        description: description || null,
      })
      .select("id, name, description, owner_id, is_archived")
      .single();

    if (insertError || !project) {
      setError(insertError?.message ?? "Failed to create project");
      setLoading(false);
      return;
    }

    // Create default statuses
    const defaultStatuses = [
      { name: "Backlog", position: 0, is_default: true },
      { name: "In Progress", position: 1, is_default: true },
      { name: "Done", position: 2, is_default: true },
    ];

    for (const status of defaultStatuses) {
      await supabaseBrowserClient.from("project_statuses").insert({
        project_id: project.id,
        name: status.name,
        position: status.position,
        is_default: status.is_default,
      });
    }

    // Log activity
    await logActivity("project_created", project.id);

    // Get team members to notify (optional - can be enhanced)
    // For now, just log the activity

    void loadProjects();
    setName("");
    setDescription("");
    setLoading(false);
  }

  async function logActivity(eventType: string, projectId: string) {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    await supabaseBrowserClient.from("activity_logs").insert({
      team_id: teamId,
      actor_id: user.id,
      event_type: eventType,
      target_type: "project",
      target_id: projectId,
    });
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Projects</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Create and manage projects for this team.
        </p>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={onCreateProject} className="space-y-3 rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-zinc-700">Project name</label>
          <input
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-zinc-700">Description</label>
          <textarea
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={3}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? "Creating..." : "Create Project"}
        </button>
      </form>

      <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
        {projects
          .filter((p) => !p.is_archived)
          .map((project) => (
            <ProjectItem
              key={project.id}
              project={project}
              teamId={teamId}
              onUpdate={loadProjects}
            />
          ))}
        {projects.filter((p) => !p.is_archived).length === 0 && (
          <li className="p-3 text-sm text-zinc-500">No active projects yet.</li>
        )}
      </ul>

      {projects.filter((p) => p.is_archived).length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-zinc-700">
            Archived Projects
          </h3>
          <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white opacity-60">
            {projects
              .filter((p) => p.is_archived)
              .map((project) => (
                <ProjectItem
                  key={project.id}
                  project={project}
                  teamId={teamId}
                  onUpdate={loadProjects}
                />
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}


