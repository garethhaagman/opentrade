/** Every API response, success or error, is this shape. See plan/standards/api/responses.md. */
export interface ApiResponse<T> {
  data: T | null;
  error: ApiError | null;
  meta: ApiMeta;
  success: boolean;
}

export interface ApiError {
  code: ApiErrorCode;
  details?: ApiErrorDetail[];
  message: string;
}

export interface ApiErrorDetail {
  code: string;
  field: string;
  message: string;
}

export interface ApiMeta {
  api_version: "v1";
  cursor?: CursorMeta;
  pagination?: PaginationMeta;
  request_id: string;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface CursorMeta {
  has_more: boolean;
  next_cursor: string | null;
  per_page: number;
}

/** See plan/standards/api/errors.md. Adding a code is a deliberate type change. */
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_ERROR"
  | "PERMISSION_DENIED"
  | "RESOURCE_NOT_FOUND"
  | "RESOURCE_CONFLICT"
  | "RATE_LIMIT_EXCEEDED"
  | "BROKER_REJECTED"
  | "BROKER_UNAVAILABLE"
  | "MARKET_CLOSED"
  | "INSUFFICIENT_FUNDS"
  | "BACKTEST_FAILED"
  | "INTERNAL_ERROR"
  | "SERVICE_UNAVAILABLE";
