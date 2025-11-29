"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type SearchResult = {
  type: "issue" | "project" | "team";
  id: string;
  title: string;
  description?: string;
  team_id?: string;
  team_name?: string;
  project_id?: string;
  project_name?: string;
};

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "issues" | "projects" | "teams">("all");

  useEffect(() => {
    if (query) {
      void performSearch();
    }
  }, [query, activeTab]);

  async function performSearch() {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const allResults: SearchResult[] = [];

    try {
      // Get user's teams
      const { data: teamMemberships } = await supabaseBrowserClient
        .from("team_members")
        .select("team_id")
        .eq("user_id", user.id)
        .is("deleted_at", null);

      if (teamMemberships) {
        const teamIds = teamMemberships.map((tm) => tm.team_id);

        // Search Issues
        if (activeTab === "all" || activeTab === "issues") {
          // First get projects in user's teams
          const { data: projectsData } = await supabaseBrowserClient
            .from("projects")
            .select("id")
            .in("team_id", teamIds)
            .is("deleted_at", null);

          if (projectsData && projectsData.length > 0) {
            const projectIds = projectsData.map((p) => p.id);
            
            const { data: issuesData } = await supabaseBrowserClient
              .from("issues")
              .select(`
                id,
                title,
                description,
                project_id,
                projects!inner(name, team_id, teams!inner(name))
              `)
              .in("project_id", projectIds)
              .is("deleted_at", null)
              .ilike("title", `%${query}%`)
              .limit(20);

            if (issuesData) {
              (issuesData as any[]).forEach((issue) => {
                allResults.push({
                  type: "issue",
                  id: issue.id,
                  title: issue.title,
                  description: issue.description,
                  project_id: issue.project_id,
                  project_name: issue.projects.name,
                  team_id: issue.projects.team_id,
                  team_name: issue.projects.teams.name,
                });
              });
            }
          }
        }

        // Search Projects
        if (activeTab === "all" || activeTab === "projects") {
          const { data: projectsData } = await supabaseBrowserClient
            .from("projects")
            .select(`
              id,
              name,
              description,
              team_id,
              teams!inner(name)
            `)
            .in("team_id", teamIds)
            .is("deleted_at", null)
            .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
            .limit(20);

          if (projectsData) {
            (projectsData as any[]).forEach((project) => {
              allResults.push({
                type: "project",
                id: project.id,
                title: project.name,
                description: project.description,
                team_id: project.team_id,
                team_name: project.teams.name,
              });
            });
          }
        }

        // Search Teams
        if (activeTab === "all" || activeTab === "teams") {
          const { data: teamsData } = await supabaseBrowserClient
            .from("teams")
            .select("id, name")
            .in("id", teamIds)
            .is("deleted_at", null)
            .ilike("name", `%${query}%`)
            .limit(20);

          if (teamsData) {
            teamsData.forEach((team) => {
              allResults.push({
                type: "team",
                id: team.id,
                title: team.name,
              });
            });
          }
        }
      }
    } catch (err: any) {
      console.error("Search error:", err);
    }

    setResults(allResults);
    setLoading(false);
  }

  const getResultUrl = (result: SearchResult) => {
    switch (result.type) {
      case "issue":
        return `/teams/${result.team_id}/issues/${result.id}`;
      case "project":
        return `/teams/${result.team_id}/projects/${result.id}`;
      case "team":
        return `/teams/${result.id}`;
      default:
        return "#";
    }
  };

  const filteredResults = activeTab === "all" 
    ? results 
    : results.filter((r) => r.type === activeTab.slice(0, -1)); // Remove 's' from plural

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Search</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Search results for: <span className="font-medium">"{query}"</span>
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-2 border-b border-zinc-200">
        {(["all", "issues", "projects", "teams"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab
                ? "border-b-2 border-black text-zinc-900"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {activeTab === tab && filteredResults.length > 0 && (
              <span className="ml-2 text-xs text-zinc-500">
                ({filteredResults.filter((r) => tab === "all" || r.type === tab.slice(0, -1)).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="py-8 text-center text-sm text-zinc-600">Searching...</div>
      ) : filteredResults.length === 0 ? (
        <div className="rounded-md border border-zinc-200 bg-white p-8 text-center">
          <p className="text-sm text-zinc-500">No results found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredResults.map((result) => (
            <Link
              key={`${result.type}-${result.id}`}
              href={getResultUrl(result)}
              className="block rounded-md border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:border-zinc-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      result.type === "issue" ? "bg-blue-100 text-blue-800" :
                      result.type === "project" ? "bg-green-100 text-green-800" :
                      "bg-purple-100 text-purple-800"
                    }`}>
                      {result.type.toUpperCase()}
                    </span>
                    <h3 className="text-sm font-semibold text-zinc-900">{result.title}</h3>
                  </div>
                  {result.description && (
                    <p className="mt-1 text-xs text-zinc-600 line-clamp-2">{result.description}</p>
                  )}
                  <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
                    {result.team_name && <span>Team: {result.team_name}</span>}
                    {result.project_name && (
                      <>
                        <span>•</span>
                        <span>Project: {result.project_name}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

