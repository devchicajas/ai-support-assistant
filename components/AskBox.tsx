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
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300" htmlFor="question">
        Your question
      </label>
      <textarea
        id="question"
        name="question"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What should we validate next in our onboarding flow?"
        className="w-full resize-y rounded-md border border-zinc-300 bg-white p-2 text-sm text-zinc-900 shadow-sm outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        disabled={disabled}
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {disabled ? "Working…" : "Ask"}
      </button>
    </form>
  );
}
