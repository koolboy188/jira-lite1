"use client";

import { useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

export default function AISummary({
  issueId,
  description,
}: {
  issueId: string;
  description: string;
}) {
  const [summary, setSummary] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canGenerate = description.length > 10;

  async function handleGenerateSummary() {
    if (!canGenerate) return;
    setLoading(true);
    setError(null);

    try {
      const {
        data: { session },
      } = await supabaseBrowserClient.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch("/api/ai/summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ issueId, description }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate summary");
      }

      setSummary(data.summary);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateSuggestion() {
    if (!canGenerate) return;
    setSuggestionLoading(true);
    setError(null);

    try {
      const {
        data: { session },
      } = await supabaseBrowserClient.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch("/api/ai/suggestion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ issueId, description }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate suggestion");
      }

      setSuggestion(data.suggestion);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSuggestionLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">AI Summary</h2>
          <button
            onClick={handleGenerateSummary}
            disabled={!canGenerate || loading}
            className="rounded bg-black px-3 py-1 text-xs text-white disabled:opacity-50"
          >
            {loading ? "Generating..." : "Generate Summary"}
          </button>
        </div>
        {!canGenerate && (
          <p className="text-xs text-zinc-400">
            Description must be more than 10 characters
          </p>
        )}
        {error && (
          <p className="text-xs text-red-600">{error}</p>
        )}
        {summary && (
          <div className="rounded border bg-zinc-50 p-3">
            <p className="text-sm">{summary}</p>
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">AI Suggestion</h2>
          <button
            onClick={handleGenerateSuggestion}
            disabled={!canGenerate || suggestionLoading}
            className="rounded bg-black px-3 py-1 text-xs text-white disabled:opacity-50"
          >
            {suggestionLoading ? "Generating..." : "Get Suggestion"}
          </button>
        </div>
        {suggestion && (
          <div className="rounded border bg-zinc-50 p-3">
            <p className="text-sm">{suggestion}</p>
          </div>
        )}
      </div>
    </div>
  );
}

