import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");
  const parsedId = conversationId ? z.string().uuid().safeParse(conversationId) : null;
  const idOk = parsedId?.success ? parsedId.data : undefined;

  const conversations = await prisma.conversation.findMany({
    where: idOk ? { id: idOk } : undefined,
    orderBy: { updatedAt: "desc" },
    take: idOk ? 1 : 50,
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { evaluation: true },
      },
    },
  });

  return NextResponse.json({ conversations });
}
