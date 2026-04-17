"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AppHeader() {
  const pathname = usePathname();

  const linkClass = (active: boolean) =>
    [
      "rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200",
      active
        ? "bg-matcha/18 text-matcha-deep shadow-sm ring-1 ring-matcha/25 dark:bg-matcha/22 dark:text-matcha-glow dark:ring-matcha/35"
        : "text-ink-muted hover:bg-surface-badge hover:text-ink dark:hover:bg-surface-badge/80",
    ].join(" ");

  return (
    <header className="sticky top-0 z-20 border-b border-line/60 bg-surface-2/90 shadow-[var(--shadow-elevate)] backdrop-blur-lg dark:border-line/40 dark:bg-surface-2/80">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2.5 font-semibold tracking-tight text-ink no-underline transition-opacity hover:opacity-90"
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-matcha/35 via-surface-2 to-strawberry/30 text-lg shadow-[var(--shadow-elevate)] ring-1 ring-line/80 transition-transform duration-300 group-hover:scale-[1.03] dark:from-matcha/25 dark:via-surface-2 dark:to-strawberry/20 dark:ring-line/50"
            aria-hidden
          >
            🍵
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-[15px] text-matcha-deep dark:text-matcha-glow">Matcha &amp; Berry</span>
            <span className="truncate text-[11px] font-normal tracking-wide text-ink-muted">Product assistant</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <nav className="flex items-center rounded-full bg-surface-badge/90 p-1 shadow-inner ring-1 ring-line/50 dark:bg-surface/70 dark:ring-line/40">
            <Link href="/" className={linkClass(pathname === "/")}>
              Home
            </Link>
            <Link href="/chat" className={linkClass(pathname === "/chat")}>
              Chat
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
