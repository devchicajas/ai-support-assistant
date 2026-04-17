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
      className="rounded-3xl border border-line/80 bg-surface-2/90 p-5 shadow-[var(--shadow-elevate)] ring-1 ring-matcha/8 transition-shadow duration-300 focus-within:ring-2 focus-within:ring-matcha/25 dark:border-line/50 dark:bg-surface-2/70 dark:ring-strawberry/12 dark:focus-within:ring-matcha-glow/30 sm:p-6"
    >
      <label className="text-sm font-bold tracking-wide text-matcha-deep dark:text-matcha-glow" htmlFor="question">
        Your question
      </label>
      <textarea
        id="question"
        name="question"
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What should we validate next in our onboarding flow?"
        className="mt-2.5 w-full resize-y rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted/75 shadow-inner outline-none transition-all duration-200 focus:border-matcha focus:ring-2 focus:ring-matcha/25 dark:bg-surface-user/50 dark:placeholder:text-ink-muted/65 dark:focus:border-matcha-glow dark:focus:ring-matcha-glow/30"
        disabled={disabled}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-strawberry-deep to-strawberry px-6 py-3 text-sm font-semibold text-white shadow-[var(--shadow-elevate)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:shadow-md sm:w-auto dark:from-strawberry-deep dark:to-strawberry"
      >
        {disabled ? "Working…" : "Ask"}
      </button>
    </form>
  );
}
