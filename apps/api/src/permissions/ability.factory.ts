import { AbilityBuilder, createMongoAbility, type MongoAbility } from "@casl/ability";
import { Injectable } from "@nestjs/common";
import type { PermissionAction, PermissionSubject, Principal } from "./permission.types.js";

export type AppAbility = MongoAbility<[PermissionAction, PermissionSubject]>;

/**
 * Builds a CASL ability for a request's principal. The owner (Better Auth
 * session) always gets `manage all`. A scoped API key gets exactly the
 * (action, subject) pairs implied by its declared scopes, nothing implicit:
 * a scope with no rule here grants nothing. See plan/standards/api/permissions.md
 * "The one hard rule" -- no code path may escalate a scoped key at runtime.
 */
@Injectable()
export class AbilityFactory {
  createForPrincipal(principal: Principal): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    if (principal.kind === "owner") {
      can("manage", "all");
      return build();
    }

    const scopeToRule: [string, PermissionAction, PermissionSubject][] = [
      ["strategies:read", "read", "Strategy"],
      ["strategies:write", "create", "Strategy"],
      ["strategies:write", "update", "Strategy"],
      ["backtests:read", "read", "Backtest"],
      ["backtests:write", "create", "Backtest"],
      ["deployments:read", "read", "Deployment"],
      ["deployments:write", "create", "Deployment"],
      ["orders:read", "read", "Order"],
      ["orders:write", "create", "Order"],
      ["orders:write:sandbox", "create", "Order"],
      ["trades:read", "read", "Trade"],
      ["metrics:read", "read", "Metrics"],
      ["account:read", "read", "Account"],
      ["account:write", "create", "Account"],
      ["datasets:read", "read", "Dataset"],
      ["datasets:write", "create", "Dataset"],
      ["admin", "manage", "ApiKey"],
    ];

    for (const [scope, action, subject] of scopeToRule) {
      if (principal.scopes.includes(scope)) {
        can(action, subject);
      }
    }

    return build();
  }
}
