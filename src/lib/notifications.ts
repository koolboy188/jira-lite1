import { SupabaseClient } from "@supabase/supabase-js";

/**
 * Creates a notification for a user
 */
export async function createNotification(
  supabase: SupabaseClient,
  userId: string,
  type: string,
  payload: Record<string, any>
) {
  await supabase.from("notifications").insert({
    user_id: userId,
    type,
    payload,
  });
}

/**
 * Creates notification when issue is assigned
 */
export async function notifyIssueAssigned(
  supabase: SupabaseClient,
  assigneeId: string | null,
  issueId: string,
  issueTitle: string
) {
  if (!assigneeId) return;

  await createNotification(supabase, assigneeId, "issue_assigned", {
    issue_id: issueId,
    issue_title: issueTitle,
  });
}

/**
 * Creates notification when comment is added
 */
export async function notifyCommentAdded(
  supabase: SupabaseClient,
  issueId: string,
  issueTitle: string,
  commenterId: string,
  commenterName: string,
  issueOwnerId: string | null,
  issueAssigneeId: string | null
) {
  // Notify issue owner (if different from commenter)
  if (issueOwnerId && issueOwnerId !== commenterId) {
    await createNotification(supabase, issueOwnerId, "comment_added", {
      issue_id: issueId,
      issue_title: issueTitle,
      commenter_name: commenterName,
    });
  }

  // Notify assignee (if different from commenter and owner)
  if (
    issueAssigneeId &&
    issueAssigneeId !== commenterId &&
    issueAssigneeId !== issueOwnerId
  ) {
    await createNotification(supabase, issueAssigneeId, "comment_added", {
      issue_id: issueId,
      issue_title: issueTitle,
      commenter_name: commenterName,
    });
  }
}

/**
 * Creates notification for due date reminders
 */
export async function notifyDueDate(
  supabase: SupabaseClient,
  assigneeId: string | null,
  issueId: string,
  issueTitle: string,
  dueDate: string,
  type: "approaching" | "today"
) {
  if (!assigneeId) return;

  const notificationType =
    type === "approaching"
      ? "due_date_approaching"
      : "due_date_today";

  await createNotification(supabase, assigneeId, notificationType, {
    issue_id: issueId,
    issue_title: issueTitle,
    due_date: dueDate,
  });
}

