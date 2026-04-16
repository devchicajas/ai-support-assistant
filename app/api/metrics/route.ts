import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const agg = await prisma.evaluation.aggregate({
    _avg: { overallScore: true },
    _count: { _all: true },
  });

  return NextResponse.json({
    averageOverallScore: agg._avg.overallScore ?? null,
    evaluationCount: agg._count._all,
  });
}
