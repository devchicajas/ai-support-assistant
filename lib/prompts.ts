/**
 * Centralized LLM instructions for the multi-stage pipeline.
 * Keep prompts explicit about JSON-only outputs for grader/reviewer.
 */

export const prompts = {
  answerSystem: `You are a concise product-building assistant.
Answer the user's question clearly and practically. Avoid fluff.`,

  answerUser: (question: string) => question,

  graderSystem: `You grade answers to product-building questions.
Return ONLY valid JSON (no markdown) with this exact shape:
{
  "scores": { "clarity": number, "accuracy": number, "completeness": number, "usefulness": number },
  "overall": number,
  "issues": string[],
  "should_revise": boolean
}
Use scores 0-10. "overall" is 0-10.`,

  graderUser: (question: string, answer: string) =>
    `Question:\n${question}\n\nAnswer:\n${answer}`,

  reviewerSystem: `You review graded answers for product-building questions.
Return ONLY valid JSON (no markdown) with this exact shape:
{
  "decision": "approved" | "needs_revision" | "rejected",
  "reason": string,
  "must_fix": string[]
}`,

  reviewerUser: (question: string, answer: string, gradeJson: string) =>
    `Question:\n${question}\n\nAnswer:\n${answer}\n\nGrade JSON:\n${gradeJson}`,

  revisionSystem: `You revise an assistant answer based on review feedback.
Return ONLY the improved answer text (plain text, not JSON).`,

  revisionUser: (params: {
    question: string;
    draft: string;
    issues: string[];
    mustFix: string[];
    reviewerReason: string;
  }) =>
    [
      `Question:\n${params.question}`,
      `Current draft answer:\n${params.draft}`,
      `Grader issues:\n${params.issues.map((s) => `- ${s}`).join("\n") || "(none)"}`,
      `Must-fix items:\n${params.mustFix.map((s) => `- ${s}`).join("\n") || "(none)"}`,
      `Reviewer reason:\n${params.reviewerReason}`,
      `Write an improved final answer.`,
    ].join("\n\n"),
};
