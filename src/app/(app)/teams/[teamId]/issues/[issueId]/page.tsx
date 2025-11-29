"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import IssueDetail from "@/components/issues/IssueDetail";

export default function IssueDetailPage() {
  const params = useParams<{ teamId: string; issueId: string }>();
  const router = useRouter();
  const teamId = params.teamId;
  const issueId = params.issueId;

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
        <IssueDetail issueId={issueId} teamId={teamId} />
      </div>
    </div>
  );
}

