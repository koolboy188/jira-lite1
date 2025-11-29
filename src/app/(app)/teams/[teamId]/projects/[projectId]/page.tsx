"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import KanbanBoard from "@/components/kanban/KanbanBoard";
import IssueListView from "@/components/issues/IssueListView";
import MarkdownRenderer from "@/components/ui/MarkdownRenderer";

type Project = {
  id: string;
  name: string;
  description: string | null;
  team_id: string;
  is_archived: boolean;
};

type IssueStats = {
  status_id: string;
  status_name: string;
  count: number;
};

export default function ProjectDetailPage() {
  const params = useParams<{ teamId: string; projectId: string }>();
  const router = useRouter();
  const teamId = params.teamId;
  const projectId = params.projectId;

  const [project, setProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<IssueStats[]>([]);
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProject = async () => {
      const { data: proj, error: projError } = await supabaseBrowserClient
        .from("projects")
        .select("id, name, description, team_id, is_archived")
        .eq("id", projectId)
        .is("deleted_at", null)
        .single();

      if (projError || !proj) {
        setError(projError?.message ?? "Project not found");
        setLoading(false);
        return;
      }

      setProject(proj as Project);

      // Load issue stats by status
      const { data: statusData, error: statusError } = await supabaseBrowserClient
        .from("project_statuses")
        .select("id, name")
        .eq("project_id", projectId)
        .order("position", { ascending: true });

      if (statusError) {
        setError(statusError.message);
        setLoading(false);
        return;
      }

      const statusIds = (statusData || []).map((s) => s.id);
      if (statusIds.length === 0) {
        setLoading(false);
        return;
      }

      const { data: issuesData, error: issuesError } = await supabaseBrowserClient
        .from("issues")
        .select("status_id")
        .eq("project_id", projectId)
        .in("status_id", statusIds)
        .is("deleted_at", null);

      if (issuesError) {
        setError(issuesError.message);
        setLoading(false);
        return;
      }

      const counts: Record<string, number> = {};
      (issuesData || []).forEach((issue) => {
        counts[issue.status_id] = (counts[issue.status_id] || 0) + 1;
      });

      const statsData: IssueStats[] = (statusData || []).map((status) => ({
        status_id: status.id,
        status_name: status.name,
        count: counts[status.id] || 0,
      }));

      setStats(statsData);
      setLoading(false);
    };

    if (projectId) void loadProject();
  }, [projectId]);

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading project...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">{error ?? "Project not found"}</p>
        <button
          onClick={() => router.push(`/teams/${teamId}/projects`)}
          className="mt-2 rounded bg-black px-4 py-2 text-sm text-white"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <div className="border-b border-zinc-200 bg-white p-3 sm:p-4">
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <h1 className="text-lg font-semibold tracking-tight text-zinc-900 sm:text-xl">{project.name}</h1>
            {project.description && (
              <div className="mt-1 text-xs text-zinc-600 sm:text-sm">
                <MarkdownRenderer content={project.description} />
              </div>
            )}
          </div>
          {!project.is_archived ? (
            <button
              onClick={() => router.push(`/teams/${teamId}/projects/${projectId}/issues/new`)}
              className="w-full rounded-md bg-black px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 sm:w-auto sm:px-4 sm:text-sm"
            >
              + New Issue
            </button>
          ) : (
            <span className="rounded-md bg-yellow-100 px-3 py-2 text-xs font-medium text-yellow-800 sm:px-4 sm:text-sm">
              Archived (Read-only)
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode("kanban")}
              className={`rounded-md px-2 py-1 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                viewMode === "kanban"
                  ? "bg-black text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`rounded-md px-2 py-1 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                viewMode === "list"
                  ? "bg-black text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              List
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-600 sm:gap-4 sm:text-sm">
            {stats.map((stat) => (
              <span key={stat.status_id} className="whitespace-nowrap">
                {stat.status_name}: <span className="font-semibold text-zinc-900">{stat.count}</span>
              </span>
            ))}
            {!project.is_archived && (
              <Link
                href={`/teams/${teamId}/projects/${projectId}/settings/statuses`}
                className="whitespace-nowrap rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 sm:px-3"
              >
                + Add Column
              </Link>
            )}
          </div>
        </div>
      </div>

      {project.is_archived && (
        <div className="border-b border-yellow-200 bg-yellow-50 px-4 py-2">
          <p className="text-sm font-medium text-yellow-800">
            ⚠️ This project is archived. All issues are read-only.
          </p>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {viewMode === "kanban" ? (
          <KanbanBoard projectId={projectId} teamId={teamId} isArchived={project.is_archived} />
        ) : (
          <IssueListView projectId={projectId} teamId={teamId} isArchived={project.is_archived} />
        )}
      </div>
    </div>
  );
}

