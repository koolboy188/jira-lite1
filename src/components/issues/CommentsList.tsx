"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Comment = {
  id: string;
  content: string;
  author_id: string;
  author_name: string;
  created_at: string;
  updated_at: string;
};

export default function CommentsList({
  issueId,
  teamId,
  isReadOnly = false,
}: {
  issueId: string;
  teamId: string;
  isReadOnly?: boolean;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newContent, setNewContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [commentSummary, setCommentSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const pageSize = 20;

  useEffect(() => {
    void loadComments();
    void getCurrentUser();
  }, [issueId]);

  async function getCurrentUser() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (user) setCurrentUserId(user.id);
  }

  async function loadComments(reset = false) {
    const currentPage = reset ? 1 : page;
    const from = (currentPage - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await supabaseBrowserClient
      .from("comments")
      .select(
        `
        id,
        content,
        author_id,
        created_at,
        updated_at,
        profiles!inner(id, name)
      `
      )
      .eq("issue_id", issueId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .range(from, to);

    if (error) {
      console.error("Error loading comments:", error);
      return;
    }

    if (data) {
      const commentList = (data as any[]).map((c) => ({
        id: c.id,
        content: c.content,
        author_id: c.author_id,
        author_name: c.profiles.name,
        created_at: c.created_at,
        updated_at: c.updated_at,
      }));

      if (reset) {
        setComments(commentList);
        setPage(2);
      } else {
        setComments((prev) => [...prev, ...commentList]);
        setPage((prev) => prev + 1);
      }

      setHasMore(data.length === pageSize);
    }
  }

  async function handleAdd() {
    if (!newContent.trim()) return;

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    setLoading(true);

    // Get issue info for notification
    const { data: issueData } = await supabaseBrowserClient
      .from("issues")
      .select("title, owner_id, assignee_id")
      .eq("id", issueId)
      .single();

    // Get commenter name
    const { data: profileData } = await supabaseBrowserClient
      .from("profiles")
      .select("name")
      .eq("id", user.id)
      .single();

    const { error } = await supabaseBrowserClient.from("comments").insert({
      issue_id: issueId,
      author_id: user.id,
      content: newContent.trim(),
    });

    if (error) {
      alert("Error adding comment: " + error.message);
      setLoading(false);
      return;
    }

    // Create notifications
    if (issueData && profileData) {
      const { notifyCommentAdded } = await import("@/lib/notifications");
      await notifyCommentAdded(
        supabaseBrowserClient,
        issueId,
        issueData.title,
        user.id,
        profileData.name,
        issueData.owner_id,
        issueData.assignee_id
      );
    }

    setNewContent("");
    void loadComments(true);
    setLoading(false);
    // Invalidate comment summary cache when new comment is added
    setCommentSummary(null);
  }

  async function handleUpdate(id: string) {
    if (!editContent.trim()) return;

    const { error } = await supabaseBrowserClient
      .from("comments")
      .update({
        content: editContent.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      alert("Error updating comment: " + error.message);
      return;
    }

    setEditingId(null);
    setEditContent("");
    void loadComments(true);
  }

  function startEdit(comment: Comment) {
    setEditingId(comment.id);
    setEditContent(comment.content);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this comment?")) return;

    const { error } = await supabaseBrowserClient
      .from("comments")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      alert("Error deleting comment: " + error.message);
      return;
    }

    void loadComments();
  }

  async function handleGenerateSummary() {
    if (comments.length < 5) return;

    setSummaryLoading(true);
    try {
      const {
        data: { session },
      } = await supabaseBrowserClient.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch("/api/ai/comment-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ issueId }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate summary");
      }

      setCommentSummary(data.summary);
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Comments</h2>
          {comments.length >= 5 && (
            <button
              onClick={handleGenerateSummary}
              disabled={summaryLoading}
              className="rounded bg-black px-3 py-1 text-xs text-white disabled:opacity-50"
            >
              {summaryLoading ? "Generating..." : "AI Comment Summary"}
            </button>
          )}
        </div>
        {commentSummary && (
          <div className="mb-4 rounded border bg-zinc-50 p-3">
            <h3 className="mb-2 text-xs font-semibold">Discussion Summary</h3>
            <p className="text-sm">{commentSummary}</p>
          </div>
        )}
        {!isReadOnly ? (
          <>
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Add a comment..."
              maxLength={1000}
              rows={3}
              className="w-full rounded border px-3 py-2 text-sm"
            />
            <button
              onClick={handleAdd}
              disabled={loading || !newContent.trim()}
              className="mt-2 rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              Add Comment
            </button>
          </>
        ) : (
          <div className="rounded border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
            Comments are read-only because this project is archived.
          </div>
        )}
      </div>

      <div className="space-y-3">
        {comments.map((comment) => (
          <div key={comment.id} className="rounded border bg-white p-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-medium">{comment.author_name}</span>
              {currentUserId === comment.author_id && !isReadOnly && (
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(comment)}
                    className="text-xs text-zinc-600 hover:text-zinc-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="text-xs text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
            {editingId === comment.id ? (
              <div className="space-y-2">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="w-full rounded border px-2 py-1 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdate(comment.id)}
                    className="rounded bg-black px-3 py-1 text-xs text-white"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(null);
                      setEditContent("");
                    }}
                    className="rounded border px-3 py-1 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-700">{comment.content}</p>
            )}
            <p className="mt-1 text-xs text-zinc-400">
              {new Date(comment.created_at).toLocaleString()}
              {comment.updated_at !== comment.created_at && " (edited)"}
            </p>
          </div>
        ))}
        {comments.length === 0 && (
          <p className="text-sm text-zinc-400">No comments yet</p>
        )}
        {hasMore && (
          <button
            onClick={() => void loadComments()}
            className="w-full rounded border px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
          >
            Load More
          </button>
        )}
      </div>
    </div>
  );
}

