/**
 * Runs `fn` up to (maxRetries + 1) times on retryable failures.
 * maxRetries = 2 → initial attempt plus 2 retries (3 total attempts).
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries: number;
    isRetryable: (error: unknown) => boolean;
    baseDelayMs?: number;
  },
): Promise<T> {
  const { maxRetries, isRetryable, baseDelayMs = 400 } = options;
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const canRetry = attempt < maxRetries && isRetryable(error);
      if (!canRetry) {
        throw error;
      }
      const jitter = Math.floor(Math.random() * 120);
      const delay = baseDelayMs * 2 ** attempt + jitter;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}
