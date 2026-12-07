import type { ApiResponse } from "@opentrade/types";

const API_BASE = "/v1";

export class ApiClientError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly requestId: string | undefined
  ) {
    super(message);
  }
}

/**
 * The one generic handler every call site uses; never reinvent
 * response-unwrapping per call. See api-design skill's "SDK-facing client
 * code" and plan/standards/api/sdk-architecture.md.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const body = (await response.json()) as ApiResponse<T>;

  if (!body.success || body.error) {
    throw new ApiClientError(
      body.error?.code ?? "INTERNAL_ERROR",
      body.error?.message ?? "An unexpected error occurred.",
      body.meta.request_id
    );
  }

  return body.data as T;
}
