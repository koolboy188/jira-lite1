import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  checkRateLimit,
  recordAIUsage,
  getCachedResult,
  saveCachedResult,
  summarizeComments,
  generateCacheKey,
} from "@/lib/ai";
import { verifyIssueAccess } from "@/lib/authz";

export async function POST(request: NextRequest) {
  try {
    const { issueId } = await request.json();

    if (!issueId) {
      return NextResponse.json(
        { error: "Missing issueId" },
        { status: 400 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Get user
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify issue access (team membership check)
    const access = await verifyIssueAccess(supabase, user.id, issueId);
    if (!access) {
      return NextResponse.json(
        { error: "Issue not found or access denied" },
        { status: 404 }
      );
    }

    // Load comments
    const { data: commentsData } = await supabase
      .from("comments")
      .select(
        `
        content,
        created_at,
        profiles!inner(name)
      `
      )
      .eq("issue_id", issueId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (!commentsData || commentsData.length < 5) {
      return NextResponse.json(
        { error: "At least 5 comments required" },
        { status: 400 }
      );
    }

    const comments = (commentsData as any[]).map((c) => ({
      author: c.profiles.name,
      content: c.content,
      created_at: c.created_at,
    }));

    // Check rate limit
    const rateLimit = await checkRateLimit(supabase, user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    // Check cache (use comment count as part of cache key)
    const cacheKey = generateCacheKey(
      "comment_summary",
      issueId,
      comments.length.toString()
    );
    const cached = await getCachedResult(
      supabase,
      issueId,
      "comment_summary",
      cacheKey
    );
    if (cached) {
      return NextResponse.json({ summary: cached });
    }

    // Generate summary
    const summary = await summarizeComments(comments);

    // Record usage and cache
    await recordAIUsage(supabase, user.id);
    await saveCachedResult(
      supabase,
      user.id,
      issueId,
      "comment_summary",
      cacheKey,
      summary
    );

    return NextResponse.json({ summary });
  } catch (error: any) {
    console.error("AI comment summary error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate comment summary" },
      { status: 500 }
    );
  }
}

