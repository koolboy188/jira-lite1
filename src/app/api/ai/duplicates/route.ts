import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, recordAIUsage, detectDuplicates } from "@/lib/ai";
import { verifyProjectAccess } from "@/lib/authz";

export async function POST(request: NextRequest) {
  try {
    const { title, description, projectId } = await request.json();

    if (!title || !projectId) {
      return NextResponse.json(
        { error: "Missing title or projectId" },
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

    // Verify project access (team membership check)
    const access = await verifyProjectAccess(supabase, user.id, projectId);
    if (!access) {
      return NextResponse.json(
        { error: "Project not found or access denied" },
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

    // Load recent issues in project (last 50 for comparison)
    const { data: issues } = await supabase
      .from("issues")
      .select("id, title, description")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!issues || issues.length === 0) {
      return NextResponse.json({ duplicates: [] });
    }

    // Detect duplicates
    const duplicateIds = await detectDuplicates(
      title,
      description || "",
      issues
    );

    // Record usage
    await recordAIUsage(supabase, user.id);

    return NextResponse.json({ duplicates: duplicateIds });
  } catch (error: any) {
    console.error("AI duplicates error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to detect duplicates" },
      { status: 500 }
    );
  }
}

