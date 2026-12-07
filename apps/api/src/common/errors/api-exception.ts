import { HttpException } from "@nestjs/common";
import type { ApiErrorCode, ApiErrorDetail } from "@opentrade/types";

/**
 * Thrown when the default HTTP-status -> code mapping isn't precise enough, or
 * field-level `details` are needed. See plan/standards/api/errors.md.
 * Controllers/services must author `message` themselves; never pass a caught
 * error's message through (see errors.md "Never return raw error messages").
 */
export class ApiException extends HttpException {
  readonly code: ApiErrorCode;
  readonly details: ApiErrorDetail[] | undefined;

  constructor(code: ApiErrorCode, message: string, status: number, details?: ApiErrorDetail[]) {
    super(message, status);
    this.code = code;
    this.details = details;
  }
}

export class ValidationException extends ApiException {
  constructor(message: string, details: ApiErrorDetail[]) {
    super("VALIDATION_ERROR", message, 422, details);
  }
}

export class ResourceConflictException extends ApiException {
  constructor(message: string) {
    super("RESOURCE_CONFLICT", message, 409);
  }
}

export class ResourceNotFoundException extends ApiException {
  constructor(message: string) {
    super("RESOURCE_NOT_FOUND", message, 404);
  }
}

export class BrokerRejectedException extends ApiException {
  constructor(message: string) {
    super("BROKER_REJECTED", message, 422);
  }
}

export class BrokerUnavailableException extends ApiException {
  constructor(message: string) {
    super("BROKER_UNAVAILABLE", message, 503);
  }
}

export class MarketClosedException extends ApiException {
  constructor(message: string) {
    super("MARKET_CLOSED", message, 422);
  }
}

export class InsufficientFundsException extends ApiException {
  constructor(message: string) {
    super("INSUFFICIENT_FUNDS", message, 422);
  }
}
