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
      return "bg-warn/18 text-warn ring-1 ring-warn/30 dark:bg-warn/25 dark:text-warn dark:ring-warn/35";
    case "evaluating":
      return "bg-sky-tint/18 text-sky-tint ring-1 ring-sky-tint/25 dark:bg-sky-tint/22 dark:text-sky-tint dark:ring-sky-tint/35";
    case "approved":
      return "bg-matcha/22 text-matcha-deep ring-1 ring-matcha/30 dark:bg-matcha/28 dark:text-matcha-glow dark:ring-matcha/40";
    case "needs_revision":
      return "bg-warn/15 text-warn ring-1 ring-warn/25 dark:bg-warn/22 dark:text-warn";
    case "rejected":
      return "bg-strawberry-soft text-strawberry-deep ring-1 ring-strawberry/35 dark:bg-strawberry/22 dark:text-strawberry-deep dark:ring-strawberry/40";
    case "pending_review":
      return "bg-surface-badge text-ink ring-1 ring-line/80 dark:bg-surface-badge dark:text-ink dark:ring-line/60";
    case "error":
      return "bg-strawberry/18 text-danger ring-1 ring-strawberry/35 dark:bg-strawberry/25 dark:text-danger";
    default:
      return "bg-surface-badge text-ink-muted ring-1 ring-line dark:bg-surface-2 dark:text-ink-muted";
  }
}

export function MessageList({ messages }: { messages: ChatRow[] }) {
  if (messages.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-dashed border-line-strong/50 bg-surface-2/70 px-6 py-14 text-center shadow-inner dark:border-line/50 dark:bg-surface-2/40">
        <div
          className="pointer-events-none absolute inset-x-1/4 top-0 h-24 bg-gradient-to-b from-matcha/10 to-transparent dark:from-matcha/15"
          aria-hidden
        />
        <p className="relative text-base font-semibold text-matcha-deep dark:text-matcha-glow">Fresh matcha, clean slate</p>
        <p className="relative mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-muted">
          Ask anything below—answers land here with grading badges when ready.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {messages.map((m) => (
        <article
          key={m.id}
          className={[
            "group rounded-3xl border p-5 shadow-[var(--shadow-elevate)] transition-all duration-300 ease-out sm:p-6",
            "hover:-translate-y-0.5 hover:shadow-lg dark:hover:shadow-xl",
            m.role === "user"
              ? "border-line-strong/50 bg-surface-user/95 ring-1 ring-matcha/12 dark:border-line dark:bg-surface-user/85 dark:ring-matcha/20"
              : "border-line/90 bg-surface-bot/95 ring-1 ring-strawberry/12 dark:border-line dark:bg-surface-bot/70 dark:ring-strawberry/18",
          ].join(" ")}
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-line/40 pb-2 dark:border-line/30">
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-ink-muted">
              {m.role === "user" ? (
                <span className="text-matcha-deep dark:text-matcha-glow">You</span>
              ) : (
                <span className="text-strawberry-deep dark:text-strawberry">Assistant</span>
              )}
            </span>
            {m.role === "assistant" && m.uiStatus ? (
              <span className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize tracking-wide ${badgeClass(m.uiStatus)}`}>
                {m.uiStatus.replaceAll("_", " ")}
              </span>
            ) : null}
          </div>
          <p className="whitespace-pre-wrap text-[15px] leading-[1.7] text-ink">{m.content}</p>
          {m.role === "assistant" && m.grader ? (
            <details className="mt-4 rounded-2xl border border-line/80 bg-surface-2/70 p-4 text-sm text-ink-muted shadow-inner open:ring-1 open:ring-matcha/15 dark:border-line/50 dark:bg-surface/50 dark:open:ring-matcha/20">
              <summary className="cursor-pointer select-none text-[13px] font-semibold text-matcha-deep transition-colors hover:text-matcha dark:text-matcha-glow dark:hover:text-matcha">
                Grading scores
              </summary>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <Score label="Clarity" value={m.grader.scores.clarity} />
                <Score label="Accuracy" value={m.grader.scores.accuracy} />
                <Score label="Complete" value={m.grader.scores.completeness} />
                <Score label="Useful" value={m.grader.scores.usefulness} />
              </div>
              <p className="mt-3 text-[13px] font-semibold text-ink">Overall: {m.grader.overall.toFixed(1)}</p>
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line/70 bg-surface px-2.5 py-2 shadow-sm dark:border-line/50 dark:bg-surface-2/90">
      <div className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">{label}</div>
      <div className="mt-0.5 text-base font-bold text-matcha-deep dark:text-matcha-glow">{value}</div>
    </div>
  );
}
