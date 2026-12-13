import { describe, expect, it } from "vitest";

import { clientIp, createRateLimiter } from "@/lib/rate-limit";

function fakeClock(start = 1_000_000) {
  let time = start;
  return {
    now: () => time,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe("createRateLimiter", () => {
  it("allows up to the limit, then blocks", () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      limit: 3,
      windowMs: 60_000,
      now: clock.now,
    });

    expect(limiter.check("a")).toEqual({ allowed: true, remaining: 2 });
    expect(limiter.check("a")).toEqual({ allowed: true, remaining: 1 });
    expect(limiter.check("a")).toEqual({ allowed: true, remaining: 0 });
    expect(limiter.check("a")).toEqual({
      allowed: false,
      retryAfterMs: 60_000,
    });
  });

  it("keeps keys separate", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(false);
    expect(limiter.check("b").allowed).toBe(true);
  });

  it("slides: old hits stop counting once they leave the window", () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 10_000,
      now: clock.now,
    });

    limiter.check("a");
    clock.advance(6_000);
    limiter.check("a");
    expect(limiter.check("a")).toEqual({
      allowed: false,
      retryAfterMs: 4_000,
    });

    clock.advance(4_001);
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(false);
  });

  it("blocked requests don't extend the wait", () => {
    const clock = fakeClock();
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 10_000,
      now: clock.now,
    });
    limiter.check("a");
    for (let i = 0; i < 5; i += 1) {
      clock.advance(1_000);
      limiter.check("a");
    }
    clock.advance(5_001);
    expect(limiter.check("a").allowed).toBe(true);
  });

  it("forgets the stalest key when it tracks too many", () => {
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 60_000,
      maxKeys: 2,
    });
    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("c").allowed).toBe(false);
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for address", () => {
    const headers = new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" });
    expect(clientIp(headers)).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip, then unknown", () => {
    expect(clientIp(new Headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
