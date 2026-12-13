/**
 * In-memory sliding-window rate limiter. Each key (usually a client IP) may
 * make `limit` requests in any `windowMs` stretch. State lives in the server
 * process, which is enough to stop a stuck button or a script hammering one
 * instance; it is not a distributed limit.
 */

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterMs: number };

export type RateLimiter = {
  check(key: string): RateLimitResult;
};

export type RateLimiterOptions = {
  limit: number;
  windowMs: number;
  /** Clock override for tests. */
  now?: () => number;
  /** Most keys tracked at once, so the map can't grow without bound. */
  maxKeys?: number;
};

const DEFAULT_MAX_KEYS = 10_000;

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const { limit, windowMs } = options;
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
  const hits = new Map<string, number[]>();

  function recentHits(key: string, at: number): number[] {
    const cutoff = at - windowMs;
    return (hits.get(key) ?? []).filter((time) => time > cutoff);
  }

  function makeRoom(): void {
    if (hits.size < maxKeys) return;
    // Maps keep insertion order, so the first key is the stalest.
    const oldest = hits.keys().next();
    if (!oldest.done) hits.delete(oldest.value);
  }

  return {
    check(key) {
      const at = now();
      const recent = recentHits(key, at);

      if (recent.length >= limit) {
        hits.set(key, recent);
        const oldest = recent[0] ?? at;
        return { allowed: false, retryAfterMs: oldest + windowMs - at };
      }

      hits.delete(key);
      makeRoom();
      hits.set(key, [...recent, at]);
      return { allowed: true, remaining: limit - recent.length - 1 };
    },
  };
}

/** The caller's IP from proxy headers, or "unknown" when there is none. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get("x-real-ip")?.trim() || "unknown";
}
