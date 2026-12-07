/** Query params accepted by every page-based collection endpoint. See plan/standards/api/pagination.md. */
export interface PaginationQuery {
  page?: number;
  per_page?: number;
  search?: string;
  sort?: string;
}

/** Query params accepted by keyset/cursor-paginated endpoints (orders, fills, events). */
export interface CursorQuery {
  after_seq?: number;
  cursor?: string;
  per_page?: number;
}
