import { Injectable, type NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

/**
 * Mocked in-memory limiter for scaffold purposes; real implementation backs
 * this with Redis so limits are shared across API instances. Sized against
 * "a runaway script/background job hammering order placement," not
 * multi-tenant abuse. See plan/standards/api/headers.md.
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly limit = 1000;
  private readonly windowMs = 60_000;
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  use(req: Request, res: Response, next: NextFunction): void {
    const key = req.ip ?? "unknown";
    const now = Date.now();
    const entry = this.hits.get(key);

    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
    } else {
      entry.count += 1;
    }

    const current = this.hits.get(key);
    if (!current) {
      next();
      return;
    }

    const remaining = Math.max(0, this.limit - current.count);
    const resetSeconds = Math.ceil((current.resetAt - now) / 1000);

    res.setHeader("RateLimit-Limit", this.limit);
    res.setHeader("RateLimit-Remaining", remaining);
    res.setHeader("RateLimit-Reset", resetSeconds);

    if (current.count > this.limit) {
      res.setHeader("Retry-After", resetSeconds);
      res.status(429).json({
        success: false,
        data: null,
        error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests." },
        meta: { request_id: crypto.randomUUID(), api_version: "v1" },
      });
      return;
    }

    next();
  }
}
