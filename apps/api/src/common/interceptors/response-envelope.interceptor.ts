import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import type { ApiResponse } from "@opentrade/types";
import type { Request, Response } from "express";
import { map, type Observable } from "rxjs";
import { PaginatedResult } from "../dto/paginated-result.js";

/**
 * Wraps every successful controller return value in the universal envelope.
 * Controllers must return plain data (or a PaginatedResult); never construct
 * `{success, data, error, meta}` by hand. See plan/standards/api/responses.md.
 */
@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<unknown>> {
    const httpCtx = context.switchToHttp();
    const request = httpCtx.getRequest<Request>();
    const response = httpCtx.getResponse<Response>();
    const requestId =
      (request.headers["x-request-id"] as string | undefined) ?? crypto.randomUUID();
    response.setHeader("X-Request-ID", requestId);
    response.setHeader("X-API-Version", "v1");

    return next.handle().pipe(
      map((payload: unknown) => {
        const isPaginated = payload instanceof PaginatedResult;
        return {
          success: true,
          data: isPaginated ? payload.items : (payload ?? null),
          error: null,
          meta: {
            request_id: requestId,
            api_version: "v1",
            ...(isPaginated ? { pagination: payload.meta } : {}),
          },
        } satisfies ApiResponse<unknown>;
      })
    );
  }
}
