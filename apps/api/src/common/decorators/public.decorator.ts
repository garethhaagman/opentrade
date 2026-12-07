import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "is_public";

/** Skips both SessionGuard and PermissionsGuard entirely. Only for routes with no session at all (health checks). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
