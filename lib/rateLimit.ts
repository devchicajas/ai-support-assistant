/**
 * Simple sliding-window rate limiter for API routes (in-memory).
 * Per-deploy-instance: good for dev and single-node deploys; for serverless at scale use Redis (e.g. Upstash).
 */

type Store = Map<string, number[]>;

const globalForLimit = globalThis as unknown as { __askRateLimitStore?: Store };
const store: Store = globalForLimit.__askRateLimitStore ?? new Map();
globalForLimit.__askRateLimitStore = store;

function windowMs(): number {
  const n = Number(process.env.RATE_LIMIT_WINDOW_MS);
  return Number.isFinite(n) && n > 0 ? n : 60_000;
}

function maxRequests(): number {
  if (process.env.RATE_LIMIT_DISABLED === "1") {
    return Number.POSITIVE_INFINITY;
  }
  const n = Number(process.env.RATE_LIMIT_MAX);
  return Number.isFinite(n) && n > 0 ? n : 15;
}

export function getClientKeyFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "unknown";
}

export function checkAskRateLimit(clientKey: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const limit = maxRequests();
  if (!Number.isFinite(limit)) {
    return { ok: true };
  }

  const win = windowMs();
  const now = Date.now();
  const cutoff = now - win;

  let hits = store.get(clientKey) ?? [];
  hits = hits.filter((t) => t > cutoff);

  if (hits.length >= limit) {
    const oldest = Math.min(...hits);
    const retryAfterMs = win - (now - oldest);
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  hits.push(now);
  store.set(clientKey, hits);

  if (store.size > 5000) {
    for (const [k, v] of store) {
      const filtered = v.filter((t) => t > cutoff);
      if (filtered.length === 0) {
        store.delete(k);
      } else {
        store.set(k, filtered);
      }
    }
  }

  return { ok: true };
}
