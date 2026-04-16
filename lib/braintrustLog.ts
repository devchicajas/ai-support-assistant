import type { EvaluateResult } from "@/types/evaluatorTypes";

/**
 * Sends one evaluation record to Braintrust (project logs).
 * Never throws — failures are logged to stderr so the ask pipeline keeps working.
 */
export async function logEvaluationToBraintrust(params: {
  question: string;
  answer: string;
  result: EvaluateResult;
}): Promise<void> {
  const apiKey = process.env.BRAINTRUST_API_KEY?.trim();
  if (!apiKey) {
    return;
  }

  try {
    const { initLogger } = await import("braintrust");
    const projectName = process.env.BRAINTRUST_PROJECT_NAME?.trim() || "Product AI Assistant";

    const logger = initLogger({
      projectName,
      apiKey,
      asyncFlush: false,
    });

    const { result, question, answer } = params;
    const scores: Record<string, number> = {};

    if (result.grader) {
      const clamp = (n: number) => Math.min(1, Math.max(0, n));
      scores.overall = clamp(result.grader.overall / 10);
      scores.clarity = clamp(result.grader.scores.clarity / 10);
      scores.accuracy = clamp(result.grader.scores.accuracy / 10);
      scores.completeness = clamp(result.grader.scores.completeness / 10);
      scores.usefulness = clamp(result.grader.scores.usefulness / 10);
    }

    /*
     * Use `traced` so this shows up like Braintrust’s “Start tracing” docs (named span under the project),
     * not only as a flat root log.
     */
    await logger.traced(
      async (span) => {
        span.log({
          input: { question },
          output: { answer },
          scores: Object.keys(scores).length ? scores : undefined,
          metadata: {
            app: "product-ai-assistant",
            eval_decision: result.decision,
            reviewer_decision: result.reviewer?.decision,
            should_revise: result.grader?.should_revise,
            issues: result.grader?.issues,
            must_fix: result.reviewer?.must_fix,
            reviewer_reason: result.reviewer?.reason,
            error: result.error,
          },
        });
      },
      { name: "ProductAssistant_pipeline_eval", type: "eval" },
    );

    await logger.flush();
  } catch (error) {
    console.error("[braintrustLog] failed to log evaluation", error);
  }
}
