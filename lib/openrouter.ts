import { retryWithBackoff } from "@/lib/retry";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export type OpenRouterMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ChatCompletionSuccess = {
  ok: true;
  content: string;
  model: string;
};

export type ChatCompletionFailure = {
  ok: false;
  error: string;
  status?: number;
};

export type ChatCompletionResult = ChatCompletionSuccess | ChatCompletionFailure;

function isRetryableOpenRouterError(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status: number }).status;
    return status === 429 || (status >= 500 && status < 600);
  }
  return false;
}

async function postChatCompletion(
  model: string,
  body: Record<string, unknown>,
): Promise<{ content: string; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw Object.assign(new Error("OPENROUTER_API_KEY is not set"), { status: 401 });
  }

  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.OPENROUTER_HTTP_REFERER ?? "http://localhost:3000",
      "X-Title": process.env.OPENROUTER_APP_TITLE ?? "Product AI Assistant",
    },
    body: JSON.stringify({ model, ...body }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw Object.assign(new Error(text || res.statusText), { status: res.status });
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
    model?: string;
  };

  const content = data.choices?.[0]?.message?.content ?? "";
  if (typeof content !== "string") {
    throw new Error("OpenRouter response missing message content");
  }

  return { content, model: data.model ?? model };
}

/**
 * OpenRouter chat completions with:
 * - model fallback (tries each model in order on non-retryable failures or after retries exhausted)
 * - up to 2 retries per model for transient errors (429 / 5xx / network)
 * - optional JSON response mode (caller still validates with Zod)
 */
export async function chatCompletion(params: {
  messages: OpenRouterMessage[];
  models: string[];
  responseFormat?: "json";
  maxTokens?: number;
  temperature?: number;
}): Promise<ChatCompletionResult> {
  const models = params.models.filter(Boolean);
  if (models.length === 0) {
    return { ok: false, error: "No models configured" };
  }

  const bodyBase: Record<string, unknown> = {
    messages: params.messages,
    temperature: params.temperature ?? 0.4,
    max_tokens: params.maxTokens ?? 2048,
  };

  if (params.responseFormat === "json") {
    bodyBase.response_format = { type: "json_object" };
  }

  let lastError = "OpenRouter request failed";

  for (const model of models) {
    try {
      const result = await retryWithBackoff(
        () => postChatCompletion(model, bodyBase),
        { maxRetries: 2, isRetryable: isRetryableOpenRouterError },
      );
      return { ok: true, content: result.content, model: result.model };
    } catch (error) {
      const status =
        error && typeof error === "object" && "status" in error
          ? (error as { status: number }).status
          : undefined;
      const base = error instanceof Error ? error.message : String(error);
      lastError = status != null ? `${base} [HTTP ${status}]` : base;
      const retryable = isRetryableOpenRouterError(error);
      if (retryable) {
        continue;
      }
      // Non-retryable for this model → try next fallback model
      continue;
    }
  }

  return { ok: false, error: lastError };
}

export function parseModelList(envValue: string | undefined, fallback: string[]): string[] {
  if (!envValue?.trim()) {
    return fallback;
  }
  return envValue
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
