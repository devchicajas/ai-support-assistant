"use client";

import { useState } from "react";

export function AskBox({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (question: string) => void | Promise<void>;
}) {
  const [text, setText] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q || disabled) return;
    setText("");
    await onSubmit(q);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-line bg-surface-2/90 p-4 shadow-sm ring-1 ring-matcha/5 dark:ring-strawberry/10 sm:p-5"
    >
      <label className="text-sm font-semibold text-matcha-deep dark:text-matcha-glow" htmlFor="question">
        Your question
      </label>
      <textarea
        id="question"
        name="question"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What should we validate next in our onboarding flow?"
        className="mt-2 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 shadow-inner outline-none transition focus:border-matcha focus:ring-2 focus:ring-matcha/30 dark:bg-surface-user/40 dark:focus:border-matcha-glow dark:focus:ring-matcha-glow/25"
        disabled={disabled}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-strawberry-deep to-strawberry px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-strawberry/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
      >
        {disabled ? "Working…" : "Ask"}
      </button>
    </form>
  );
}
