import { SupabaseClient } from "@supabase/supabase-js";

/**
 * Logs a change to an issue in the issue_histories table.
 * This should be called whenever an issue field is updated.
 */
export async function logIssueChange(
  supabase: SupabaseClient,
  issueId: string,
  actorId: string,
  field: string,
  oldValue: string | null,
  newValue: string | null
) {
  // Only log if value actually changed
  if (oldValue === newValue) return;

  await supabase.from("issue_histories").insert({
    issue_id: issueId,
    actor_id: actorId,
    field,
    old_value: oldValue,
    new_value: newValue,
  });
}

