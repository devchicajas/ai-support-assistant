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
      return "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100";
    case "evaluating":
      return "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100";
    case "approved":
      return "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100";
    case "needs_revision":
      return "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-100";
    case "rejected":
      return "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-100";
    case "pending_review":
      return "bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100";
    case "error":
      return "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100";
    default:
      return "bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-100";
  }
}

export function MessageList({ messages }: { messages: ChatRow[] }) {
  return (
    <div className="flex flex-col gap-4">
      {messages.map((m) => (
        <article
          key={m.id}
          className={`rounded-lg border border-zinc-200 p-3 dark:border-zinc-800 ${
            m.role === "user" ? "bg-zinc-50 dark:bg-zinc-900/40" : "bg-white dark:bg-zinc-950"
          }`}
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {m.role === "user" ? "You" : "Assistant"}
            </span>
            {m.role === "assistant" && m.uiStatus ? (
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeClass(m.uiStatus)}`}>
                {m.uiStatus.replaceAll("_", " ")}
              </span>
            ) : null}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">
            {m.content}
          </p>
          {m.role === "assistant" && m.grader ? (
            <details className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
              <summary className="cursor-pointer select-none font-medium text-zinc-700 dark:text-zinc-300">
                Grading scores
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Score label="Clarity" value={m.grader.scores.clarity} />
                <Score label="Accuracy" value={m.grader.scores.accuracy} />
                <Score label="Complete" value={m.grader.scores.completeness} />
                <Score label="Useful" value={m.grader.scores.usefulness} />
              </div>
              <p className="mt-2">Overall: {m.grader.overall.toFixed(1)}</p>
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-zinc-200 p-2 dark:border-zinc-800">
      <div className="text-[10px] uppercase text-zinc-500">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}
