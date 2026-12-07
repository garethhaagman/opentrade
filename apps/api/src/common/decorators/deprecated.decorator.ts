import { applyDecorators, SetMetadata } from "@nestjs/common";
import { ApiHeader } from "@nestjs/swagger";

export interface DeprecationInfo {
  migrationUrl: string;
  since: string;
  sunset: string;
}

export const DEPRECATED_KEY = "deprecated_info";

/** Sets Deprecation/Sunset/Link headers via a global interceptor. Never set these by hand. See api/versioning.md. */
export const Deprecated = (info: DeprecationInfo) =>
  applyDecorators(
    SetMetadata(DEPRECATED_KEY, info),
    ApiHeader({ name: "Deprecation", description: `Deprecated since ${info.since}` })
  );
