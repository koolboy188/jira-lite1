"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type HistoryEntry = {
  id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
  actor_name: string;
  created_at: string;
};

export default function ChangeHistory({ issueId }: { issueId: string }) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadHistory();
  }, [issueId]);

  async function loadHistory() {
    const { data } = await supabaseBrowserClient
      .from("issue_histories")
      .select(
        `
        id,
        field,
        old_value,
        new_value,
        created_at,
        profiles!inner(name)
      `
      )
      .eq("issue_id", issueId)
      .order("created_at", { ascending: false });

    if (data) {
      const historyList = (data as any[]).map((h) => ({
        id: h.id,
        field: h.field,
        old_value: h.old_value,
        new_value: h.new_value,
        actor_name: h.profiles.name,
        created_at: h.created_at,
      }));
      setHistory(historyList);
    }
    setLoading(false);
  }

  function formatValue(value: string | null): string {
    if (!value) return "—";
    return value;
  }

  if (loading) {
    return <p className="text-sm text-zinc-600">Loading history...</p>;
  }

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold">Change History</h2>
      {history.length === 0 ? (
        <p className="text-sm text-zinc-400">No changes recorded</p>
      ) : (
        <div className="space-y-2">
          {history.map((entry) => (
            <div key={entry.id} className="rounded border bg-white p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium">
                  {entry.actor_name} changed {entry.field}
                </span>
                <span className="text-xs text-zinc-400">
                  {new Date(entry.created_at).toLocaleString()}
                </span>
              </div>
              <div className="text-xs text-zinc-600">
                <span className="line-through">{formatValue(entry.old_value)}</span>{" "}
                → <span className="font-medium">{formatValue(entry.new_value)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

