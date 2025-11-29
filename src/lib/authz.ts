import { SupabaseClient } from "@supabase/supabase-js";

/**
 * Verifies that a user is a member of a team
 * Returns the user's role if they are a member, null otherwise
 */
export async function verifyTeamMembership(
  supabase: SupabaseClient,
  userId: string,
  teamId: string
): Promise<{ role: "OWNER" | "ADMIN" | "MEMBER" } | null> {
  const { data, error } = await supabase
    .from("team_members")
    .select("role")
    .eq("team_id", teamId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (error || !data) {
    return null;
  }

  return { role: data.role };
}

/**
 * Verifies that a user has permission to access a project
 * Checks if user is a member of the team that owns the project
 */
export async function verifyProjectAccess(
  supabase: SupabaseClient,
  userId: string,
  projectId: string
): Promise<{ teamId: string; role: "OWNER" | "ADMIN" | "MEMBER" } | null> {
  // Get project's team_id
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("team_id")
    .eq("id", projectId)
    .is("deleted_at", null)
    .single();

  if (projectError || !project) {
    return null;
  }

  // Verify team membership
  const membership = await verifyTeamMembership(
    supabase,
    userId,
    project.team_id
  );

  if (!membership) {
    return null;
  }

  return {
    teamId: project.team_id,
    role: membership.role,
  };
}

/**
 * Verifies that a user has permission to access an issue
 * Checks if user is a member of the team that owns the project containing the issue
 */
export async function verifyIssueAccess(
  supabase: SupabaseClient,
  userId: string,
  issueId: string
): Promise<{
  teamId: string;
  projectId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
} | null> {
  // Get issue's project_id
  const { data: issue, error: issueError } = await supabase
    .from("issues")
    .select("project_id")
    .eq("id", issueId)
    .is("deleted_at", null)
    .single();

  if (issueError || !issue) {
    return null;
  }

  // Verify project access
  const access = await verifyProjectAccess(
    supabase,
    userId,
    issue.project_id
  );

  if (!access) {
    return null;
  }

  return {
    teamId: access.teamId,
    projectId: issue.project_id,
    role: access.role,
  };
}

/**
 * Checks if user has permission to perform an action
 * OWNER and ADMIN have full permissions
 * MEMBER has limited permissions
 */
export function hasPermission(
  role: "OWNER" | "ADMIN" | "MEMBER" | null,
  requiredRole: "OWNER" | "ADMIN" | "MEMBER" = "MEMBER"
): boolean {
  if (!role) return false;

  const roleHierarchy = {
    OWNER: 3,
    ADMIN: 2,
    MEMBER: 1,
  };

  return roleHierarchy[role] >= roleHierarchy[requiredRole];
}

