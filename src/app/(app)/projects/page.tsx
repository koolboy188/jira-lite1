"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Project = {
  id: string;
  name: string;
  description: string | null;
  team_id: string;
  team_name: string;
  is_archived: boolean;
  is_favorite: boolean;
  issue_count: number;
};

export default function AllProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    void loadProjects();
  }, []);

  async function loadProjects() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    try {
      // Get all teams user belongs to
      const { data: teamMemberships } = await supabaseBrowserClient
        .from("team_members")
        .select("team_id")
        .eq("user_id", user.id)
        .is("deleted_at", null);

      if (!teamMemberships || teamMemberships.length === 0) {
        setProjects([]);
        setLoading(false);
        return;
      }

      const teamIds = teamMemberships.map((tm) => tm.team_id);

      // Load all projects from user's teams
      const { data: projectsData, error: projectsError } = await supabaseBrowserClient
        .from("projects")
        .select(`
          id,
          name,
          description,
          team_id,
          is_archived,
          teams!inner(name)
        `)
        .in("team_id", teamIds)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (projectsError) {
        setError(projectsError.message);
        setLoading(false);
        return;
      }

      // Load favorites
      const projectIds = (projectsData || []).map((p: any) => p.id);
      const { data: favoritesData } = await supabaseBrowserClient
        .from("project_favorites")
        .select("project_id")
        .eq("user_id", user.id)
        .in("project_id", projectIds);

      const favoriteIds = new Set(
        (favoritesData || []).map((f: any) => f.project_id)
      );

      // Load issue counts
      const projectsWithDetails = await Promise.all(
        (projectsData || []).map(async (project: any) => {
          const { data: issuesData } = await supabaseBrowserClient
            .from("issues")
            .select("id")
            .eq("project_id", project.id)
            .is("deleted_at", null);

          return {
            id: project.id,
            name: project.name,
            description: project.description,
            team_id: project.team_id,
            team_name: project.teams.name,
            is_archived: project.is_archived,
            is_favorite: favoriteIds.has(project.id),
            issue_count: issuesData?.length || 0,
          };
        })
      );

      // Sort: favorites first, then by created_at desc
      projectsWithDetails.sort((a, b) => {
        if (a.is_favorite && !b.is_favorite) return -1;
        if (!a.is_favorite && b.is_favorite) return 1;
        return 0;
      });

      setProjects(projectsWithDetails);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const filteredProjects = projects.filter((project) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      project.name.toLowerCase().includes(query) ||
      project.team_name.toLowerCase().includes(query) ||
      (project.description && project.description.toLowerCase().includes(query))
    );
  });

  if (loading) {
    return (
      <div className="p-4 sm:p-6">
        <p className="text-sm font-medium text-zinc-600">Loading projects...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">All Projects</h1>
          <p className="mt-1 text-sm text-zinc-600">
            View and manage all projects you have access to
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search projects by name, team, or description..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-4 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />
      </div>

      {/* Projects List */}
      <div className="space-y-2">
        {filteredProjects.length === 0 ? (
          <div className="rounded-md border border-zinc-200 bg-white p-8 text-center">
            <p className="text-sm text-zinc-500">
              {searchQuery ? "No projects found matching your search." : "No projects yet."}
            </p>
          </div>
        ) : (
          filteredProjects.map((project) => (
            <Link
              key={project.id}
              href={`/teams/${project.team_id}/projects/${project.id}`}
              className="block rounded-md border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:border-zinc-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {project.is_favorite && (
                      <span className="text-yellow-400">★</span>
                    )}
                    <h3 className="text-sm font-semibold text-zinc-900">{project.name}</h3>
                    {project.is_archived && (
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                        Archived
                      </span>
                    )}
                  </div>
                  {project.description && (
                    <p className="mt-1 text-xs text-zinc-600 line-clamp-2">{project.description}</p>
                  )}
                  <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
                    <span>Team: {project.team_name}</span>
                    <span>•</span>
                    <span>{project.issue_count} issues</span>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

