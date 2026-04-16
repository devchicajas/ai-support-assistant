"use client";

import type { GraderResult } from "@/types/evaluation";

export type UiMessageStatus =
  | "generating"
  | "evaluating"
  | "approved"
  | "needs_revision"
  | "rejected"
  | "pending_review"
  | "error";

export type ChatRow = {
  id: string;
  role: "user" | "assistant";
  content: string;
  uiStatus?: UiMessageStatus;
  grader?: GraderResult;
};

function badgeClass(status: UiMessageStatus | undefined) {
  switch (status) {
    case "generating":
      return "bg-warn/15 text-warn ring-1 ring-warn/25 dark:bg-warn/20 dark:text-warn";
    case "evaluating":
      return "bg-sky-tint/15 text-sky-tint ring-1 ring-sky-tint/20 dark:bg-sky-tint/20 dark:text-sky-tint";
    case "approved":
      return "bg-matcha/20 text-matcha-deep ring-1 ring-matcha/25 dark:bg-matcha/25 dark:text-matcha-glow dark:ring-matcha/30";
    case "needs_revision":
      return "bg-warn/12 text-warn ring-1 ring-warn/20 dark:bg-warn/15";
    case "rejected":
      return "bg-strawberry-soft text-strawberry-deep ring-1 ring-strawberry/30 dark:bg-strawberry/15 dark:text-strawberry dark:ring-strawberry/25";
    case "pending_review":
      return "bg-surface-badge text-ink-muted ring-1 ring-line dark:bg-surface-2 dark:text-ink-muted";
    case "error":
      return "bg-strawberry/15 text-danger ring-1 ring-strawberry/30 dark:bg-strawberry/20";
    default:
      return "bg-surface-badge text-ink-muted ring-1 ring-line";
  }
}

export function MessageList({ messages }: { messages: ChatRow[] }) {
  if (messages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 px-6 py-12 text-center dark:bg-surface-2/30">
        <p className="text-sm font-medium text-matcha-deep dark:text-matcha">Fresh matcha, clean slate</p>
        <p className="mt-2 text-sm text-ink-muted">Ask anything below—your strawberry-topped answers will show up here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {messages.map((m) => (
        <article
          key={m.id}
          className={[
            "rounded-2xl border p-4 shadow-sm transition sm:p-5",
            m.role === "user"
              ? "border-line-strong/40 bg-surface-user/90 ring-1 ring-matcha/10 dark:border-line dark:bg-surface-user/60 dark:ring-matcha/15"
              : "border-line bg-surface-bot/95 ring-1 ring-strawberry/10 dark:border-line dark:bg-surface-bot/50 dark:ring-strawberry/15",
          ].join(" ")}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {m.role === "user" ? (
                <span className="text-matcha-deep dark:text-matcha-glow">You</span>
              ) : (
                <span className="text-strawberry-deep dark:text-strawberry">Assistant</span>
              )}
            </span>
            {m.role === "assistant" && m.uiStatus ? (
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass(m.uiStatus)}`}>
                {m.uiStatus.replaceAll("_", " ")}
              </span>
            ) : null}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{m.content}</p>
          {m.role === "assistant" && m.grader ? (
            <details className="mt-3 rounded-xl border border-line bg-surface-2/60 p-3 text-xs text-ink-muted dark:bg-surface/40">
              <summary className="cursor-pointer select-none font-semibold text-matcha-deep dark:text-matcha-glow">
                Grading scores
              </summary>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Score label="Clarity" value={m.grader.scores.clarity} />
                <Score label="Accuracy" value={m.grader.scores.accuracy} />
                <Score label="Complete" value={m.grader.scores.completeness} />
                <Score label="Useful" value={m.grader.scores.usefulness} />
              </div>
              <p className="mt-2 font-medium text-ink">Overall: {m.grader.overall.toFixed(1)}</p>
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-2 py-1.5 dark:bg-surface-2/80">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">{label}</div>
      <div className="text-sm font-bold text-matcha-deep dark:text-matcha-glow">{value}</div>
    </div>
  );
}
