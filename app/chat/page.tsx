import { ChatWindow } from "@/components/ChatWindow";

export default function ChatPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Product AI Assistant
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Questions and answers are persisted. Each answer runs through generate → grade → review, with at most one
          automatic revision.
        </p>
      </header>
      <ChatWindow />
    </main>
  );
}
