import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 px-6 py-12 sm:py-16">
      <div className="space-y-4">
        <p className="text-sm font-medium uppercase tracking-widest text-strawberry">Matcha · Strawberry</p>
        <h1 className="bg-gradient-to-r from-matcha-deep via-matcha to-strawberry bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
          Product AI Assistant
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-ink-muted">
          Store Q&amp;A in PostgreSQL, call OpenRouter for answers, and run generate → grade → review with one optional
          revision. Same calm instructions every session.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/chat"
          className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-matcha-deep to-matcha px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-matcha/25 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matcha-deep"
        >
          Open chat
        </Link>
        <span className="text-sm text-ink-muted">Berry accents · Matcha calm</span>
      </div>
    </main>
  );
}
