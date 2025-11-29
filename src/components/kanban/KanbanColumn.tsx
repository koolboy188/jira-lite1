"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import IssueCard from "./IssueCard";

type Status = {
  id: string;
  name: string;
  color: string | null;
  position: number;
  wip_limit: number | null;
};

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

export default function KanbanColumn({
  status,
  issues,
  projectId,
  teamId,
  onRefresh,
}: {
  status: Status;
  issues: Issue[];
  projectId: string;
  teamId: string;
  onRefresh: () => void;
}) {
  const { setNodeRef, transform, transition, isDragging } = useSortable({
    id: status.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const issueIds = issues.map((i) => i.id);
  const isOverLimit =
    status.wip_limit !== null && issues.length > status.wip_limit;

  // Get column color - use status color if available, otherwise use default colors based on status name
  const getColumnColor = () => {
    if (status.color) return status.color;
    
    // Default colors for common status names
    const statusName = status.name.toLowerCase();
    if (statusName.includes("backlog")) return "#e0e7ff"; // Indigo
    if (statusName.includes("progress") || statusName.includes("doing")) return "#fef3c7"; // Yellow
    if (statusName.includes("done") || statusName.includes("complete")) return "#d1fae5"; // Green
    if (statusName.includes("review")) return "#fce7f3"; // Pink
    if (statusName.includes("blocked")) return "#fee2e2"; // Red
    return "#f3f4f6"; // Default gray
  };

  const getHeaderColor = () => {
    if (isOverLimit) return "bg-red-100 border-red-300";
    
    const statusName = status.name.toLowerCase();
    if (statusName.includes("backlog")) return "bg-indigo-50 border-indigo-200";
    if (statusName.includes("progress") || statusName.includes("doing")) return "bg-yellow-50 border-yellow-200";
    if (statusName.includes("done") || statusName.includes("complete")) return "bg-green-50 border-green-200";
    if (statusName.includes("review")) return "bg-pink-50 border-pink-200";
    if (statusName.includes("blocked")) return "bg-red-50 border-red-200";
    return "bg-blue-50 border-blue-200";
  };

  const getHeaderTextColor = () => {
    if (isOverLimit) return "text-red-900";
    
    const statusName = status.name.toLowerCase();
    if (statusName.includes("backlog")) return "text-indigo-900";
    if (statusName.includes("progress") || statusName.includes("doing")) return "text-yellow-900";
    if (statusName.includes("done") || statusName.includes("complete")) return "text-green-900";
    if (statusName.includes("review")) return "text-pink-900";
    if (statusName.includes("blocked")) return "text-red-900";
    return "text-blue-900";
  };

  const columnColor = getColumnColor();

  const { attributes, listeners } = useSortable({ id: status.id });

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex min-w-[260px] flex-col rounded-lg border-2 border-zinc-200 bg-white shadow-sm sm:min-w-[280px]"
    >
      <div
        className={`rounded-t-lg border-b-2 p-3 ${getHeaderColor()} ${isDragging ? "opacity-50" : ""}`}
      >
        <div 
          className="flex items-center justify-between cursor-move select-none"
          {...attributes}
          {...listeners}
        >
          <h3 className={`font-semibold text-sm ${getHeaderTextColor()}`}>{status.name}</h3>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${getHeaderTextColor()} bg-white/60`}>
            {issues.length}
            {status.wip_limit !== null && `/${status.wip_limit}`}
          </span>
        </div>
      </div>
      <div 
        className="flex-1 overflow-y-auto p-2"
        style={{ backgroundColor: columnColor }}
      >
        <SortableContext
          items={issueIds}
          strategy={verticalListSortingStrategy}
        >
          {issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              projectId={projectId}
              teamId={teamId}
              onRefresh={onRefresh}
            />
          ))}
        </SortableContext>
        {issues.length === 0 && (
          <div className="py-8 text-center text-xs font-medium text-zinc-400">
            No issues
          </div>
        )}
      </div>
    </div>
  );
}

