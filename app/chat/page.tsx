import { ChatWindow } from "@/components/ChatWindow";

export default function ChatPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header className="relative overflow-hidden rounded-3xl border border-line/70 bg-surface-2/85 p-6 shadow-[var(--shadow-elevate)] backdrop-blur-sm dark:border-line/45 dark:bg-surface-2/55 sm:p-8">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-strawberry/10 blur-3xl dark:bg-strawberry/15"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-matcha/15 blur-3xl dark:bg-matcha/12"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-end gap-4">
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-matcha/30 via-surface-2 to-strawberry/25 text-2xl shadow-inner ring-1 ring-line/70 dark:from-matcha/22 dark:via-surface-2 dark:to-strawberry/18 dark:ring-line/40"
            aria-hidden
          >
            🍓
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-strawberry-deep dark:text-strawberry">
              Chat
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Ask your product</h1>
          </div>
        </div>
        <p className="relative mt-4 max-w-xl text-[15px] leading-relaxed text-ink-muted">
          Each reply is generated, graded, and reviewed—with at most one automatic revision. Your thread stays in this
          browser session until you start a new chat.
        </p>
      </header>
      <ChatWindow />
    </main>
  );
}
