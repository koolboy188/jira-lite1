"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Subtask = {
  id: string;
  title: string;
  is_done: boolean;
  position: number;
};

export default function SubtasksList({ issueId }: { issueId: string }) {
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void loadSubtasks();
  }, [issueId]);

  async function loadSubtasks() {
    const { data } = await supabaseBrowserClient
      .from("issue_subtasks")
      .select("id, title, is_done, position")
      .eq("issue_id", issueId)
      .is("deleted_at", null)
      .order("position", { ascending: true });

    if (data) {
      setSubtasks(data as Subtask[]);
    }
  }

  async function handleAdd() {
    if (!newTitle.trim() || subtasks.length >= 20) return;

    const maxPosition =
      subtasks.length > 0
        ? Math.max(...subtasks.map((s) => s.position))
        : -1;

    const { error } = await supabaseBrowserClient
      .from("issue_subtasks")
      .insert({
        issue_id: issueId,
        title: newTitle.trim(),
        position: maxPosition + 1,
      });

    if (error) {
      alert("Error adding subtask: " + error.message);
      return;
    }

    setNewTitle("");
    void loadSubtasks();
  }

  async function handleToggle(id: string, currentDone: boolean) {
    const { error } = await supabaseBrowserClient
      .from("issue_subtasks")
      .update({ is_done: !currentDone })
      .eq("id", id);

    if (error) {
      alert("Error updating subtask: " + error.message);
      return;
    }

    void loadSubtasks();
  }

  async function handleDelete(id: string) {
    const { error } = await supabaseBrowserClient
      .from("issue_subtasks")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      alert("Error deleting subtask: " + error.message);
      return;
    }

    void loadSubtasks();
  }

  const doneCount = subtasks.filter((s) => s.is_done).length;
  const totalCount = subtasks.length;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          Subtasks ({doneCount}/{totalCount})
        </h2>
      </div>
      <div className="space-y-2">
        {subtasks.map((subtask) => (
          <div
            key={subtask.id}
            className="flex items-center gap-2 rounded border bg-white p-2"
          >
            <input
              type="checkbox"
              checked={subtask.is_done}
              onChange={() => handleToggle(subtask.id, subtask.is_done)}
              className="h-4 w-4"
            />
            <span
              className={`flex-1 text-sm ${
                subtask.is_done ? "line-through text-zinc-400" : ""
              }`}
            >
              {subtask.title}
            </span>
            <button
              onClick={() => handleDelete(subtask.id)}
              className="text-xs text-red-600 hover:text-red-800"
            >
              Delete
            </button>
          </div>
        ))}
        {subtasks.length < 20 && (
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAdd();
                }
              }}
              placeholder="Add subtask..."
              maxLength={200}
              className="flex-1 rounded border px-3 py-2 text-sm"
            />
            <button
              onClick={handleAdd}
              className="rounded bg-black px-4 py-2 text-sm text-white"
            >
              Add
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

