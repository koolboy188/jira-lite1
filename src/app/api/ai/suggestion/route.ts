import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  checkRateLimit,
  recordAIUsage,
  getCachedResult,
  saveCachedResult,
  generateSuggestion,
  generateCacheKey,
} from "@/lib/ai";
import { verifyIssueAccess } from "@/lib/authz";

export async function POST(request: NextRequest) {
  try {
    const { issueId, description } = await request.json();

    if (!issueId || !description) {
      return NextResponse.json(
        { error: "Missing issueId or description" },
        { status: 400 }
      );
    }

    if (description.length <= 10) {
      return NextResponse.json(
        { error: "Description must be more than 10 characters" },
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

    // Check rate limit
    const rateLimit = await checkRateLimit(supabase, user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    // Check cache
    const cacheKey = generateCacheKey("suggestion", issueId, description);
    const cached = await getCachedResult(
      supabase,
      issueId,
      "suggestion",
      cacheKey
    );
    if (cached) {
      return NextResponse.json({ suggestion: cached });
    }

    // Generate suggestion
    const suggestion = await generateSuggestion(description);

    // Record usage and cache
    await recordAIUsage(supabase, user.id);
    await saveCachedResult(
      supabase,
      user.id,
      issueId,
      "suggestion",
      cacheKey,
      suggestion
    );

    return NextResponse.json({ suggestion });
  } catch (error: any) {
    console.error("AI suggestion error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate suggestion" },
      { status: 500 }
    );
  }
}

