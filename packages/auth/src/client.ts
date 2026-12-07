import { createAuthClient } from "better-auth/client";
import { twoFactorClient } from "better-auth/client/plugins";

/**
 * Shared client factory for apps/web and apps/mobile so both configure the same
 * cookie/token names, session TTL, and 2FA requirement. Mobile passes a custom
 * `fetchOptions`/storage adapter (platform secure storage) at the call site;
 * this factory itself stays platform-agnostic.
 */
export function createAuthClientFor(baseURL: string) {
  return createAuthClient({
    baseURL,
    plugins: [twoFactorClient()],
  });
}

export type AuthClient = ReturnType<typeof createAuthClientFor>;
