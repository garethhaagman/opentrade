import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator.js";

/**
 * Resolves a Principal (owner session or API key) onto `request.principal`.
 * Mocked for scaffold purposes: real implementation validates the Better Auth
 * session cookie or an `ot_sk_...` bearer token against the hashed key table.
 * See plan/standards/auth.md, plan/standards/api/permissions.md.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException("Missing Authorization header.");
    }

    if (authHeader.startsWith("Bearer ot_sk_")) {
      request.principal = {
        kind: "api_key",
        id: "key_mock",
        scopes: ["strategies:read", "strategies:write"],
      };
      return true;
    }

    // Mock: any other bearer token is treated as a valid owner session for scaffold purposes.
    request.principal = { kind: "owner", id: "owner", scopes: [] };
    return true;
  }
}
