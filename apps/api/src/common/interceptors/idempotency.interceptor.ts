import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import type { Request } from "express";
import { type Observable, of } from "rxjs";
import { tap } from "rxjs/operators";

interface StoredResult {
  body?: unknown;
  status: "in_flight" | "completed";
}

/**
 * Mocked in-memory store for scaffold purposes; real implementation persists
 * to the `idempotency_keys` table (see packages/db migrations), not just a
 * cache, since losing this on a cache flush risks a duplicate order. See
 * plan/standards/api/headers.md "Idempotency". Apply per-route, not globally:
 * `@UseInterceptors(IdempotencyInterceptor)` on mutating endpoints where
 * duplicate execution matters (order placement/cancellation).
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly store = new Map<string, StoredResult>();

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const key = request.headers["idempotency-key"] as string | undefined;
    if (!key) {
      return next.handle();
    }

    const storeKey = `${request.method}:${request.originalUrl}:${key}`;
    const existing = this.store.get(storeKey);

    if (existing?.status === "completed") {
      return of(existing.body);
    }

    this.store.set(storeKey, { status: "in_flight" });

    return next.handle().pipe(
      tap((body) => {
        this.store.set(storeKey, { status: "completed", body });
      })
    );
  }
}
