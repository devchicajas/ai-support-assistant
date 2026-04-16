import { MessageRole, MessageStage, MessageStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getEvaluator } from "@/lib/evaluator";
import { chatCompletion, parseModelList } from "@/lib/openrouter";
import { prompts } from "@/lib/prompts";
import { trace } from "@/lib/telemetry";
import type { ClientEvaluationPayload } from "@/types/evaluation";

/**
 * End-to-end assistant pipeline:
 * 1) Answer model produces a draft assistant message (DRAFT / PENDING).
 * 2) Evaluator abstraction runs grader + reviewer (or falls back to pending_review).
 * 3) If revision is warranted and the answer is not rejected, run exactly ONE revision pass.
 * 4) Persist Evaluation on the draft message (audit trail); final text may live on a child FINAL row.
 *
 * Post-revision: we do not re-run the reviewer (max one revision by design); the revised answer is auto-approved.
 */

function defaultAnswerModels(): string[] {
  return parseModelList(process.env.OPENROUTER_ANSWER_MODELS, ["openai/gpt-4o-mini"]);
}

function defaultRevisionModels(): string[] {
  const explicit = parseModelList(process.env.OPENROUTER_REVISION_MODELS, []);
  return explicit.length > 0 ? explicit : defaultAnswerModels();
}

function buildClientEvaluation(params: {
  grader?: ClientEvaluationPayload["grader"];
  reviewer?: ClientEvaluationPayload["reviewer"];
  revisedOnce?: boolean;
  pending: boolean;
  rejected: boolean;
}): ClientEvaluationPayload {
  if (params.pending) {
    return {
      displayStatus: "pending_review",
      grader: params.grader,
      reviewer: params.reviewer,
      revisedOnce: params.revisedOnce,
    };
  }
  if (params.rejected) {
    return {
      displayStatus: "rejected",
      grader: params.grader,
      reviewer: params.reviewer,
      revisedOnce: params.revisedOnce,
    };
  }
  if (params.revisedOnce) {
    return {
      displayStatus: "approved",
      grader: params.grader,
      reviewer: params.reviewer,
      revisedOnce: true,
    };
  }
  const d = params.reviewer?.decision;
  if (d === "needs_revision") {
    return {
      displayStatus: "needs_revision",
      grader: params.grader,
      reviewer: params.reviewer,
    };
  }
  if (d === "approved") {
    return {
      displayStatus: "approved",
      grader: params.grader,
      reviewer: params.reviewer,
    };
  }
  return {
    displayStatus: "pending_review",
    grader: params.grader,
    reviewer: params.reviewer,
  };
}

