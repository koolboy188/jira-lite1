"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";

type Issue = {
  id: string;
  title: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  position: number;
  subtask_progress: string;
};

export default function IssueCard({
  issue,
  projectId,
  teamId,
  onRefresh,
}: {
  issue: Issue;
  projectId: string;
  teamId: string;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: issue.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const priorityColors = {
    HIGH: "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-sm",
    MEDIUM: "bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-sm",
    LOW: "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-sm",
  };

  const priorityIcons = {
    HIGH: "🔴",
    MEDIUM: "🟡",
    LOW: "🔵",
  };

  const dueDate = issue.due_date
    ? new Date(issue.due_date).toLocaleDateString()
    : null;
  const isOverdue =
    issue.due_date && new Date(issue.due_date) < new Date() && dueDate;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => router.push(`/teams/${teamId}/issues/${issue.id}`)}
      className="mb-2 cursor-pointer rounded-lg border border-zinc-200 bg-white p-3 shadow-sm transition-all hover:shadow-lg hover:border-zinc-300 hover:-translate-y-0.5"
    >
      <p className="mb-2 text-sm font-medium text-zinc-900 line-clamp-2">{issue.title}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${priorityColors[issue.priority]}`}
        >
          {priorityIcons[issue.priority]} {issue.priority}
        </span>
        {issue.assignee_name && (
          <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
            👤 {issue.assignee_name.split(" ")[0]}
          </span>
        )}
        {issue.subtask_progress !== "0/0" && (
          <span className="rounded-md bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
            ✓ {issue.subtask_progress}
          </span>
        )}
        {dueDate && (
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
              isOverdue 
                ? "bg-red-100 text-red-700" 
                : "bg-zinc-100 text-zinc-600"
            }`}
          >
            📅 {dueDate}
          </span>
        )}
      </div>
    </div>
  );
}

