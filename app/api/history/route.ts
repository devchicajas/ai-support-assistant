import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("conversationId");
  if (raw == null || raw === "") {
    return NextResponse.json({ conversations: [] });
  }

  const parsed = z.string().uuid().safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ conversations: [] });
  }

  const conversations = await prisma.conversation.findMany({
    where: { id: parsed.data },
    orderBy: { updatedAt: "desc" },
    take: 1,
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { evaluation: true },
      },
    },
  });

  return NextResponse.json({ conversations });
}
