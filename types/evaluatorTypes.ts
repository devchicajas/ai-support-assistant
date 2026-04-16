import type { GraderResult, ReviewerResult } from "@/types/evaluation";

export type EvalDecision = "approved" | "needs_revision" | "rejected" | "pending_review";

export interface EvaluateResult {
  decision: EvalDecision;
  /** Combined text used for the single revision pass */
  feedback: string;
  grader?: GraderResult;
  reviewer?: ReviewerResult;
  /** Internal diagnostic; API should not leak raw errors to clients verbatim */
  error?: string;
}

export interface Evaluator {
  evaluate(question: string, answer: string): Promise<EvaluateResult>;
}