export async function runPipeline(input: {
  conversationId: string;
  question: string;
}): Promise<{
  answerText: string;
  uiStatus: ClientEvaluationPayload["displayStatus"] | "error";
  evaluation: ClientEvaluationPayload | null;
}> {
  const answerModels = defaultAnswerModels();
  const revisionModels = defaultRevisionModels();
  const evaluator = getEvaluator();

  const answerRes = await trace("pipeline.answer", () =>
    chatCompletion({
      messages: [
        { role: "system", content: prompts.answerSystem },
        { role: "user", content: prompts.answerUser(input.question) },
      ],
      models: answerModels,
      temperature: 0.5,
    }),
  );

  if (!answerRes.ok) {
    const fallback = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        role: MessageRole.ASSISTANT,
        content:
          "We could not generate an answer right now (model provider error). Please try again in a moment.",
        stage: MessageStage.DRAFT,
        status: MessageStatus.PENDING_REVIEW,
        model: null,
      },
    });

    await prisma.conversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: new Date() },
    });

    return {
      answerText: fallback.content,
      uiStatus: "pending_review",
      evaluation: {
        displayStatus: "pending_review",
        grader: undefined,
        reviewer: undefined,
        revisedOnce: false,
      },
    };
  }

  const draft = await prisma.message.create({
    data: {
      conversationId: input.conversationId,
      role: MessageRole.ASSISTANT,
      content: answerRes.content.trim(),
      stage: MessageStage.DRAFT,
      status: MessageStatus.PENDING,
      model: answerRes.model,
    },
  });

  const evalResult = await trace("pipeline.evaluate", () =>
    evaluator.evaluate(input.question, draft.content),
  );

  const graderJson = (evalResult.grader ?? null) as unknown as Prisma.InputJsonValue;
  const reviewerJson = (evalResult.reviewer ?? null) as unknown as Prisma.InputJsonValue;

  await prisma.evaluation.create({
    data: {
      messageId: draft.id,
      graderJson,
      reviewerJson,
      overallScore: evalResult.grader?.overall ?? null,
    },
  });

  if (evalResult.decision === "pending_review") {
    await prisma.message.update({
      where: { id: draft.id },
      data: { status: MessageStatus.PENDING_REVIEW },
    });
    await prisma.conversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: new Date() },
    });

    return {
      answerText: draft.content,
      uiStatus: "pending_review",
      evaluation: buildClientEvaluation({
        grader: evalResult.grader,
        reviewer: evalResult.reviewer,
        revisedOnce: false,
        pending: true,
        rejected: false,
      }),
    };
  }

  const rejected = evalResult.reviewer?.decision === "rejected";
  const needsRevision =
    !rejected &&
    (Boolean(evalResult.grader?.should_revise) || evalResult.reviewer?.decision === "needs_revision");

  if (rejected) {
    await prisma.message.update({
      where: { id: draft.id },
      data: { status: MessageStatus.REJECTED },
    });
    await prisma.conversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: new Date() },
    });

    return {
      answerText: draft.content,
      uiStatus: "rejected",
      evaluation: buildClientEvaluation({
        grader: evalResult.grader,
        reviewer: evalResult.reviewer,
        revisedOnce: false,
        pending: false,
        rejected: true,
      }),
    };
  }

  if (needsRevision) {
    const rev = await trace("pipeline.revision", () =>
      chatCompletion({
        messages: [
          { role: "system", content: prompts.revisionSystem },
          {
            role: "user",
            content: prompts.revisionUser({
              question: input.question,
              draft: draft.content,
              issues: evalResult.grader?.issues ?? [],
              mustFix: evalResult.reviewer?.must_fix ?? [],
              reviewerReason: evalResult.reviewer?.reason ?? "",
            }),
          },
        ],
        models: revisionModels,
        temperature: 0.4,
      }),
    );

    if (!rev.ok) {
      // Revision failed — keep draft, mark for manual review rather than crashing.
      await prisma.message.update({
        where: { id: draft.id },
        data: { status: MessageStatus.PENDING_REVIEW },
      });
      await prisma.conversation.update({
        where: { id: input.conversationId },
        data: { updatedAt: new Date() },
      });

      return {
        answerText: draft.content,
        uiStatus: "pending_review",
        evaluation: buildClientEvaluation({
          grader: evalResult.grader,
          reviewer: evalResult.reviewer,
          revisedOnce: false,
          pending: true,
          rejected: false,
        }),
      };
    }

    await prisma.message.update({
      where: { id: draft.id },
      data: { status: MessageStatus.NEEDS_REVISION },
    });

    const finalMsg = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        role: MessageRole.ASSISTANT,
        content: rev.content.trim(),
        stage: MessageStage.FINAL,
        status: MessageStatus.APPROVED,
        model: rev.model,
        parentMessageId: draft.id,
      },
    });

    await prisma.conversation.update({
      where: { id: input.conversationId },
      data: { updatedAt: new Date() },
    });

    return {
      answerText: finalMsg.content,
      uiStatus: "approved",
      evaluation: buildClientEvaluation({
        grader: evalResult.grader,
        reviewer: evalResult.reviewer,
        revisedOnce: true,
        pending: false,
        rejected: false,
      }),
    };
  }

  // No revision: promote draft in-place to FINAL + APPROVED (reviewer approved and grader did not force revision).
  await prisma.message.update({
    where: { id: draft.id },
    data: {
      stage: MessageStage.FINAL,
      status: MessageStatus.APPROVED,
    },
  });

  await prisma.conversation.update({
    where: { id: input.conversationId },
    data: { updatedAt: new Date() },
  });

  return {
    answerText: draft.content,
    uiStatus: "approved",
    evaluation: buildClientEvaluation({
      grader: evalResult.grader,
      reviewer: evalResult.reviewer,
      revisedOnce: false,
      pending: false,
      rejected: false,
    }),
  };
}
