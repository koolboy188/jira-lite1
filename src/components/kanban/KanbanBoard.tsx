"use client";

import { useEffect, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

// Helper function to move array item from oldIndex to newIndex
function arrayMove<T>(array: T[], oldIndex: number, newIndex: number): T[] {
  const newArray = [...array];
  const [removed] = newArray.splice(oldIndex, 1);
  newArray.splice(newIndex, 0, removed);
  return newArray;
}
import KanbanColumn from "./KanbanColumn";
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
  subtask_progress: string; // "2/5"
};

type IssuesByStatus = Record<string, Issue[]>;

export default function KanbanBoard({
  projectId,
  teamId,
  isArchived = false,
}: {
  projectId: string;
  teamId: string;
  isArchived?: boolean;
}) {
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [issues, setIssues] = useState<IssuesByStatus>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<"issue" | "column" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
      disabled: isArchived, // Disable drag & drop for archived projects
    })
  );

  useEffect(() => {
    void loadData();
  }, [projectId]);

  async function loadData() {
    try {
      // Load statuses
      const { data: statusData, error: statusError } =
        await supabaseBrowserClient
          .from("project_statuses")
          .select("id, name, color, position, wip_limit")
          .eq("project_id", projectId)
          .order("position", { ascending: true });

      if (statusError) throw statusError;

      const sortedStatuses = (statusData || []) as Status[];
      setStatuses(sortedStatuses);

      // Load issues with assignee and subtask progress
      const { data: issuesData, error: issuesError } =
        await supabaseBrowserClient
          .from("issues")
          .select(
            `
            id,
            title,
            priority,
            assignee_id,
            due_date,
            position,
            status_id,
            profiles!issues_assignee_id_fkey(name)
          `
          )
          .eq("project_id", projectId)
          .is("deleted_at", null)
          .order("position", { ascending: true });

      if (issuesError) throw issuesError;

      // Load subtask progress
      const issueIds = (issuesData || []).map((i) => i.id);
      const { data: subtasksData } = await supabaseBrowserClient
        .from("issue_subtasks")
        .select("issue_id, is_done")
        .in("issue_id", issueIds)
        .is("deleted_at", null);

      const subtaskCounts: Record<string, { done: number; total: number }> = {};
      (subtasksData || []).forEach((st) => {
        if (!subtaskCounts[st.issue_id]) {
          subtaskCounts[st.issue_id] = { done: 0, total: 0 };
        }
        subtaskCounts[st.issue_id].total++;
        if (st.is_done) subtaskCounts[st.issue_id].done++;
      });

      // Group issues by status
      const grouped: IssuesByStatus = {};
      sortedStatuses.forEach((s) => {
        grouped[s.id] = [];
      });

      (issuesData || []).forEach((issue: any) => {
        const progress = subtaskCounts[issue.id];
        const progressStr = progress
          ? `${progress.done}/${progress.total}`
          : "0/0";

        grouped[issue.status_id].push({
          id: issue.id,
          title: issue.title,
          priority: issue.priority,
          assignee_id: issue.assignee_id,
          assignee_name: issue.profiles?.name || null,
          due_date: issue.due_date,
          position: issue.position,
          subtask_progress: progressStr,
        });
      });

      // Sort issues within each status by position
      Object.keys(grouped).forEach((statusId) => {
        grouped[statusId].sort((a, b) => a.position - b.position);
      });

      setIssues(grouped);
      setLoading(false);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) {
      setActiveId(null);
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;

    // Check if dragging a column (status)
    const isDraggingColumn = statuses.some((s) => s.id === activeId);
    const isOverColumn = statuses.some((s) => s.id === overId);

    if (isDraggingColumn && isOverColumn && activeId !== overId) {
      // Reorder columns
      const oldIndex = statuses.findIndex((s) => s.id === activeId);
      const newIndex = statuses.findIndex((s) => s.id === overId);

      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        // Use arrayMove for proper reordering
        const reordered = arrayMove(statuses, oldIndex, newIndex);

        // Update positions
        const updated = reordered.map((status, idx) => ({
          ...status,
          position: idx,
        }));

        setStatuses(updated);

        // Save to DB
        for (const status of updated) {
          await supabaseBrowserClient
            .from("project_statuses")
            .update({ position: status.position })
            .eq("id", status.id);
        }
      }
      setActiveId(null);
      setActiveType(null);
      return;
    }

    // Handle issue dragging
    const issueId = activeId;
    const newStatusId = overId;

    // Find current status
    let currentStatusId: string | null = null;
    for (const [statusId, issueList] of Object.entries(issues)) {
      if (issueList.some((i) => i.id === issueId)) {
        currentStatusId = statusId;
        break;
      }
    }

    if (!currentStatusId || currentStatusId === newStatusId) {
      // Same column - reorder
      if (currentStatusId) {
        const items = issues[currentStatusId];
        const oldIndex = items.findIndex((i) => i.id === issueId);
        const newIndex = items.findIndex((i) => i.id === over.id);

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          const reordered = [...items];
          const [removed] = reordered.splice(oldIndex, 1);
          reordered.splice(newIndex, 0, removed);

          // Update positions
          const updated = reordered.map((item, idx) => ({
            ...item,
            position: idx,
          }));

          setIssues({ ...issues, [currentStatusId]: updated });

          // Save to DB
          await updateIssuePositions(updated);
        }
      }
    } else {
      // Different column - move issue
      const items = issues[currentStatusId];
      const issue = items.find((i) => i.id === issueId);
      if (!issue) {
        setActiveId(null);
        return;
      }

      // Remove from old status
      const newOldItems = items.filter((i) => i.id !== issueId);
      setIssues({ ...issues, [currentStatusId]: newOldItems });

      // Add to new status at the end
      const newStatusItems = [...(issues[newStatusId] || []), issue];
      setIssues({ ...issues, [newStatusId]: newStatusItems });

      // Update in DB
      await supabaseBrowserClient
        .from("issues")
        .update({
          status_id: newStatusId,
          position: newStatusItems.length - 1,
        })
        .eq("id", issueId);
    }

    setActiveId(null);
    setActiveType(null);
  }

  async function updateIssuePositions(updatedIssues: Issue[]) {
    const updates = updatedIssues.map((issue, idx) => ({
      id: issue.id,
      position: idx,
    }));

    for (const update of updates) {
      await supabaseBrowserClient
        .from("issues")
        .update({ position: update.position })
        .eq("id", update.id);
    }
  }

  function handleDragStart(event: DragStartEvent) {
    const id = event.active.id as string;
    setActiveId(id);
    
    // Determine if dragging column or issue
    const isColumn = statuses.some((s) => s.id === id);
    setActiveType(isColumn ? "column" : "issue");
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading board...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">Error: {error}</p>
      </div>
    );
  }

  const activeIssue = activeId
    ? Object.values(issues)
        .flat()
        .find((i) => i.id === activeId)
    : null;

    return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      disabled={isArchived}
    >
      <div className="flex h-full gap-3 overflow-x-auto bg-gradient-to-br from-zinc-50 to-zinc-100 p-4 sm:gap-4 sm:p-6">
        <SortableContext
          items={statuses.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          {statuses.map((status) => (
            <KanbanColumn
              key={status.id}
              status={status}
              issues={issues[status.id] || []}
              projectId={projectId}
              teamId={teamId}
              onRefresh={loadData}
            />
          ))}
        </SortableContext>
      </div>
      <DragOverlay>
        {activeType === "issue" && activeIssue ? (
          <div className="rounded-lg border-2 border-blue-400 bg-white p-3 shadow-2xl ring-2 ring-blue-200">
            <p className="text-sm font-semibold text-zinc-900">{activeIssue.title}</p>
          </div>
        ) : activeType === "column" && activeId ? (
          (() => {
            const activeStatus = statuses.find((s) => s.id === activeId);
            return activeStatus ? (
              <div className="min-w-[260px] rounded-lg border-2 border-purple-400 bg-white shadow-2xl ring-2 ring-purple-200">
                <div className="rounded-t-lg border-b-2 border-purple-200 bg-purple-50 p-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-purple-900">{activeStatus.name}</h3>
                    <span className="text-xs font-medium text-purple-700">
                      {issues[activeStatus.id]?.length || 0}
                    </span>
                  </div>
                </div>
              </div>
            ) : null;
          })()
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

