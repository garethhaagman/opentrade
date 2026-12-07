import type { ApiErrorCode } from "@opentrade/types";

/** Default HTTP status -> ApiErrorCode mapping for Nest's built-in HttpExceptions. */
export const HTTP_STATUS_ERROR_CODE_MAP: Record<number, ApiErrorCode> = {
  400: "VALIDATION_ERROR",
  401: "AUTHENTICATION_ERROR",
  403: "PERMISSION_DENIED",
  404: "RESOURCE_NOT_FOUND",
  409: "RESOURCE_CONFLICT",
  422: "VALIDATION_ERROR",
  429: "RATE_LIMIT_EXCEEDED",
  503: "SERVICE_UNAVAILABLE",
};

export function mapStatusToErrorCode(status: number): ApiErrorCode {
  return HTTP_STATUS_ERROR_CODE_MAP[status] ?? "INTERNAL_ERROR";
}
