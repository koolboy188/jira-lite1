"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Status = {
  id: string;
  name: string;
  color: string | null;
  position: number;
  wip_limit: number | null;
  is_default: boolean;
};

export default function StatusesSettingsPage() {
  const params = useParams<{ teamId: string; projectId: string }>();
  const router = useRouter();
  const projectId = params.projectId;

  const [statuses, setStatuses] = useState<Status[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formColor, setFormColor] = useState("#3b82f6");
  const [formWipLimit, setFormWipLimit] = useState<string>("");

  useEffect(() => {
    void loadStatuses();
  }, [projectId]);

  async function loadStatuses() {
    const { data } = await supabaseBrowserClient
      .from("project_statuses")
      .select("id, name, color, position, wip_limit, is_default")
      .eq("project_id", projectId)
      .order("position", { ascending: true });

    if (data) {
      setStatuses(data as Status[]);
    }
    setLoading(false);
  }

  async function handleCreate() {
    if (!formName.trim()) return;

    const customCount = statuses.filter((s) => !s.is_default).length;
    if (customCount >= 5) {
      alert("Maximum 5 custom statuses allowed");
      return;
    }

    const maxPosition =
      statuses.length > 0 ? Math.max(...statuses.map((s) => s.position)) : -1;

    const { error } = await supabaseBrowserClient
      .from("project_statuses")
      .insert({
        project_id: projectId,
        name: formName.trim(),
        color: formColor,
        position: maxPosition + 1,
        is_default: false,
        wip_limit: formWipLimit ? parseInt(formWipLimit) : null,
      });

    if (error) {
      alert("Error creating status: " + error.message);
      return;
    }

    setFormName("");
    setFormColor("#3b82f6");
    setFormWipLimit("");
    setShowForm(false);
    void loadStatuses();
  }

  async function handleUpdate(id: string) {
    if (!formName.trim()) return;

    const { error } = await supabaseBrowserClient
      .from("project_statuses")
      .update({
        name: formName.trim(),
        color: formColor,
        wip_limit: formWipLimit ? parseInt(formWipLimit) : null,
      })
      .eq("id", id);

    if (error) {
      alert("Error updating status: " + error.message);
      return;
    }

    setEditingId(null);
    setFormName("");
    setFormColor("#3b82f6");
    setFormWipLimit("");
    void loadStatuses();
  }

  async function handleMoveUp(id: string) {
    const index = statuses.findIndex((s) => s.id === id);
    if (index <= 0) return; // Already at top

    const current = statuses[index];
    const previous = statuses[index - 1];

    // Swap positions
    await supabaseBrowserClient
      .from("project_statuses")
      .update({ position: previous.position })
      .eq("id", current.id);

    await supabaseBrowserClient
      .from("project_statuses")
      .update({ position: current.position })
      .eq("id", previous.id);

    void loadStatuses();
  }

  async function handleMoveDown(id: string) {
    const index = statuses.findIndex((s) => s.id === id);
    if (index < 0 || index >= statuses.length - 1) return; // Already at bottom

    const current = statuses[index];
    const next = statuses[index + 1];

    // Swap positions
    await supabaseBrowserClient
      .from("project_statuses")
      .update({ position: next.position })
      .eq("id", current.id);

    await supabaseBrowserClient
      .from("project_statuses")
      .update({ position: current.position })
      .eq("id", next.id);

    void loadStatuses();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this status? Issues with this status will move to Backlog."))
      return;

    // Find Backlog status
    const backlogStatus = statuses.find(
      (s) => s.name.toLowerCase() === "backlog" && s.is_default
    );
    if (!backlogStatus) {
      alert("Cannot find Backlog status");
      return;
    }

    // Move issues to Backlog
    await supabaseBrowserClient
      .from("issues")
      .update({ status_id: backlogStatus.id })
      .eq("status_id", id);

    // Delete status
    const { error } = await supabaseBrowserClient
      .from("project_statuses")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Error deleting status: " + error.message);
      return;
    }

    void loadStatuses();
  }

  function startEdit(status: Status) {
    setEditingId(status.id);
    setFormName(status.name);
    setFormColor(status.color || "#3b82f6");
    setFormWipLimit(status.wip_limit?.toString() || "");
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setFormName("");
    setFormColor("#3b82f6");
    setFormWipLimit("");
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading...</p>
      </div>
    );
  }

  const customCount = statuses.filter((s) => !s.is_default).length;

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Statuses</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage columns for your Kanban board. You can add up to 5 custom statuses.
          </p>
        </div>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
          }}
          disabled={customCount >= 5}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          + Add Status
        </button>
      </div>

      {customCount >= 5 && (
        <div className="mb-4 rounded-md border border-yellow-200 bg-yellow-50 p-3">
          <p className="text-sm text-yellow-800">
            ⚠️ Maximum 5 custom statuses reached. Delete an existing custom status to add a new one.
          </p>
        </div>
      )}

      {showForm && (
        <div className="mb-6 rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">
            {editingId ? "Edit Status" : "New Status"}
          </h2>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-zinc-700">Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                maxLength={30}
                placeholder="e.g., Review, Testing, Blocked"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-zinc-700">Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formColor}
                  onChange={(e) => setFormColor(e.target.value)}
                  className="h-12 w-20 rounded-md border border-zinc-300 cursor-pointer"
                />
                <div className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-mono text-zinc-600">
                  {formColor}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-zinc-700">
                WIP Limit (optional)
              </label>
              <input
                type="number"
                value={formWipLimit}
                onChange={(e) => setFormWipLimit(e.target.value)}
                min="1"
                max="50"
                placeholder="Leave empty for unlimited"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
              <p className="text-xs text-zinc-500">
                Maximum number of issues allowed in this column. Column header will be highlighted when exceeded.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  editingId ? handleUpdate(editingId) : handleCreate()
                }
                className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
              >
                {editingId ? "Update" : "Create"}
              </button>
              <button
                onClick={cancelForm}
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {statuses.map((status) => (
          <div
            key={status.id}
            className="flex items-center justify-between rounded-md border border-zinc-200 bg-white p-3 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div
                className="h-5 w-5 rounded-md border border-zinc-300 shadow-sm"
                style={{ backgroundColor: status.color || "#3b82f6" }}
              />
              <div>
                <p className="text-sm font-medium text-zinc-900">{status.name}</p>
                <p className="text-xs text-zinc-500">
                  Position: {status.position}
                  {status.wip_limit && ` | WIP Limit: ${status.wip_limit}`}
                  {status.is_default && " • Default"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex flex-col gap-0.5">
                <button
                  onClick={() => handleMoveUp(status.id)}
                  disabled={statuses.findIndex((s) => s.id === status.id) === 0}
                  className="rounded-md px-2 py-0.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move up"
                >
                  ↑
                </button>
                <button
                  onClick={() => handleMoveDown(status.id)}
                  disabled={statuses.findIndex((s) => s.id === status.id) === statuses.length - 1}
                  className="rounded-md px-2 py-0.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move down"
                >
                  ↓
                </button>
              </div>
              {!status.is_default && (
                <>
                  <button
                    onClick={() => startEdit(status)}
                    className="rounded-md px-3 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(status.id)}
                    className="rounded-md px-3 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-800"
                  >
                    Delete
                  </button>
                </>
              )}
              {status.is_default && (
                <span className="rounded-md bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-500">
                  Default
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

