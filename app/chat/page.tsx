import { ChatWindow } from "@/components/ChatWindow";

export default function ChatPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-3 border-b border-line/80 pb-6">
        <div className="flex flex-wrap items-end gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-matcha/25 to-strawberry/20 text-2xl shadow-inner ring-1 ring-line dark:from-matcha/15 dark:to-strawberry/10"
            aria-hidden
          >
            🍓
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-strawberry">Chat</p>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Ask your product</h1>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-ink-muted">
          Each reply is generated, graded, and reviewed—with at most one automatic revision. Your thread stays in this
          browser session until you start a new chat.
        </p>
      </header>
      <ChatWindow />
    </main>
  );
}
