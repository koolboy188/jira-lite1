import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { notifyDueDate } from "@/lib/notifications";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/**
 * API route to check and create due date reminder notifications
 * This should be called by a cron job or scheduled task
 * 
 * Usage:
 * - Call GET /api/notifications/due-date-reminders to check and create notifications
 * - Can be scheduled via Vercel Cron Jobs, GitHub Actions, or external cron service
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // Find issues due tomorrow (approaching)
    const { data: approachingIssues } = await supabase
      .from("issues")
      .select("id, title, assignee_id, due_date")
      .gte("due_date", tomorrow.toISOString().split("T")[0])
      .lt("due_date", new Date(tomorrow.getTime() + 86400000).toISOString().split("T")[0])
      .not("assignee_id", "is", null)
      .is("deleted_at", null);

    // Find issues due today
    const { data: todayIssues } = await supabase
      .from("issues")
      .select("id, title, assignee_id, due_date")
      .gte("due_date", todayStart.toISOString())
      .lte("due_date", todayEnd.toISOString())
      .not("assignee_id", "is", null)
      .is("deleted_at", null);

    let createdCount = 0;

    // Create notifications for approaching issues
    if (approachingIssues) {
      for (const issue of approachingIssues) {
        if (issue.assignee_id && issue.due_date) {
          // Check if notification already exists
          const { data: existing } = await supabase
            .from("notifications")
            .select("id")
            .eq("user_id", issue.assignee_id)
            .eq("type", "due_date_approaching")
            .eq("payload->>issue_id", issue.id)
            .is("read_at", null)
            .limit(1);

          if (!existing || existing.length === 0) {
            await notifyDueDate(
              supabase,
              issue.assignee_id,
              issue.id,
              issue.title,
              issue.due_date,
              "approaching"
            );
            createdCount++;
          }
        }
      }
    }

    // Create notifications for today issues
    if (todayIssues) {
      for (const issue of todayIssues) {
        if (issue.assignee_id && issue.due_date) {
          // Check if notification already exists
          const { data: existing } = await supabase
            .from("notifications")
            .select("id")
            .eq("user_id", issue.assignee_id)
            .eq("type", "due_date_today")
            .eq("payload->>issue_id", issue.id)
            .is("read_at", null)
            .limit(1);

          if (!existing || existing.length === 0) {
            await notifyDueDate(
              supabase,
              issue.assignee_id,
              issue.id,
              issue.title,
              issue.due_date,
              "today"
            );
            createdCount++;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      approaching: approachingIssues?.length || 0,
      today: todayIssues?.length || 0,
      notificationsCreated: createdCount,
    });
  } catch (error: any) {
    console.error("Error creating due date reminders:", error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

