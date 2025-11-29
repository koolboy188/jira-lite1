"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

export default function InviteAcceptPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params.token;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [inviteInfo, setInviteInfo] = useState<{
    team_name: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    void loadInvite();
  }, [token]);

  async function loadInvite() {
    const { data: invite } = await supabaseBrowserClient
      .from("team_invites")
      .select(
        `
        email,
        expires_at,
        accepted_at,
        teams!inner(name)
      `
      )
      .eq("token", token)
      .is("deleted_at", null)
      .single();

    if (!invite) {
      setError("Invite not found or has been deleted");
      setLoading(false);
      return;
    }

    if (invite.accepted_at) {
      setError("This invite has already been accepted");
      setLoading(false);
      return;
    }

    if (new Date(invite.expires_at) < new Date()) {
      setError("This invite has expired");
      setLoading(false);
      return;
    }

    setInviteInfo({
      team_name: (invite as any).teams.name,
      email: invite.email,
    });
    setLoading(false);
  }

  async function handleAccept() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();

    if (!user) {
      router.push(`/login?redirect=/invites/${token}`);
      return;
    }

    if (user.email !== inviteInfo?.email) {
      setError(
        `This invite is for ${inviteInfo.email}, but you are logged in as ${user.email}`
      );
      return;
    }

    // Load invite to get team_id
    const { data: invite } = await supabaseBrowserClient
      .from("team_invites")
      .select("team_id")
      .eq("token", token)
      .single();

    if (!invite) {
      setError("Invite not found");
      return;
    }

    // Check if already a member
    const { data: existingMember } = await supabaseBrowserClient
      .from("team_members")
      .select("id")
      .eq("team_id", invite.team_id)
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .single();

    if (existingMember) {
      setError("You are already a member of this team");
      return;
    }

    // Add to team
    const { error: memberError } = await supabaseBrowserClient
      .from("team_members")
      .insert({
        team_id: invite.team_id,
        user_id: user.id,
        role: "MEMBER",
      });

    if (memberError) {
      setError(memberError.message);
      return;
    }

    // Mark invite as accepted
    await supabaseBrowserClient
      .from("team_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("token", token);

    // Log activity
    await supabaseBrowserClient.from("activity_logs").insert({
      team_id: invite.team_id,
      actor_id: user.id,
      event_type: "member_joined",
      target_type: "user",
      target_id: user.id,
    });

    setSuccess(true);
    setTimeout(() => {
      router.push(`/teams/${invite.team_id}`);
    }, 2000);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-zinc-600">Loading invite...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
        <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow">
          <h1 className="mb-4 text-xl font-semibold tracking-tight text-red-600">
            Invalid Invite
          </h1>
          <p className="mb-4 text-sm text-zinc-600">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
        <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow">
          <h1 className="mb-4 text-xl font-semibold tracking-tight text-green-600">
            Invite Accepted!
          </h1>
          <p className="mb-4 text-sm text-zinc-600">
            You have successfully joined {inviteInfo?.team_name}. Redirecting...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50" suppressHydrationWarning>
      <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight text-zinc-900">Team Invitation</h1>
        <div className="mb-6 space-y-2">
          <p className="text-sm text-zinc-600">
            You have been invited to join:
          </p>
          <p className="text-lg font-semibold text-zinc-900">{inviteInfo?.team_name}</p>
          <p className="text-xs text-zinc-500">
            Invite for: {inviteInfo?.email}
          </p>
        </div>

        <button
          onClick={handleAccept}
          className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
        >
          Accept Invitation
        </button>
      </div>
    </div>
  );
}

