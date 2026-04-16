/**
 * Evaluator backends (see `getEvaluator()`):
 *
 * - `EVALUATOR_PROVIDER=multi` (default): **OpenRouter** only — grader + reviewer LLM calls, no Braintrust logging.
 * - `EVALUATOR_PROVIDER=braintrust`: same **OpenRouter** grader/reviewer for decisions, plus **Braintrust** `initLogger`
 *   logs (input / output / scores / metadata) to your Braintrust project.
 * - `langsmith`: **placeholder** — returns `pending_review` until someone wires the LangSmith SDK (useful for forks).
 * - `single`: **placeholder** — future single-model external evaluator hook.
 *
 * **Switching back** to OpenRouter-only with no Braintrust logging: set `EVALUATOR_PROVIDER=multi`.
 *
 * Env for Braintrust mode:
 * - `BRAINTRUST_API_KEY` (required for logging; if missing, eval still runs but nothing is sent to Braintrust)
 * - `BRAINTRUST_PROJECT_NAME` (optional, default `Product AI Assistant`)
 *
 * See also: https://www.braintrust.dev/docs
 */

import { logEvaluationToBraintrust } from "@/lib/braintrustLog";
import { chatCompletion, parseModelList, type OpenRouterMessage } from "@/lib/openrouter";
import { prompts } from "@/lib/prompts";
import type { EvalDecision, EvaluateResult, Evaluator } from "@/types/evaluatorTypes";
import type { GraderResult, ReviewerResult } from "@/types/evaluation";
import { safeParseGraderJson, safeParseReviewerJson } from "@/types/evaluation";

export type { EvalDecision, EvaluateResult, Evaluator } from "@/types/evaluatorTypes";

function buildFeedback(grader?: GraderResult, reviewer?: ReviewerResult): string {
  const parts: string[] = [];
  if (grader?.issues?.length) {
    parts.push(`Issues:\n${grader.issues.map((i) => `- ${i}`).join("\n")}`);
  }
  if (reviewer?.must_fix?.length) {
    parts.push(`Must fix:\n${reviewer.must_fix.map((i) => `- ${i}`).join("\n")}`);
  }
  if (reviewer?.reason) {
    parts.push(`Reviewer: ${reviewer.reason}`);
  }
  return parts.join("\n\n") || "Improve clarity, accuracy, completeness, and usefulness.";
}

/** Stage 2 + 3 using OpenRouter; never throws — falls back to pending_review on failures. */
export class MultiModelEvaluator implements Evaluator {
  constructor(
    private readonly graderModels: string[],
    private readonly reviewerModels: string[],
  ) {}

  async evaluate(question: string, answer: string): Promise<EvaluateResult> {
    const graderMessages: OpenRouterMessage[] = [
      { role: "system", content: prompts.graderSystem },
      { role: "user", content: prompts.graderUser(question, answer) },
    ];

    const graderRes = await chatCompletion({
      messages: graderMessages,
      models: this.graderModels,
      responseFormat: "json",
      temperature: 0.1,
    });

    if (!graderRes.ok) {
      return {
        decision: "pending_review",
        feedback: "Automatic grading failed; answer is queued for manual review.",
        error: graderRes.error,
      };
    }

    const grader = safeParseGraderJson(graderRes.content);
    if (!grader) {
      return {
        decision: "pending_review",
        feedback: "Grader returned invalid JSON; answer is queued for manual review.",
        error: "invalid_grader_json",
      };
    }

    const gradeJson = JSON.stringify({
      scores: grader.scores,
      overall: grader.overall,
      issues: grader.issues,
      should_revise: grader.should_revise,
    });

    const reviewerMessages: OpenRouterMessage[] = [
      { role: "system", content: prompts.reviewerSystem },
      { role: "user", content: prompts.reviewerUser(question, answer, gradeJson) },
    ];

    const reviewerRes = await chatCompletion({
      messages: reviewerMessages,
      models: this.reviewerModels,
      responseFormat: "json",
      temperature: 0.1,
    });

    if (!reviewerRes.ok) {
      return {
        decision: "pending_review",
        feedback: "Automatic review failed; answer is queued for manual review.",
        grader,
        error: reviewerRes.error,
      };
    }

    const reviewer = safeParseReviewerJson(reviewerRes.content);
    if (!reviewer) {
      return {
        decision: "pending_review",
        feedback: "Reviewer returned invalid JSON; answer is queued for manual review.",
        grader,
        error: "invalid_reviewer_json",
      };
    }

    const decision: EvalDecision = reviewer.decision;
    return {
      decision,
      feedback: buildFeedback(grader, reviewer),
      grader,
      reviewer,
    };
  }
}

/**
 * Runs the same OpenRouter grader/reviewer as {@link MultiModelEvaluator}, then logs the outcome to Braintrust.
 */
export class BraintrustEvaluator implements Evaluator {
  constructor(private readonly inner: MultiModelEvaluator) {}

  async evaluate(question: string, answer: string): Promise<EvaluateResult> {
    const result = await this.inner.evaluate(question, answer);

    if (!process.env.BRAINTRUST_API_KEY?.trim()) {
      console.warn(
        "[BraintrustEvaluator] BRAINTRUST_API_KEY is not set; evaluation ran but nothing was logged to Braintrust.",
      );
      return result;
    }

    await logEvaluationToBraintrust({ question, answer, result });
    return result;
  }
}

/** LangSmith path is not implemented here; stub kept so `EVALUATOR_PROVIDER=langsmith` is discoverable for contributors. */
export class LangSmithEvaluator implements Evaluator {
  async evaluate(): Promise<EvaluateResult> {
    return {
      decision: "pending_review",
      feedback: "LangSmith evaluator is a placeholder in this repo — wire the SDK in LangSmithEvaluator to enable.",
      error: "not_implemented",
    };
  }
}

/** Placeholder single-model external evaluator hook. */
export class SingleModelEvaluator implements Evaluator {
  async evaluate(): Promise<EvaluateResult> {
    return {
      decision: "pending_review",
      feedback: "Single-model external evaluator is not wired yet (placeholder).",
      error: "not_implemented",
    };
  }
}

function createOpenRouterPair(): MultiModelEvaluator {
  const graderModels = parseModelList(process.env.OPENROUTER_GRADER_MODELS, ["openai/gpt-4o-mini"]);
  const reviewerModels = parseModelList(process.env.OPENROUTER_REVIEWER_MODELS, ["openai/gpt-4o-mini"]);
  return new MultiModelEvaluator(graderModels, reviewerModels);
}

export function getEvaluator(): Evaluator {
  const raw = (process.env.EVALUATOR_PROVIDER ?? "multi").toLowerCase();
  switch (raw) {
    case "braintrust":
      return new BraintrustEvaluator(createOpenRouterPair());
    case "langsmith":
      return new LangSmithEvaluator();
    case "single":
      return new SingleModelEvaluator();
    case "multi":
    default: {
      /*
       * OpenRouter-only eval (no Braintrust logging). Equivalent factory:
       *   return createOpenRouterPair();
       */
      return createOpenRouterPair();
    }
  }
}
