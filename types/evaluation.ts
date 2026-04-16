import { z } from "zod";

/** Strict JSON shape from the grader model (Stage 2). */
export const graderResultSchema = z.object({
  scores: z.object({
    clarity: z.number(),
    accuracy: z.number(),
    completeness: z.number(),
    usefulness: z.number(),
  }),
  overall: z.number(),
  issues: z.array(z.string()),
  should_revise: z.boolean(),
});

export type GraderResult = z.infer<typeof graderResultSchema>;

/** Strict JSON shape from the reviewer model (Stage 3). */
export const reviewerResultSchema = z.object({
  decision: z.enum(["approved", "needs_revision", "rejected"]),
  reason: z.string(),
  must_fix: z.array(z.string()),
});

export type ReviewerResult = z.infer<typeof reviewerResultSchema>;

/** Payload returned to the client from POST /api/ask. */
export type ClientEvaluationPayload = {
  grader?: GraderResult;
  reviewer?: ReviewerResult;
  /** Derived badge for UI */
  displayStatus:
    | "approved"
    | "needs_revision"
    | "rejected"
    | "pending_review"
    | "error";
  /** True when a single automatic revision was applied after grading */
  revisedOnce?: boolean;
};

export function safeParseGraderJson(raw: string): GraderResult | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const r = graderResultSchema.safeParse(parsed);
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function safeParseReviewerJson(raw: string): ReviewerResult | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const r = reviewerResultSchema.safeParse(parsed);
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}
