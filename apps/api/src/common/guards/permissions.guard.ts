import { type CanActivate, type ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { AbilityFactory } from "../../permissions/ability.factory.js";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator.js";
import {
  REQUIRE_PERMISSION_KEY,
  type RequiredPermission,
} from "../decorators/require-permission.decorator.js";

/**
 * Fails closed: a route with neither @RequirePermission nor @Public() is denied
 * rather than silently allowed. See plan/standards/api/permissions.md.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly abilityFactory: AbilityFactory
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<RequiredPermission | undefined>(
      REQUIRE_PERMISSION_KEY,
      [context.getHandler(), context.getClass()]
    );

    if (!required) {
      // No @RequirePermission and no @Public(): this is a misconfigured route, deny it.
      return false;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const ability = this.abilityFactory.createForPrincipal(request.principal);
    return ability.can(required.action, required.subject);
  }
}
