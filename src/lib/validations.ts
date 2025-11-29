import { z } from "zod";

// User validations
export const userProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().email("Invalid email address"),
});

// Team validations
export const teamSchema = z.object({
  name: z.string().min(1, "Team name is required").max(100, "Team name must be less than 100 characters"),
});

// Project validations
export const projectSchema = z.object({
  name: z.string().min(1, "Project name is required").max(100, "Project name must be less than 100 characters"),
  description: z.string().max(2000, "Description must be less than 2000 characters").optional().nullable(),
});

// Issue validations
export const issueSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  description: z.string().max(10000, "Description must be less than 10000 characters").optional().nullable(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"], {
    errorMap: () => ({ message: "Priority must be HIGH, MEDIUM, or LOW" }),
  }),
  due_date: z.string().datetime().optional().nullable(),
  assignee_id: z.string().uuid().optional().nullable(),
  status_id: z.string().uuid(),
  project_id: z.string().uuid(),
});

// Comment validations
export const commentSchema = z.object({
  content: z.string().min(1, "Comment is required").max(1000, "Comment must be less than 1000 characters"),
  issue_id: z.string().uuid(),
});

// Label validations
export const labelSchema = z.object({
  name: z.string().min(1, "Label name is required").max(30, "Label name must be less than 30 characters"),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, "Color must be a valid HEX color"),
  project_id: z.string().uuid(),
});

// Status validations
export const statusSchema = z.object({
  name: z.string().min(1, "Status name is required").max(30, "Status name must be less than 30 characters"),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, "Color must be a valid HEX color").optional().nullable(),
  wip_limit: z.number().int().min(1).max(50).optional().nullable(),
  project_id: z.string().uuid(),
});

// Search validations
export const searchSchema = z.object({
  q: z.string().min(1, "Search query is required").max(200, "Search query must be less than 200 characters"),
  type: z.enum(["all", "issues", "projects", "teams"]).optional(),
});

// Time tracking validations
export const timeLogSchema = z.object({
  issue_id: z.string().uuid(),
  hours: z.number().positive("Hours must be positive").max(24, "Hours cannot exceed 24"),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  logged_at: z.string().datetime(),
});

// Helper function to sanitize strings
export function sanitizeString(input: string): string {
  return input.trim().replace(/[<>]/g, "");
}

// Helper function to validate and sanitize
export function validateAndSanitize<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: z.ZodError } {
  const result = schema.safeParse(data);
  
  if (result.success) {
    // Sanitize string fields
    const sanitized = Object.entries(result.data).reduce((acc, [key, value]) => {
      if (typeof value === "string") {
        acc[key] = sanitizeString(value);
      } else {
        acc[key] = value;
      }
      return acc;
    }, {} as any);
    
    return { success: true, data: sanitized as T };
  }
  
  return { success: false, errors: result.error };
}

