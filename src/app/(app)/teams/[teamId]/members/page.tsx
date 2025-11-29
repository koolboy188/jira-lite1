"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Member = {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  created_at: string;
};

type CurrentUserRole = {
  role: "OWNER" | "ADMIN" | "MEMBER" | null;
  user_id: string | null;
};

export default function TeamMembersPage() {
  const params = useParams<{ teamId: string }>();
  const router = useRouter();
  const teamId = params.teamId;

  const [members, setMembers] = useState<Member[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<CurrentUserRole>({
    role: null,
    user_id: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");

  useEffect(() => {
    void loadData();
  }, [teamId]);

  async function loadData() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Load current user's role
    const { data: userMember } = await supabaseBrowserClient
      .from("team_members")
      .select("role, user_id")
      .eq("team_id", teamId)
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .single();

    if (userMember) {
      setCurrentUserRole({
        role: userMember.role,
        user_id: user.id,
      });
    }

    // Load all members
    const { data: membersData } = await supabaseBrowserClient
      .from("team_members")
      .select(
        `
        id,
        user_id,
        role,
        created_at,
        profiles!inner(id, name, email)
      `
      )
      .eq("team_id", teamId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (membersData) {
      const memberList = (membersData as any[]).map((m) => ({
        id: m.id,
        user_id: m.user_id,
        name: m.profiles.name,
        email: m.profiles.email,
        role: m.role,
        created_at: m.created_at,
      }));
      setMembers(memberList);
    }

    setLoading(false);
  }

  async function handleKick(memberId: string, memberUserId: string) {
    if (!confirm("Are you sure you want to remove this member?")) return;

    const { error } = await supabaseBrowserClient
      .from("team_members")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", memberId);

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    // Log activity
    await logActivity("member_kicked", memberUserId);

    void loadData();
  }

  async function handleLeave() {
    if (!confirm("Are you sure you want to leave this team?")) return;

    const { error } = await supabaseBrowserClient
      .from("team_members")
      .update({ deleted_at: new Date().toISOString() })
      .eq("team_id", teamId)
      .eq("user_id", currentUserRole.user_id);

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    router.push("/teams");
  }

  async function handleChangeRole(
    memberId: string,
    memberUserId: string,
    newRole: "ADMIN" | "MEMBER"
  ) {
    if (newRole === "OWNER") {
      // Transfer ownership
      const { error: transferError } = await supabaseBrowserClient
        .from("teams")
        .update({ owner_id: memberUserId })
        .eq("id", teamId);

      if (transferError) {
        alert("Error: " + transferError.message);
        return;
      }

      // Update roles: new owner becomes OWNER, old owner becomes ADMIN
      await supabaseBrowserClient
        .from("team_members")
        .update({ role: "ADMIN" })
        .eq("team_id", teamId)
        .eq("user_id", currentUserRole.user_id);

      await supabaseBrowserClient
        .from("team_members")
        .update({ role: "OWNER" })
        .eq("id", memberId);
    } else {
      // Promote or demote
      const { error } = await supabaseBrowserClient
        .from("team_members")
        .update({ role: newRole })
        .eq("id", memberId);

      if (error) {
        alert("Error: " + error.message);
        return;
      }
    }

    // Log activity
    await logActivity("role_changed", memberUserId, { new_role: newRole });

    void loadData();
  }

  async function handleInvite() {
    if (!inviteEmail.trim()) {
      alert("Please enter an email");
      return;
    }

    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Generate token
    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const { error } = await supabaseBrowserClient
      .from("team_invites")
      .insert({
        team_id: teamId,
        email: inviteEmail.trim(),
        token,
        expires_at: expiresAt.toISOString(),
      });

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    // TODO: Send email with invite link
    // For now, just show success message
    alert(
      `Invite sent to ${inviteEmail}. Invite link: ${window.location.origin}/invites/${token}`
    );

    setInviteEmail("");
    setShowInviteForm(false);
    void loadData();
  }

  async function logActivity(
    eventType: string,
    targetUserId: string | null = null,
    metadata: any = {}
  ) {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    await supabaseBrowserClient.from("activity_logs").insert({
      team_id: teamId,
      actor_id: user.id,
      event_type: eventType,
      target_type: "user",
      target_id: targetUserId,
      metadata,
    });
  }

  const canManageMembers =
    currentUserRole.role === "OWNER" || currentUserRole.role === "ADMIN";
  const isOwner = currentUserRole.role === "OWNER";

  if (loading) {
    return (
      <div className="p-4 sm:p-6">
        <p className="text-sm font-medium text-zinc-600">Loading members...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Team Members</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage team members, roles, and permissions
          </p>
        </div>
        {canManageMembers && (
          <button
            onClick={() => setShowInviteForm(!showInviteForm)}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            + Invite Member
          </button>
        )}
      </div>

      {showInviteForm && canManageMembers && (
        <div className="mb-6 rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">Invite Member</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Enter email address"
              className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
            />
            <div className="flex gap-2">
              <button
                onClick={handleInvite}
                className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
              >
                Send Invite
              </button>
              <button
                onClick={() => {
                  setShowInviteForm(false);
                  setInviteEmail("");
                }}
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white shadow-sm">
        <table className="w-full">
          <thead className="border-b border-zinc-200 bg-zinc-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">Name</th>
              <th className="px-3 py-3 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">Email</th>
              <th className="px-3 py-3 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">Role</th>
              <th className="px-3 py-3 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">
                Join Date
              </th>
              {canManageMembers && (
                <th className="px-3 py-3 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr>
                <td colSpan={canManageMembers ? 5 : 4} className="px-4 py-8 text-center text-sm text-zinc-500">
                  No members found
                </td>
              </tr>
            ) : (
              members.map((member) => (
                <tr key={member.id} className="border-b border-zinc-200 transition-colors hover:bg-zinc-50">
                  <td className="px-3 py-3 text-sm font-medium text-zinc-900 sm:px-4">{member.name}</td>
                  <td className="px-3 py-3 text-sm text-zinc-600 sm:px-4">
                    {member.email}
                  </td>
                  <td className="px-3 py-3 text-sm sm:px-4">
                    <span
                      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
                        member.role === "OWNER"
                          ? "bg-purple-100 text-purple-800"
                          : member.role === "ADMIN"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-zinc-100 text-zinc-800"
                      }`}
                    >
                      {member.role}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm text-zinc-600 sm:px-4">
                    {new Date(member.created_at).toLocaleDateString()}
                  </td>
                  {canManageMembers && (
                    <td className="px-3 py-3 text-sm sm:px-4">
                      <div className="flex flex-wrap gap-2">
                        {isOwner && member.user_id !== currentUserRole.user_id && (
                          <>
                            {member.role === "MEMBER" && (
                              <button
                                onClick={() =>
                                  handleChangeRole(member.id, member.user_id, "ADMIN")
                                }
                                className="rounded-md px-2 py-1 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                              >
                                Promote
                              </button>
                            )}
                            {member.role === "ADMIN" && (
                              <>
                                <button
                                  onClick={() =>
                                    handleChangeRole(member.id, member.user_id, "MEMBER")
                                  }
                                  className="rounded-md px-2 py-1 text-xs font-medium text-yellow-600 transition-colors hover:bg-yellow-50 hover:text-yellow-800"
                                >
                                  Demote
                                </button>
                                <button
                                  onClick={() =>
                                    handleChangeRole(member.id, member.user_id, "OWNER")
                                  }
                                  className="rounded-md px-2 py-1 text-xs font-medium text-purple-600 transition-colors hover:bg-purple-50 hover:text-purple-800"
                                >
                                  Transfer Owner
                                </button>
                              </>
                            )}
                            {(member.role === "MEMBER" ||
                              (member.role === "ADMIN" && isOwner)) && (
                              <button
                                onClick={() => handleKick(member.id, member.user_id)}
                                className="rounded-md px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-800"
                              >
                                Kick
                              </button>
                            )}
                          </>
                        )}
                        {!isOwner &&
                          member.role === "MEMBER" &&
                          member.user_id !== currentUserRole.user_id && (
                            <button
                              onClick={() => handleKick(member.id, member.user_id)}
                              className="rounded-md px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-800"
                            >
                              Kick
                            </button>
                          )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {currentUserRole.role !== "OWNER" && (
        <div className="mt-6">
          <button
            onClick={handleLeave}
            className="rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 hover:text-red-700"
          >
            Leave Team
          </button>
        </div>
      )}
    </div>
  );
}

