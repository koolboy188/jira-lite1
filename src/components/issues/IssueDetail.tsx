"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import IssueForm from "./IssueForm";
import SubtasksList from "./SubtasksList";
import CommentsList from "./CommentsList";
import ChangeHistory from "./ChangeHistory";
import AISummary from "./AISummary";
import MarkdownRenderer from "@/components/ui/MarkdownRenderer";

type Issue = {
  id: string;
  title: string;
  description: string | null;
  status_id: string;
  status_name: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  owner_id: string;
  project_id: string;
  created_at: string;
  updated_at: string;
};

type Label = {
  id: string;
  name: string;
  color: string;
};

export default function IssueDetail({
  issueId,
  teamId,
}: {
  issueId: string;
  teamId: string;
}) {
  const router = useRouter();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "comments" | "history">(
    "details"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProjectArchived, setIsProjectArchived] = useState(false);

  useEffect(() => {
    void loadIssue();
    void checkProjectArchived();
  }, [issueId]);

  async function checkProjectArchived() {
    if (!issue) return;
    const { data: projectData } = await supabaseBrowserClient
      .from("projects")
      .select("is_archived")
      .eq("id", issue.project_id)
      .single();
    setIsProjectArchived(projectData?.is_archived || false);
  }

  async function loadIssue() {
    try {
      const { data, error: err } = await supabaseBrowserClient
        .from("issues")
        .select(
          `
          id,
          title,
          description,
          status_id,
          priority,
          assignee_id,
          due_date,
          owner_id,
          project_id,
          created_at,
          updated_at,
          project_statuses!inner(name),
          profiles!issues_assignee_id_fkey(id, name)
        `
        )
        .eq("id", issueId)
        .is("deleted_at", null)
        .single();

      if (err) throw err;

      const issueData = data as any;
      setIssue({
        id: issueData.id,
        title: issueData.title,
        description: issueData.description,
        status_id: issueData.status_id,
        status_name: issueData.project_statuses.name,
        priority: issueData.priority,
        assignee_id: issueData.assignee_id,
        assignee_name: issueData.profiles?.name || null,
        due_date: issueData.due_date,
        owner_id: issueData.owner_id,
        project_id: issueData.project_id,
        created_at: issueData.created_at,
        updated_at: issueData.updated_at,
      });

      // Load labels
      const { data: labelData } = await supabaseBrowserClient
        .from("issue_labels")
        .select(
          `
          project_labels!inner(id, name, color)
        `
        )
        .eq("issue_id", issueId);

      const labelList = (labelData || []).map((l: any) => ({
        id: l.project_labels.id,
        name: l.project_labels.name,
        color: l.project_labels.color,
      }));
      setLabels(labelList);

      // Check if project is archived
      const { data: projectData } = await supabaseBrowserClient
        .from("projects")
        .select("is_archived")
        .eq("id", issueData.project_id)
        .single();
      setIsProjectArchived(projectData?.is_archived || false);

      setLoading(false);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this issue?")) return;

    const { error } = await supabaseBrowserClient
      .from("issues")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", issueId);

    if (error) {
      alert("Error deleting issue: " + error.message);
      return;
    }

    router.back();
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading issue...</p>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">{error ?? "Issue not found"}</p>
      </div>
    );
  }

  if (isEditing) {
    return (
      <IssueForm
        issue={issue}
        projectId={issue.project_id}
        teamId={teamId}
        onCancel={() => setIsEditing(false)}
        onSuccess={() => {
          setIsEditing(false);
          void loadIssue();
        }}
      />
    );
  }

  const priorityColors = {
    HIGH: "bg-red-100 text-red-800",
    MEDIUM: "bg-yellow-100 text-yellow-800",
    LOW: "bg-blue-100 text-blue-800",
  };

  return (
    <div className="mx-auto max-w-4xl p-3 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <h1 className="mb-2 text-lg font-semibold sm:text-2xl">{issue.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded px-2 py-0.5 text-xs font-medium sm:py-1 ${priorityColors[issue.priority]}`}
            >
              {issue.priority}
            </span>
            <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 sm:py-1">
              {issue.status_name}
            </span>
            {labels.map((label) => (
              <span
                key={label.id}
                className="rounded px-2 py-0.5 text-xs text-white sm:py-1"
                style={{ backgroundColor: label.color }}
              >
                {label.name}
              </span>
            ))}
          </div>
        </div>
        {!isProjectArchived && (
          <div className="flex gap-2">
            <button
              onClick={() => setIsEditing(true)}
              className="flex-1 rounded bg-black px-3 py-2 text-xs text-white sm:flex-none sm:px-4 sm:text-sm"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 rounded bg-red-600 px-3 py-2 text-xs text-white sm:flex-none sm:px-4 sm:text-sm"
            >
              Delete
            </button>
          </div>
        )}
        {isProjectArchived && (
          <div className="rounded bg-yellow-50 px-3 py-2 text-xs text-yellow-800 sm:px-4 sm:text-sm">
            Project is archived - Read-only mode
          </div>
        )}
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b sm:mb-6 sm:gap-2">
        <button
          onClick={() => setActiveTab("details")}
          className={`whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:text-sm ${
            activeTab === "details"
              ? "border-b-2 border-black font-medium"
              : "text-zinc-600"
          }`}
        >
          Details
        </button>
        <button
          onClick={() => setActiveTab("comments")}
          className={`whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:text-sm ${
            activeTab === "comments"
              ? "border-b-2 border-black font-medium"
              : "text-zinc-600"
          }`}
        >
          Comments
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:text-sm ${
            activeTab === "history"
              ? "border-b-2 border-black font-medium"
              : "text-zinc-600"
          }`}
        >
          History
        </button>
      </div>

      {activeTab === "details" && (
        <div className="space-y-6">
          <div>
            <h2 className="mb-2 text-sm font-semibold">Description</h2>
            <div className="rounded border bg-white p-4">
              {issue.description ? (
                <MarkdownRenderer content={issue.description} />
              ) : (
                <p className="text-sm text-zinc-400">No description</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <div>
              <h3 className="mb-1 text-xs font-semibold text-zinc-600">
                Assignee
              </h3>
              <p className="text-sm">
                {issue.assignee_name || "Unassigned"}
              </p>
            </div>
            <div>
              <h3 className="mb-1 text-xs font-semibold text-zinc-600">
                Due Date
              </h3>
              <p className="text-sm">
                {issue.due_date
                  ? new Date(issue.due_date).toLocaleDateString()
                  : "No due date"}
              </p>
            </div>
            <div>
              <h3 className="mb-1 text-xs font-semibold text-zinc-600">
                Created
              </h3>
              <p className="text-sm">
                {new Date(issue.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <h3 className="mb-1 text-xs font-semibold text-zinc-600">
                Updated
              </h3>
              <p className="text-sm">
                {new Date(issue.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <SubtasksList issueId={issueId} />

          <AISummary issueId={issueId} description={issue.description || ""} />
        </div>
      )}

      {activeTab === "comments" && (
        <CommentsList issueId={issueId} teamId={teamId} isReadOnly={isProjectArchived} />
      )}

      {activeTab === "history" && <ChangeHistory issueId={issueId} />}
    </div>
  );
}

