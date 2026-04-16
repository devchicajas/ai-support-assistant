"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AppHeader() {
  const pathname = usePathname();

  const linkClass = (active: boolean) =>
    [
      "rounded-full px-3 py-1.5 text-sm font-medium transition",
      active
        ? "bg-matcha/15 text-matcha-deep dark:bg-matcha/25 dark:text-matcha-glow"
        : "text-ink-muted hover:bg-surface-badge hover:text-ink",
    ].join(" ");

  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-surface-2/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2 font-semibold tracking-tight text-ink no-underline"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-matcha/30 to-strawberry/25 text-lg shadow-inner ring-1 ring-line dark:from-matcha/20 dark:to-strawberry/15"
            aria-hidden
          >
            🍵
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-matcha-deep dark:text-matcha">Matcha &amp; Berry</span>
            <span className="truncate text-[11px] font-normal text-ink-muted">Product assistant</span>
          </span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <nav className="flex items-center rounded-full bg-surface-badge/80 p-0.5 ring-1 ring-line/60 dark:bg-surface-2/60">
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
