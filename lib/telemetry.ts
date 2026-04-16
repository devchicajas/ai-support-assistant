/**
 * Thin tracing wrapper — compatible with future Braintrust / LangSmith wiring.
 * Today: optional console spans in development; no-op overhead in production.
 */
export async function trace<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const enabled =
    process.env.NODE_ENV === "development" ||
    Boolean(process.env.BRAINTRUST_API_KEY) ||
    Boolean(process.env.LANGSMITH_API_KEY);

  if (!enabled) {
    return fn();
  }

  const start = Date.now();
  if (process.env.NODE_ENV === "development") {
    console.debug(`[trace:start] ${name}`);
  }
  try {
    const result = await fn();
    if (process.env.NODE_ENV === "development") {
      console.debug(`[trace:end] ${name} (${Date.now() - start}ms)`);
    }
    return result;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.debug(`[trace:error] ${name}`, error);
    }
    throw error;
  }
}
