"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Issue = {
  id: string;
  title: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  status_name: string;
  assignee_name: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  labels: Array<{ name: string; color: string }>;
};

type FilterState = {
  search: string;
  status: string;
  assignee: string;
  priority: string;
  label: string;
  hasDueDate: boolean;
  dueDateFrom: string;
  dueDateTo: string;
};

type SortOption = "created_at" | "due_date" | "priority" | "updated_at";

export default function IssueListView({
  projectId,
  teamId,
  isArchived = false,
}: {
  projectId: string;
  teamId: string;
  isArchived?: boolean;
}) {
  const router = useRouter();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 20;
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: "",
    assignee: "",
    priority: "",
    label: "",
    hasDueDate: false,
    dueDateFrom: "",
    dueDateTo: "",
  });
  const [sortBy, setSortBy] = useState<SortOption>("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [statuses, setStatuses] = useState<Array<{ id: string; name: string }>>(
    []
  );
  const [members, setMembers] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [labels, setLabels] = useState<
    Array<{ id: string; name: string; color: string }>
  >([]);

  useEffect(() => {
    void loadData();
  }, [projectId]);

  useEffect(() => {
    setPage(1);
    setHasMore(true);
    void loadIssues(true);
  }, [projectId, filters, sortBy, sortOrder]);

  useEffect(() => {
    if (page > 1) {
      void loadIssues(false);
    }
  }, [page]);

  async function loadData() {
    // Load statuses
    const { data: statusData } = await supabaseBrowserClient
      .from("project_statuses")
      .select("id, name")
      .eq("project_id", projectId)
      .order("position", { ascending: true });

    if (statusData) {
      setStatuses(statusData as Array<{ id: string; name: string }>);
    }

    // Load team members
    const { data: memberData } = await supabaseBrowserClient
      .from("team_members")
      .select(
        `
        user_id,
        profiles!inner(id, name)
      `
      )
      .eq("team_id", teamId)
      .is("deleted_at", null);

    if (memberData) {
      const memberList = (memberData as any[]).map((m) => ({
        id: m.profiles.id,
        name: m.profiles.name,
      }));
      setMembers(memberList);
    }

    // Load labels
    const { data: labelData } = await supabaseBrowserClient
      .from("project_labels")
      .select("id, name, color")
      .eq("project_id", projectId)
      .is("deleted_at", null);

    if (labelData) {
      setLabels(labelData as Array<{ id: string; name: string; color: string }>);
    }
  }

  async function loadIssues(reset = false) {
    if (reset) {
      setLoading(true);
      setPage(1);
    }

    const currentPage = reset ? 1 : page;
    const from = (currentPage - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabaseBrowserClient
      .from("issues")
      .select(
        `
        id,
        title,
        priority,
        assignee_id,
        due_date,
        created_at,
        updated_at,
        status_id,
        project_statuses!inner(name),
        profiles!issues_assignee_id_fkey(name)
      `
      )
      .eq("project_id", projectId)
      .is("deleted_at", null);

    // Apply filters
    if (filters.status) {
      const status = statuses.find((s) => s.name === filters.status);
      if (status) {
        query = query.eq("status_id", status.id);
      }
    }

    if (filters.assignee) {
      query = query.eq("assignee_id", filters.assignee);
    }

    if (filters.priority) {
      query = query.eq("priority", filters.priority);
    }

    if (filters.hasDueDate) {
      query = query.not("due_date", "is", null);
      if (filters.dueDateFrom) {
        query = query.gte("due_date", filters.dueDateFrom);
      }
      if (filters.dueDateTo) {
        query = query.lte("due_date", filters.dueDateTo);
      }
    }

    // Apply sorting
    query = query.order(sortBy, { ascending: sortOrder === "asc" });

    // Apply pagination
    query = query.range(from, to);

    const { data: issuesData } = await query;

    if (issuesData) {
      // Load labels for each issue
      const issueIds = (issuesData as any[]).map((i) => i.id);
      const { data: labelData } = await supabaseBrowserClient
        .from("issue_labels")
        .select(
          `
          issue_id,
          project_labels!inner(name, color)
        `
        )
        .in("issue_id", issueIds);

      const labelsByIssue: Record<string, Array<{ name: string; color: string }>> =
        {};
      (labelData || []).forEach((l: any) => {
        if (!labelsByIssue[l.issue_id]) {
          labelsByIssue[l.issue_id] = [];
        }
        labelsByIssue[l.issue_id].push({
          name: l.project_labels.name,
          color: l.project_labels.color,
        });
      });

      // Filter by label if specified
      let filteredIssues = (issuesData as any[]).map((issue) => ({
        id: issue.id,
        title: issue.title,
        priority: issue.priority,
        status_name: issue.project_statuses.name,
        assignee_name: issue.profiles?.name || null,
        due_date: issue.due_date,
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        labels: labelsByIssue[issue.id] || [],
      }));

      // Filter by search term (client-side)
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        filteredIssues = filteredIssues.filter((issue) =>
          issue.title.toLowerCase().includes(searchLower)
        );
      }

      // Filter by label (client-side)
      if (filters.label) {
        filteredIssues = filteredIssues.filter((issue) =>
          issue.labels.some((l: any) => l.name === filters.label)
        );
      }

      // For client-side filters (search, label), we need to load all and filter
      // For server-side filters, we can paginate properly
      const hasClientSideFilters = filters.search || filters.label;

      if (reset) {
        if (hasClientSideFilters) {
          // Load all issues when client-side filters are active
          // This is a limitation - for better performance, consider server-side search
          setIssues(filteredIssues);
          setHasMore(false); // Can't paginate with client-side filters
        } else {
          setIssues(filteredIssues);
          setPage(2);
          setHasMore(filteredIssues.length === pageSize);
        }
      } else {
        if (!hasClientSideFilters) {
          // Only paginate if no client-side filters
          setIssues((prev) => [...prev, ...filteredIssues]);
          setPage((prev) => prev + 1);
          setHasMore(filteredIssues.length === pageSize);
        }
      }
    }

    setLoading(false);
  }

  const priorityColors = {
    HIGH: "bg-red-100 text-red-800",
    MEDIUM: "bg-yellow-100 text-yellow-800",
    LOW: "bg-blue-100 text-blue-800",
  };

  return (
    <div className="p-3 sm:p-6">
      {/* Search and Filters */}
      <div className="mb-4 space-y-3 rounded border bg-white p-3 sm:space-y-4 sm:p-4">
        <div>
          <input
            type="text"
            placeholder="Search by title..."
            value={filters.search}
            onChange={(e) =>
              setFilters({ ...filters, search: e.target.value })
            }
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full rounded border px-2 py-1 text-sm"
            >
              <option value="">All</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Assignee</label>
            <select
              value={filters.assignee}
              onChange={(e) =>
                setFilters({ ...filters, assignee: e.target.value })
              }
              className="w-full rounded border px-2 py-1 text-sm"
            >
              <option value="">All</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Priority</label>
            <select
              value={filters.priority}
              onChange={(e) =>
                setFilters({ ...filters, priority: e.target.value })
              }
              className="w-full rounded border px-2 py-1 text-sm"
            >
              <option value="">All</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Label</label>
            <select
              value={filters.label}
              onChange={(e) => setFilters({ ...filters, label: e.target.value })}
              className="w-full rounded border px-2 py-1 text-sm"
            >
              <option value="">All</option>
              {labels.map((l) => (
                <option key={l.id} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filters.hasDueDate}
              onChange={(e) =>
                setFilters({ ...filters, hasDueDate: e.target.checked })
              }
              className="h-4 w-4"
            />
            <span className="text-xs">Has due date</span>
          </label>
          {filters.hasDueDate && (
            <>
              <input
                type="date"
                value={filters.dueDateFrom}
                onChange={(e) =>
                  setFilters({ ...filters, dueDateFrom: e.target.value })
                }
                className="rounded border px-2 py-1 text-xs"
                placeholder="From"
              />
              <input
                type="date"
                value={filters.dueDateTo}
                onChange={(e) =>
                  setFilters({ ...filters, dueDateTo: e.target.value })
                }
                className="rounded border px-2 py-1 text-xs"
                placeholder="To"
              />
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium">Sort by:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded border px-2 py-1 text-xs"
          >
            <option value="created_at">Creation Date</option>
            <option value="due_date">Due Date</option>
            <option value="priority">Priority</option>
            <option value="updated_at">Last Modified</option>
          </select>
          <button
            onClick={() =>
              setSortOrder(sortOrder === "asc" ? "desc" : "asc")
            }
            className="rounded border px-2 py-1 text-xs"
          >
            {sortOrder === "asc" ? "↑" : "↓"}
          </button>
        </div>
      </div>

      {/* Issues List */}
      {loading ? (
        <p className="text-sm text-zinc-600">Loading issues...</p>
      ) : issues.length === 0 ? (
        <p className="text-sm text-zinc-600">No issues found</p>
      ) : (
        <div className="overflow-x-auto rounded border bg-white">
          <table className="w-full min-w-[640px]">
            <thead className="border-b bg-zinc-50">
              <tr>
                <th className="px-2 py-2 text-left text-xs font-semibold sm:px-4 sm:py-3">
                  Title
                </th>
                <th className="hidden px-2 py-2 text-left text-xs font-semibold sm:table-cell sm:px-4 sm:py-3">
                  Status
                </th>
                <th className="px-2 py-2 text-left text-xs font-semibold sm:px-4 sm:py-3">
                  Priority
                </th>
                <th className="hidden px-2 py-2 text-left text-xs font-semibold md:table-cell sm:px-4 sm:py-3">
                  Assignee
                </th>
                <th className="hidden px-2 py-2 text-left text-xs font-semibold lg:table-cell sm:px-4 sm:py-3">
                  Labels
                </th>
                <th className="hidden px-2 py-2 text-left text-xs font-semibold md:table-cell sm:px-4 sm:py-3">
                  Due Date
                </th>
                <th className="hidden px-2 py-2 text-left text-xs font-semibold lg:table-cell sm:px-4 sm:py-3">
                  Created
                </th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => (
                <tr
                  key={issue.id}
                  onClick={() =>
                    router.push(`/teams/${teamId}/issues/${issue.id}`)
                  }
                  className="cursor-pointer border-b hover:bg-zinc-50"
                >
                  <td className="px-2 py-2 text-xs font-medium sm:px-4 sm:py-3 sm:text-sm">
                    <div>
                      {issue.title}
                      <div className="mt-1 text-xs text-zinc-500 sm:hidden">
                        {issue.status_name} • {issue.assignee_name || "Unassigned"}
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-2 py-2 text-xs sm:table-cell sm:px-4 sm:py-3 sm:text-sm">
                    {issue.status_name}
                  </td>
                  <td className="px-2 py-2 sm:px-4 sm:py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium sm:py-1 ${priorityColors[issue.priority]}`}
                    >
                      {issue.priority}
                    </span>
                  </td>
                  <td className="hidden px-2 py-2 text-xs text-zinc-600 md:table-cell sm:px-4 sm:py-3 sm:text-sm">
                    {issue.assignee_name || "Unassigned"}
                  </td>
                  <td className="hidden px-2 py-2 lg:table-cell sm:px-4 sm:py-3">
                    <div className="flex flex-wrap gap-1">
                      {issue.labels.map((label, idx) => (
                        <span
                          key={idx}
                          className="rounded px-1.5 py-0.5 text-xs text-white sm:px-2"
                          style={{ backgroundColor: label.color }}
                        >
                          {label.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="hidden px-2 py-2 text-xs text-zinc-600 md:table-cell sm:px-4 sm:py-3 sm:text-sm">
                    {issue.due_date
                      ? new Date(issue.due_date).toLocaleDateString()
                      : "—"}
                  </td>
                  <td className="hidden px-2 py-2 text-xs text-zinc-500 lg:table-cell sm:px-4 sm:py-3">
                    {new Date(issue.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && issues.length > 0 && hasMore && (
        <div className="mt-4 text-center">
          <button
            onClick={() => void loadIssues(false)}
            className="rounded border bg-white px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
          >
            Load More Issues
          </button>
        </div>
      )}
    </div>
  );
}

