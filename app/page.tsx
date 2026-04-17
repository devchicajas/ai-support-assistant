import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-10 px-6 py-14 sm:py-20">
      <div className="relative">
        <div
          className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-matcha/12 via-transparent to-strawberry/15 blur-2xl dark:from-matcha/10 dark:to-strawberry/12"
          aria-hidden
        />
        <div className="rounded-3xl border border-line/70 bg-surface-2/80 p-8 shadow-[var(--shadow-elevate)] backdrop-blur-sm dark:border-line/50 dark:bg-surface-2/60">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-strawberry-deep dark:text-strawberry">
            Matcha · Strawberry
          </p>
          <h1 className="mt-3 bg-gradient-to-r from-matcha-deep via-matcha to-strawberry-deep bg-clip-text text-3xl font-bold leading-tight tracking-tight text-transparent sm:text-[2.15rem] dark:from-matcha-glow dark:via-matcha dark:to-strawberry">
            Product AI Assistant
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted">
            Store Q&amp;A in PostgreSQL, call OpenRouter for answers, and run{" "}
            <span className="font-medium text-matcha-deep dark:text-matcha-glow">generate → grade → review</span> with
            one optional revision. Same calm instructions every session.
          </p>
          <ul className="mt-6 flex flex-col gap-2.5 border-t border-line/60 pt-6 text-sm text-ink-muted dark:border-line/40">
            <li className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-matcha/15 text-xs dark:bg-matcha/25">
                ✓
              </span>
              Persisted threads &amp; evaluation JSON in the database
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-strawberry/15 text-xs dark:bg-strawberry/20">
                ✓
              </span>
              Matcha &amp; berry themed UI — light and dark
            </li>
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/chat"
          className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-matcha-deep to-matcha px-8 py-3 text-sm font-semibold text-white shadow-[var(--shadow-elevate)] transition-all duration-200 hover:translate-y-[-1px] hover:brightness-110 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matcha-deep active:translate-y-0 dark:from-matcha dark:to-matcha-glow"
        >
          Open chat
        </Link>
        <p className="max-w-[12rem] text-xs leading-relaxed text-ink-muted sm:text-sm">
          Tip: use the moon / sun control in the header to compare themes.
        </p>
      </div>
    </main>
  );
}
