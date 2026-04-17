"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "product_ai_theme";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setDark(document.documentElement.classList.contains("dark"));
      setReady(true);
    });
  }, []);

  const toggle = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      /* ignore */
    }
    setDark(next);
  }, []);

  if (!ready) {
    return (
      <span
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 shadow-sm"
        aria-hidden
      />
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-ink shadow-[var(--shadow-elevate)] transition-all duration-200 hover:scale-105 hover:border-matcha/40 hover:bg-surface-user active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matcha dark:hover:border-matcha-glow/50"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span
        className={`select-none text-lg leading-none transition-transform duration-200 ${dark ? "text-warn" : "text-matcha-deep dark:text-matcha-glow"}`}
        aria-hidden
      >
        {dark ? "☀" : "☾"}
      </span>
    </button>
  );
}
