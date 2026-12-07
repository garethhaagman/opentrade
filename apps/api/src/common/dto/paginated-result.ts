import type { PaginationMeta } from "@opentrade/types";

/** Return this instead of a raw array from a list endpoint; the envelope interceptor reads `.meta`. */
export class PaginatedResult<T> {
  constructor(
    readonly items: T[],
    readonly meta: PaginationMeta
  ) {}
}

export function buildPaginationMeta(page: number, perPage: number, total: number): PaginationMeta {
  return {
    page,
    per_page: perPage,
    total,
    total_pages: Math.max(1, Math.ceil(total / perPage)),
  };
}
