import { MessageRole, MessageStage, MessageStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkAskRateLimit, getClientKeyFromRequest } from "@/lib/rateLimit";
import { runPipeline } from "@/lib/pipeline";

export const runtime = "nodejs";

const askSchema = z.object({
  question: z.string().min(1, "question is required").max(8000, "question is too long"),
  conversationId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = askSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const clientKey = getClientKeyFromRequest(request);
  const limited = checkAskRateLimit(clientKey);
  if (!limited.ok) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message: "Too many requests. Please wait before asking again.",
        retryAfter: limited.retryAfterSec,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }

  const { question, conversationId } = parsed.data;
  let activeConversationId: string | null = null;

  try {
    let conversation =
      conversationId != null
        ? await prisma.conversation.findUnique({ where: { id: conversationId } })
        : null;

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          title: question.slice(0, 120),
        },
      });
    }
    activeConversationId = conversation.id;

    if (!conversation.title) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { title: question.slice(0, 120) },
      });
    }

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: MessageRole.USER,
        content: question,
        stage: MessageStage.QUESTION,
        status: MessageStatus.APPROVED,
      },
    });

    const pipelineResult = await runPipeline({
      conversationId: conversation.id,
      question,
    });

    return NextResponse.json({
      answer: pipelineResult.answerText,
      status: pipelineResult.uiStatus,
      evaluation: pipelineResult.evaluation,
      conversationId: conversation.id,
    });
  } catch (error) {
    console.error("[api/ask] unexpected error", error);
    return NextResponse.json(
      {
        answer: "",
        status: "error",
        evaluation: null,
        conversationId: activeConversationId ?? conversationId ?? null,
      },
      { status: 200 },
    );
  }
}
