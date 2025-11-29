"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Label = {
  id: string;
  name: string;
  color: string;
};

export default function LabelsSettingsPage() {
  const params = useParams<{ teamId: string; projectId: string }>();
  const projectId = params.projectId;

  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formColor, setFormColor] = useState("#3b82f6");

  useEffect(() => {
    void loadLabels();
  }, [projectId]);

  async function loadLabels() {
    const { data } = await supabaseBrowserClient
      .from("project_labels")
      .select("id, name, color")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("name", { ascending: true });

    if (data) {
      setLabels(data as Label[]);
    }
    setLoading(false);
  }

  async function handleCreate() {
    if (!formName.trim()) return;

    if (labels.length >= 20) {
      alert("Maximum 20 labels per project");
      return;
    }

    const { error } = await supabaseBrowserClient
      .from("project_labels")
      .insert({
        project_id: projectId,
        name: formName.trim(),
        color: formColor,
      });

    if (error) {
      alert("Error creating label: " + error.message);
      return;
    }

    setFormName("");
    setFormColor("#3b82f6");
    setShowForm(false);
    void loadLabels();
  }

  async function handleUpdate(id: string) {
    if (!formName.trim()) return;

    const { error } = await supabaseBrowserClient
      .from("project_labels")
      .update({
        name: formName.trim(),
        color: formColor,
      })
      .eq("id", id);

    if (error) {
      alert("Error updating label: " + error.message);
      return;
    }

    setEditingId(null);
    setFormName("");
    setFormColor("#3b82f6");
    void loadLabels();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this label?")) return;

    const { error } = await supabaseBrowserClient
      .from("project_labels")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      alert("Error deleting label: " + error.message);
      return;
    }

    void loadLabels();
  }

  function startEdit(label: Label) {
    setEditingId(label.id);
    setFormName(label.name);
    setFormColor(label.color);
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setFormName("");
    setFormColor("#3b82f6");
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Labels</h1>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
          }}
          disabled={labels.length >= 20}
          className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          + Add Label
        </button>
      </div>

      {showForm && (
        <div className="mb-6 rounded border bg-white p-4">
          <h2 className="mb-4 text-sm font-semibold">
            {editingId ? "Edit Label" : "New Label"}
          </h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                maxLength={30}
                className="w-full rounded border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Color</label>
              <input
                type="color"
                value={formColor}
                onChange={(e) => setFormColor(e.target.value)}
                className="h-10 w-full rounded border"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  editingId ? handleUpdate(editingId) : handleCreate()
                }
                className="rounded bg-black px-4 py-2 text-sm text-white"
              >
                {editingId ? "Update" : "Create"}
              </button>
              <button
                onClick={cancelForm}
                className="rounded border px-4 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {labels.map((label) => (
          <div
            key={label.id}
            className="flex items-center justify-between rounded border bg-white p-3"
          >
            <div className="flex items-center gap-2">
              <div
                className="h-3 w-3 rounded"
                style={{ backgroundColor: label.color }}
              />
              <span className="text-sm">{label.name}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => startEdit(label)}
                className="text-xs text-zinc-600 hover:text-zinc-900"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(label.id)}
                className="text-xs text-red-600 hover:text-red-800"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

