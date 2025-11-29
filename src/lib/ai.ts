import OpenAI from "openai";
import { SupabaseClient } from "@supabase/supabase-js";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type AITaskType =
  | "summary"
  | "suggestion"
  | "labels"
  | "duplicates"
  | "comment_summary";

/**
 * Checks if user has exceeded rate limits for AI requests.
 * Returns null if allowed, or an error message if rate limited.
 */
export async function checkRateLimit(
  supabase: SupabaseClient,
  userId: string
): Promise<{ allowed: boolean; message?: string; retryAfter?: number }> {
  const now = new Date();
  const oneMinuteAgo = new Date(now.getTime() - 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Check per-minute limit (10 requests)
  const { data: recentRequests } = await supabase
    .from("ai_rate_limits")
    .select("created_at")
    .eq("user_id", userId)
    .gte("created_at", oneMinuteAgo.toISOString());

  if (recentRequests && recentRequests.length >= 10) {
    const oldest = new Date(recentRequests[0].created_at);
    const retryAfter = Math.ceil((60 - (now.getTime() - oldest.getTime()) / 1000) / 60);
    return {
      allowed: false,
      message: `Rate limit exceeded: 10 requests per minute. Retry after ${retryAfter} minute(s).`,
      retryAfter,
    };
  }

  // Check per-day limit (100 requests)
  const { data: dailyRequests } = await supabase
    .from("ai_rate_limits")
    .select("created_at")
    .eq("user_id", userId)
    .gte("created_at", oneDayAgo.toISOString());

  if (dailyRequests && dailyRequests.length >= 100) {
    return {
      allowed: false,
      message: "Rate limit exceeded: 100 requests per day. Try again tomorrow.",
    };
  }

  return { allowed: true };
}

/**
 * Records an AI API call for rate limiting.
 */
export async function recordAIUsage(
  supabase: SupabaseClient,
  userId: string
) {
  await supabase.from("ai_rate_limits").insert({
    user_id: userId,
  });
}

/**
 * Generates a cache key for AI results based on issue content.
 */
export function generateCacheKey(
  taskType: AITaskType,
  issueId: string,
  content: string
): string {
  // Simple hash of content (for description changes, etc.)
  return `${taskType}:${issueId}:${content.length}:${content.substring(0, 50)}`;
}

/**
 * Gets cached AI result if available.
 */
export async function getCachedResult(
  supabase: SupabaseClient,
  issueId: string,
  taskType: AITaskType,
  cacheKey: string
): Promise<string | null> {
  const { data } = await supabase
    .from("ai_results")
    .select("content")
    .eq("issue_id", issueId)
    .eq("kind", taskType)
    .eq("cache_key", cacheKey)
    .single();

  return data?.content || null;
}

/**
 * Saves AI result to cache.
 */
export async function saveCachedResult(
  supabase: SupabaseClient,
  userId: string,
  issueId: string,
  taskType: AITaskType,
  cacheKey: string,
  content: string
) {
  // Upsert: update if exists, insert if not
  await supabase.from("ai_results").upsert(
    {
      user_id: userId,
      issue_id: issueId,
      kind: taskType,
      cache_key: cacheKey,
      content,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "issue_id,kind,cache_key",
    }
  );
}

/**
 * Generates AI summary for an issue description.
 */
export async function generateSummary(description: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that summarizes issue descriptions concisely. Provide a 2-4 sentence summary.",
      },
      {
        role: "user",
        content: `Summarize this issue description:\n\n${description}`,
      },
    ],
    max_tokens: 200,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content || "Unable to generate summary.";
}

/**
 * Generates AI suggestion for solving an issue.
 */
export async function generateSuggestion(description: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that suggests approaches to solve technical issues. Provide practical, actionable suggestions.",
      },
      {
        role: "user",
        content: `Suggest an approach to solve this issue:\n\n${description}`,
      },
    ],
    max_tokens: 300,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content || "Unable to generate suggestion.";
}

/**
 * Recommends labels for an issue based on title and description.
 */
export async function recommendLabels(
  title: string,
  description: string,
  availableLabels: Array<{ name: string; id: string }>
): Promise<string[]> {
  const labelNames = availableLabels.map((l) => l.name).join(", ");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that recommends labels for issues. Return only the label names (comma-separated, max 3) that best match the issue. If no labels match, return an empty string.",
      },
      {
        role: "user",
        content: `Issue title: ${title}\n\nIssue description: ${description}\n\nAvailable labels: ${labelNames}\n\nRecommend up to 3 matching labels (comma-separated):`,
      },
    ],
    max_tokens: 50,
    temperature: 0.5,
  });

  const recommended = response.choices[0]?.message?.content?.trim() || "";
  if (!recommended) return [];

  const recommendedNames = recommended
    .split(",")
    .map((n) => n.trim())
    .filter((n) => n);

  // Map label names to IDs
  const recommendedIds: string[] = [];
  for (const name of recommendedNames) {
    const label = availableLabels.find(
      (l) => l.name.toLowerCase() === name.toLowerCase()
    );
    if (label && recommendedIds.length < 3) {
      recommendedIds.push(label.id);
    }
  }

  return recommendedIds;
}

/**
 * Detects duplicate issues by comparing title and description.
 */
export async function detectDuplicates(
  title: string,
  description: string,
  candidateIssues: Array<{ id: string; title: string; description: string | null }>
): Promise<string[]> {
  if (candidateIssues.length === 0) return [];

  const candidatesText = candidateIssues
    .map((issue, idx) => {
      return `Issue ${idx + 1} (ID: ${issue.id}):\nTitle: ${issue.title}\nDescription: ${issue.description || "N/A"}`;
    })
    .join("\n\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that detects duplicate issues. Return only the issue IDs (comma-separated, max 3) that are similar to the new issue. If no duplicates, return an empty string.",
      },
      {
        role: "user",
        content: `New issue:\nTitle: ${title}\nDescription: ${description}\n\nCandidate issues:\n${candidatesText}\n\nReturn up to 3 similar issue IDs (comma-separated):`,
      },
    ],
    max_tokens: 50,
    temperature: 0.3,
  });

  const duplicateIds = response.choices[0]?.message?.content?.trim() || "";
  if (!duplicateIds) return [];

  return duplicateIds
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id && candidateIssues.some((c) => c.id === id))
    .slice(0, 3);
}

/**
 * Summarizes comments for an issue.
 */
export async function summarizeComments(
  comments: Array<{ author: string; content: string; created_at: string }>
): Promise<string> {
  const commentsText = comments
    .map(
      (c, idx) =>
        `Comment ${idx + 1} by ${c.author}:\n${c.content}\n---`
    )
    .join("\n\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that summarizes discussion threads. Provide a 3-5 sentence summary of the discussion and any key decisions made.",
      },
      {
        role: "user",
        content: `Summarize this discussion:\n\n${commentsText}`,
      },
    ],
    max_tokens: 300,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content || "Unable to generate summary.";
}

