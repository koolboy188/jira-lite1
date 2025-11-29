"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import IssueForm from "@/components/issues/IssueForm";

export default function NewIssuePage() {
  const params = useParams<{ teamId: string; projectId: string }>();
  const router = useRouter();
  const teamId = params.teamId;
  const projectId = params.projectId;
  const [isArchived, setIsArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void checkArchived();
  }, [projectId]);

  async function checkArchived() {
    const { data: project } = await supabaseBrowserClient
      .from("projects")
      .select("is_archived")
      .eq("id", projectId)
      .single();

    if (project?.is_archived) {
      setIsArchived(true);
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading...</p>
      </div>
    );
  }

  if (isArchived) {
    return (
      <div className="flex h-screen flex-col">
        <div className="border-b bg-white p-4">
          <button
            onClick={() => router.back()}
            className="mb-2 text-sm text-zinc-600 hover:text-zinc-900"
          >
            ← Back
          </button>
        </div>
        <div className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-2xl rounded border border-yellow-200 bg-yellow-50 p-6">
            <h2 className="mb-2 text-lg font-semibold text-yellow-800">
              Project is Archived
            </h2>
            <p className="mb-4 text-sm text-yellow-700">
              This project is archived. You cannot create new issues in archived
              projects.
            </p>
            <button
              onClick={() => router.back()}
              className="rounded bg-black px-4 py-2 text-sm text-white"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <div className="border-b bg-white p-4">
        <button
          onClick={() => router.back()}
          className="mb-2 text-sm text-zinc-600 hover:text-zinc-900"
        >
          ← Back
        </button>
      </div>
      <div className="flex-1 overflow-auto">
        <IssueForm
          projectId={projectId}
          teamId={teamId}
          onCancel={() => router.back()}
          onSuccess={() => router.back()}
        />
      </div>
    </div>
  );
}

