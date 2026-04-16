import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Product AI Assistant
      </h1>
      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        A minimal MVP that stores Q&amp;A in PostgreSQL, calls OpenRouter for generation and multi-model evaluation,
        and supports a single automatic revision when grading says so.
      </p>
      <Link
        href="/chat"
        className="inline-flex w-fit items-center justify-center rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
      >
        Open chat
      </Link>
    </main>
  );
}
