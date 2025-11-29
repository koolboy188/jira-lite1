"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Issue = {
  id: string;
  title: string;
  description: string | null;
  status_id: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  assignee_id: string | null;
  due_date: string | null;
  project_id: string;
};

type Status = {
  id: string;
  name: string;
};

type TeamMember = {
  id: string;
  name: string;
  email: string;
};

type Label = {
  id: string;
  name: string;
  color: string;
};

export default function IssueForm({
  issue,
  projectId,
  teamId,
  onCancel,
  onSuccess,
}: {
  issue?: Issue;
  projectId: string;
  teamId: string;
  onCancel: () => void;
  onSuccess: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(issue?.title || "");
  const [description, setDescription] = useState(issue?.description || "");
  const [statusId, setStatusId] = useState(issue?.status_id || "");
  const [priority, setPriority] = useState<"HIGH" | "MEDIUM" | "LOW">(
    issue?.priority || "MEDIUM"
  );
  const [assigneeId, setAssigneeId] = useState(issue?.assignee_id || "");
  const [dueDate, setDueDate] = useState(
    issue?.due_date ? issue.due_date.split("T")[0] : ""
  );
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [duplicateIssues, setDuplicateIssues] = useState<string[]>([]);
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [isProjectArchived, setIsProjectArchived] = useState(false);

  const [statuses, setStatuses] = useState<Status[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiLabelLoading, setAiLabelLoading] = useState(false);
  const [duplicateLoading, setDuplicateLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadData();
    void checkProjectArchived();
    if (issue) {
      void loadIssueLabels();
    }
  }, [projectId, issue]);

  async function checkProjectArchived() {
    const { data: project } = await supabaseBrowserClient
      .from("projects")
      .select("is_archived")
      .eq("id", projectId)
      .single();
    setIsProjectArchived(project?.is_archived || false);
  }

  async function loadData() {
    // Load statuses
    const { data: statusData } = await supabaseBrowserClient
      .from("project_statuses")
      .select("id, name")
      .eq("project_id", projectId)
      .order("position", { ascending: true });

    if (statusData) {
      setStatuses(statusData as Status[]);
      if (!issue && statusData.length > 0) {
        // Default to first status (usually Backlog)
        setStatusId(statusData[0].id);
      }
    }

    // Load team members
    const { data: memberData } = await supabaseBrowserClient
      .from("team_members")
      .select(
        `
        user_id,
        profiles!inner(id, name, email)
      `
      )
      .eq("team_id", teamId)
      .is("deleted_at", null);

    if (memberData) {
      const memberList = (memberData as any[]).map((m) => ({
        id: m.profiles.id,
        name: m.profiles.name,
        email: m.profiles.email,
      }));
      setMembers(memberList);
    }

    // Load project labels
    const { data: labelData } = await supabaseBrowserClient
      .from("project_labels")
      .select("id, name, color")
      .eq("project_id", projectId)
      .is("deleted_at", null);

    if (labelData) {
      setLabels(labelData as Label[]);
    }
  }

  async function loadIssueLabels() {
    if (!issue) return;
    const { data } = await supabaseBrowserClient
      .from("issue_labels")
      .select("label_id")
      .eq("issue_id", issue.id);

    if (data) {
      setSelectedLabels(data.map((l: any) => l.label_id));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (isProjectArchived) {
      setError("Cannot edit issues in archived projects");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const {
        data: { user },
      } = await supabaseBrowserClient.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Check max 200 issues per project (only when creating new issue)
      if (!issue) {
        const { data: existingIssuesCount } = await supabaseBrowserClient
          .from("issues")
          .select("id", { count: "exact", head: true })
          .eq("project_id", projectId)
          .is("deleted_at", null);

        if (existingIssuesCount && existingIssuesCount.length >= 200) {
          throw new Error("Maximum 200 issues per project");
        }
      }

      // Get max position for status
      const { data: existingIssues } = await supabaseBrowserClient
        .from("issues")
        .select("position")
        .eq("status_id", statusId)
        .eq("project_id", projectId)
        .is("deleted_at", null)
        .order("position", { ascending: false })
        .limit(1);

      const newPosition = existingIssues?.[0]?.position
        ? existingIssues[0].position + 1
        : 0;

      if (issue) {
        // Load current issue to compare changes
        const { data: currentIssue } = await supabaseBrowserClient
          .from("issues")
          .select("title, description, status_id, priority, assignee_id, due_date")
          .eq("id", issue.id)
          .single();

        // Update
        const { error: updateError } = await supabaseBrowserClient
          .from("issues")
          .update({
            title,
            description: description || null,
            status_id: statusId,
            priority,
            assignee_id: assigneeId || null,
            due_date: dueDate || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", issue.id);

        if (updateError) throw updateError;

        // Log history changes
        if (currentIssue) {
          const { logIssueChange } = await import("@/lib/issueHistory");
          if (currentIssue.title !== title) {
            await logIssueChange(
              supabaseBrowserClient,
              issue.id,
              user.id,
              "title",
              currentIssue.title,
              title
            );
          }
          if (currentIssue.description !== (description || null)) {
            await logIssueChange(
              supabaseBrowserClient,
              issue.id,
              user.id,
              "description",
              currentIssue.description,
              description || null
            );
          }
          if (currentIssue.status_id !== statusId) {
            // Get status names
            const { data: oldStatus } = await supabaseBrowserClient
              .from("project_statuses")
              .select("name")
              .eq("id", currentIssue.status_id)
              .single();
            const { data: newStatus } = await supabaseBrowserClient
              .from("project_statuses")
              .select("name")
              .eq("id", statusId)
              .single();
            await logIssueChange(
              supabaseBrowserClient,
              issue.id,
              user.id,
              "status",
              oldStatus?.name || null,
              newStatus?.name || null
            );
          }
          if (currentIssue.priority !== priority) {
            await logIssueChange(
              supabaseBrowserClient,
              issue.id,
              user.id,
              "priority",
              currentIssue.priority,
              priority
            );
          }
          if (currentIssue.assignee_id !== (assigneeId || null)) {
            const oldName = currentIssue.assignee_id
              ? (await supabaseBrowserClient
                  .from("profiles")
                  .select("name")
                  .eq("id", currentIssue.assignee_id)
                  .single()).data?.name || null
              : null;
            const newName = assigneeId
              ? (await supabaseBrowserClient
                  .from("profiles")
                  .select("name")
                  .eq("id", assigneeId)
                  .single()).data?.name || null
              : null;
            await logIssueChange(
              supabaseBrowserClient,
              issue.id,
              user.id,
              "assignee",
              oldName,
              newName
            );

            // Notify new assignee
            if (assigneeId) {
              const { notifyIssueAssigned } = await import("@/lib/notifications");
              await notifyIssueAssigned(
                supabaseBrowserClient,
                assigneeId,
                issue.id,
                title
              );
            }
          }
          if (currentIssue.due_date !== (dueDate || null)) {
            await logIssueChange(
              supabaseBrowserClient,
              issue.id,
              user.id,
              "due_date",
              currentIssue.due_date,
              dueDate || null
            );
          }
        }

        // Update labels
        await supabaseBrowserClient
          .from("issue_labels")
          .delete()
          .eq("issue_id", issue.id);

        if (selectedLabels.length > 0) {
          await supabaseBrowserClient.from("issue_labels").insert(
            selectedLabels.map((labelId) => ({
              issue_id: issue.id,
              label_id: labelId,
            }))
          );
        }
      } else {
        // Create
        const { data: newIssue, error: createError } =
          await supabaseBrowserClient
            .from("issues")
            .insert({
              project_id: projectId,
              owner_id: user.id,
              title,
              description: description || null,
              status_id: statusId,
              priority,
              assignee_id: assigneeId || null,
              due_date: dueDate || null,
              position: newPosition,
            })
            .select()
            .single();

        if (createError) throw createError;

        // Add labels
        if (selectedLabels.length > 0 && newIssue) {
          await supabaseBrowserClient.from("issue_labels").insert(
            selectedLabels.map((labelId) => ({
              issue_id: newIssue.id,
              label_id: labelId,
            }))
          );
        }
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  async function handleAILabelRecommendation() {
    if (!title.trim() || !description.trim()) {
      alert("Please enter title and description first");
      return;
    }

    setAiLabelLoading(true);
    try {
      const {
        data: { session },
      } = await supabaseBrowserClient.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch("/api/ai/labels", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title,
          description,
          projectId,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to get recommendations");
      }

      // Add recommended labels (up to 5 total)
      const newLabels = data.recommended.filter(
        (id: string) => !selectedLabels.includes(id)
      );
      const total = selectedLabels.length + newLabels.length;
      if (total > 5) {
        alert("Maximum 5 labels. Some recommendations were not added.");
        setSelectedLabels([...selectedLabels, ...newLabels.slice(0, 5 - selectedLabels.length)]);
      } else {
        setSelectedLabels([...selectedLabels, ...newLabels]);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setAiLabelLoading(false);
    }
  }

  async function handleDuplicateCheck() {
    if (!title.trim()) {
      alert("Please enter a title first");
      return;
    }

    setDuplicateLoading(true);
    setShowDuplicates(true);
    try {
      const {
        data: { session },
      } = await supabaseBrowserClient.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch("/api/ai/duplicates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title,
          description: description || "",
          projectId,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to check duplicates");
      }

      setDuplicateIssues(data.duplicates);
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setDuplicateLoading(false);
    }
  }

  function toggleLabel(labelId: string) {
    if (selectedLabels.includes(labelId)) {
      setSelectedLabels(selectedLabels.filter((id) => id !== labelId));
    } else {
      if (selectedLabels.length < 5) {
        setSelectedLabels([...selectedLabels, labelId]);
      } else {
        alert("Maximum 5 labels per issue");
      }
    }
  }

  if (isProjectArchived && issue) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded border border-yellow-200 bg-yellow-50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-yellow-800">
            Project is Archived
          </h2>
          <p className="mb-4 text-sm text-yellow-700">
            This project is archived. Issues cannot be edited in archived projects.
          </p>
          <button
            onClick={onCancel}
            className="rounded bg-black px-4 py-2 text-sm text-white"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h2 className="mb-4 text-xl font-semibold">
        {issue ? "Edit Issue" : "Create Issue"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            className="w-full rounded border px-3 py-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={5000}
            rows={6}
            className="w-full rounded border px-3 py-2"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Status</label>
            <select
              value={statusId}
              onChange={(e) => setStatusId(e.target.value)}
              className="w-full rounded border px-3 py-2"
            >
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Priority</label>
            <select
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as "HIGH" | "MEDIUM" | "LOW")
              }
              className="w-full rounded border px-3 py-2"
            >
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Assignee</label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full rounded border px-3 py-2"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded border px-3 py-2"
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-sm font-medium">
              Labels ({selectedLabels.length}/5)
            </label>
            <button
              type="button"
              onClick={handleAILabelRecommendation}
              disabled={aiLabelLoading || !title.trim() || !description.trim()}
              className="rounded bg-zinc-100 px-3 py-1 text-xs text-zinc-700 disabled:opacity-50"
            >
              {aiLabelLoading ? "Loading..." : "AI Label Recommendation"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {labels.map((label) => (
              <button
                key={label.id}
                type="button"
                onClick={() => toggleLabel(label.id)}
                className={`rounded px-3 py-1 text-xs text-white ${
                  selectedLabels.includes(label.id)
                    ? "ring-2 ring-black"
                    : "opacity-60"
                }`}
                style={{ backgroundColor: label.color }}
              >
                {label.name}
              </button>
            ))}
          </div>
        </div>

        {!issue && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium">
                Duplicate Detection
              </label>
              <button
                type="button"
                onClick={handleDuplicateCheck}
                disabled={duplicateLoading || !title.trim()}
                className="rounded bg-zinc-100 px-3 py-1 text-xs text-zinc-700 disabled:opacity-50"
              >
                {duplicateLoading ? "Checking..." : "Check for Duplicates"}
              </button>
            </div>
            {showDuplicates && duplicateIssues.length > 0 && (
              <div className="mb-2 rounded border border-yellow-300 bg-yellow-50 p-3">
                <p className="mb-2 text-xs font-medium text-yellow-800">
                  Warning: Similar issues found:
                </p>
                <ul className="list-disc pl-4 text-xs text-yellow-700">
                  {duplicateIssues.map((issueId) => (
                    <li key={issueId}>
                      <a
                        href={`/teams/${teamId}/issues/${issueId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Issue {issueId.substring(0, 8)}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-yellow-600">
                  You can ignore this and continue creating the issue.
                </p>
              </div>
            )}
            {showDuplicates && duplicateIssues.length === 0 && !duplicateLoading && (
              <p className="text-xs text-zinc-500">No similar issues found.</p>
            )}
          </div>
        )}

        {error && (
          <div className="rounded bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading || isProjectArchived}
            className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {loading ? "Saving..." : issue ? "Update" : "Create"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded border px-4 py-2 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

