"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { AskBox } from "@/components/AskBox";
import { MessageList, type ChatRow, type UiMessageStatus } from "@/components/MessageList";
import type { ClientEvaluationPayload, GraderResult } from "@/types/evaluation";

const SESSION_CONVERSATION_KEY = "product_ai_assistant_conversation_id";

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

export function ChatWindow() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshHistory = useCallback(async (conversationIdToLoad: string | null) => {
    setLoadError(null);
    if (!conversationIdToLoad) {
      setRows([]);
      setConversationId(null);
      return;
    }
    try {
      const res = await fetch(
        `/api/history?conversationId=${encodeURIComponent(conversationIdToLoad)}`,
      );
      if (!res.ok) throw new Error("Failed to load history");
      const data = (await res.json()) as { conversations: HistoryConversation[] };
      const conv = data.conversations[0];
      if (!conv) {
        sessionStorage.removeItem(SESSION_CONVERSATION_KEY);
        setRows([]);
        setConversationId(null);
        return;
      }
      setConversationId(conv.id);
      sessionStorage.setItem(SESSION_CONVERSATION_KEY, conv.id);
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
    const raw = sessionStorage.getItem(SESSION_CONVERSATION_KEY);
    const parsed = raw ? z.string().uuid().safeParse(raw) : null;
    const id = parsed?.success ? parsed.data : null;
    void refreshHistory(id);
  }, [refreshHistory]);

  const startNewChat = useCallback(() => {
    sessionStorage.removeItem(SESSION_CONVERSATION_KEY);
    setConversationId(null);
    setRows([]);
    setLoadError(null);
  }, []);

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

        const nextId = payload.conversationId ?? conversationId;
        if (nextId) {
          sessionStorage.setItem(SESSION_CONVERSATION_KEY, nextId);
        }
        setConversationId(nextId);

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

        await refreshHistory(nextId ?? null);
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
      "Each browser session has its own chat. The assistant answers from the same instructions each time (no memory of other sessions).",
    [],
  );

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-4 rounded-2xl border border-line/60 bg-surface-2/60 p-4 shadow-inner dark:border-line/40 dark:bg-surface-2/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
        <p className="max-w-xl text-[15px] leading-relaxed text-ink-muted">{subtitle}</p>
        <button
          type="button"
          onClick={startNewChat}
          disabled={loading}
          className="shrink-0 rounded-full border border-line-strong bg-surface-2 px-5 py-2.5 text-sm font-semibold text-matcha-deep shadow-sm transition-all duration-200 hover:border-matcha hover:bg-surface-user hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 dark:text-matcha-glow dark:hover:bg-surface-user/60"
        >
          New chat
        </button>
      </div>
      {loadError ? (
        <p
          className="rounded-2xl border border-strawberry/45 bg-strawberry-soft px-5 py-4 text-[15px] font-medium leading-relaxed text-strawberry-deep shadow-sm dark:border-strawberry/35 dark:bg-strawberry/15 dark:text-danger"
          role="alert"
        >
          {loadError}
        </p>
      ) : null}
      <MessageList messages={rows} />
      <AskBox disabled={loading} onSubmit={handleAsk} />
    </div>
  );
}
