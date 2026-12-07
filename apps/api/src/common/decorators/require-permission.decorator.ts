import { SetMetadata } from "@nestjs/common";
import type { PermissionAction, PermissionSubject } from "../../permissions/permission.types.js";

export const REQUIRE_PERMISSION_KEY = "require_permission";

export interface RequiredPermission {
  action: PermissionAction;
  subject: PermissionSubject;
}

/** Every handler must carry this or @Public(); the global guard fails closed otherwise. */
export const RequirePermission = (action: PermissionAction, subject: PermissionSubject) =>
  SetMetadata(REQUIRE_PERMISSION_KEY, { action, subject } satisfies RequiredPermission);
