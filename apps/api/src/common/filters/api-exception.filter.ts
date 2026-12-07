import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from "@nestjs/common";
import { BrokerRejectedError } from "@opentrade/brokers";
import type { ApiError, ApiResponse } from "@opentrade/types";
import type { Request, Response } from "express";
import { ApiException } from "../errors/api-exception.js";
import { mapStatusToErrorCode } from "../errors/http-status-error-code.map.js";

/**
 * Global exception -> envelope filter. Every thrown error, whatever its shape,
 * leaves the process as `{success: false, data: null, error, meta}`.
 * See plan/standards/api/errors.md and api/responses.md.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ApiExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId =
      (request.headers["x-request-id"] as string | undefined) ?? crypto.randomUUID();

    const { status, code, message, details } = this.resolve(exception);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status} req_id=${requestId}`,
        exception instanceof Error ? exception.stack : String(exception)
      );
    }

    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: { code, message, ...(details ? { details } : {}) },
      meta: { request_id: requestId, api_version: "v1" },
    };

    response.setHeader("X-Request-ID", requestId);
    response.status(status).json(body);
  }

  private resolve(exception: unknown): { status: number } & Omit<ApiError, "details"> & {
      details: ApiError["details"] | undefined;
    } {
    if (exception instanceof ApiException) {
      return {
        status: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        details: exception.details,
      };
    }

    // Any BrokerAdapter implementation (sandbox today, a real broker later) throws this
    // plain Error for rejections; it has no HTTP awareness of its own by design.
    if (exception instanceof BrokerRejectedError) {
      return {
        status: 422,
        code: "BROKER_REJECTED",
        message: exception.message,
        details: undefined,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      // 5xx HttpExceptions (including from libraries) never leak their message to the client.
      const message = status >= 500 ? "An unexpected error occurred." : exception.message;
      return { status, code: mapStatusToErrorCode(status), message, details: undefined };
    }

    // Anything else (a bare Error, an unexpected throw) is always a generic 500.
    return {
      status: 500,
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
      details: undefined,
    };
  }
}
