"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AskBox } from "@/components/AskBox";
import { MessageList, type ChatRow, type UiMessageStatus } from "@/components/MessageList";
import type { ClientEvaluationPayload, GraderResult } from "@/types/evaluation";

type HistoryConversation = {
  id: string;
  title: string | null;
  messages: {
    id: string;
    role: "USER" | "ASSISTANT";
    content: string;
    status: string;
    stage: string;
    evaluation?: {
      graderJson: unknown;
    } | null;
  }[];
};

function parseGrader(json: unknown): GraderResult | undefined {
  if (!json || typeof json !== "object") return undefined;
  const o = json as GraderResult;
  if (!o.scores || typeof o.overall !== "number") return undefined;
  return o;
}

function mapDbStatusToUi(status: string, role: "USER" | "ASSISTANT"): UiMessageStatus | undefined {
  if (role === "USER") return undefined;
  switch (status) {
    case "APPROVED":
      return "approved";
    case "REJECTED":
      return "rejected";
    case "PENDING_REVIEW":
      return "pending_review";
    case "NEEDS_REVISION":
      return "needs_revision";
    case "PENDING":
      return "evaluating";
    default:
      return "pending_review";
  }
}

function latestConversation(history: HistoryConversation[]): HistoryConversation | null {
  if (!history.length) return null;
  return history[0] ?? null;
}

export function ChatWindow() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshHistory = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/history");
      if (!res.ok) throw new Error("Failed to load history");
      const data = (await res.json()) as { conversations: HistoryConversation[] };
      const conv = latestConversation(data.conversations);
      if (!conv) {
        setRows([]);
        setConversationId(null);
        return;
      }
      setConversationId(conv.id);
      const mapped: ChatRow[] = conv.messages.map((m) => ({
        id: m.id,
        role: m.role === "USER" ? "user" : "assistant",
        content: m.content,
        uiStatus: mapDbStatusToUi(m.status, m.role),
        grader: m.evaluation?.graderJson ? parseGrader(m.evaluation.graderJson) : undefined,
      }));
      setRows(mapped);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Unknown error");
    }
  }, []);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const handleAsk = useCallback(
    async (question: string) => {
      setLoading(true);
      const userRow: ChatRow = {
        id: `temp-user-${Date.now()}`,
        role: "user",
        content: question,
      };
      const assistantPlaceholder: ChatRow = {
        id: `temp-assistant-${Date.now()}`,
        role: "assistant",
        content: "…",
        uiStatus: "generating",
      };
      setRows((prev) => [...prev, userRow, assistantPlaceholder]);

      const genTimer = window.setTimeout(() => {
        setRows((prev) =>
          prev.map((r) =>
            r.id === assistantPlaceholder.id ? { ...r, uiStatus: "evaluating" as const } : r,
          ),
        );
      }, 1200);

      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, conversationId: conversationId ?? undefined }),
        });
        const payload = (await res.json()) as {
          answer?: string;
          status?: string;
          evaluation?: ClientEvaluationPayload | null;
          conversationId?: string;
          error?: unknown;
        };

        window.clearTimeout(genTimer);

        if (!res.ok) {
          const msg =
            res.status === 429
              ? ((payload as { message?: string }).message ??
                `Too many requests. Try again in ${(payload as { retryAfter?: number }).retryAfter ?? "?"}s.`)
              : "Request failed. Please try again.";
          setRows((prev) =>
            prev.map((r) =>
              r.id === assistantPlaceholder.id
                ? {
                    ...r,
                    content: msg,
                    uiStatus: "error" as const,
                  }
                : r,
            ),
          );
          return;
        }

        setConversationId(payload.conversationId ?? conversationId);

        const ui = (payload.status ?? "error") as UiMessageStatus;
        const grader = payload.evaluation?.grader;

        setRows((prev) =>
          prev.map((r) =>
            r.id === assistantPlaceholder.id
              ? {
                  ...r,
                  id: `assistant-${Date.now()}`,
                  content: payload.answer ?? "",
                  uiStatus: ui,
                  grader,
                }
              : r,
          ),
        );

        await refreshHistory();
      } catch {
        window.clearTimeout(genTimer);
        setRows((prev) =>
          prev.map((r) =>
            r.id === assistantPlaceholder.id
              ? {
                  ...r,
                  content: "Network error. Please try again.",
                  uiStatus: "error" as const,
                }
              : r,
          ),
        );
      } finally {
        setLoading(false);
      }
    },
    [conversationId, refreshHistory],
  );

  const subtitle = useMemo(
    () =>
      conversationId
        ? `Conversation ${conversationId.slice(0, 8)}… — history is stored in Postgres.`
        : "Ask product questions. Answers are generated, graded, reviewed, and optionally revised once.",
    [conversationId],
  );

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
      {loadError ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {loadError}
        </p>
      ) : null}
      <MessageList messages={rows} />
      <AskBox disabled={loading} onSubmit={handleAsk} />
    </div>
  );
}
