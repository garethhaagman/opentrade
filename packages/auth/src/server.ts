import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";

/**
 * Opaque handle type: deliberately not `ReturnType<typeof createAuth>`.
 * better-auth's precise inferred return type embeds an unexported zod
 * internal module path that TS can't name portably across a package
 * boundary; typing this as the library's own un-parameterized `betterAuth`
 * return shape sidesteps that without losing the real method surface.
 */
export type Auth = ReturnType<typeof betterAuth>;

/**
 * Single shared Better Auth server instance. apps/api is the only process that
 * mounts this; web/mobile talk to it over HTTP via the client below.
 *
 * 2FA is mandatory, not optional, for the owner account (plan/standards/auth.md):
 * this system can place real orders, so a password alone must never be sufficient
 * to log in. There is deliberately no organization/multi-tenant plugin enabled.
 */
export function createAuth(options: {
  databaseUrl: string;
  secret: string;
  baseUrl: string;
}): Auth {
  // better-auth's `Auth<T>` is invariant in its options type parameter, so a
  // call-site-inferred instance (narrower options than BetterAuthOptions)
  // doesn't structurally satisfy the un-parameterized `Auth` alias above even
  // though it's the same runtime shape. Narrow through `unknown` rather than
  // losing the mandatory-2FA/no-multi-tenant config to satisfy the type checker.
  return betterAuth({
    database: {
      // Mocked for scaffold purposes: real wiring uses Better Auth's Postgres adapter
      // against the same self-hosted instance @opentrade/db points at.
      provider: "pg",
      url: options.databaseUrl,
    },
    secret: options.secret,
    baseURL: options.baseUrl,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    plugins: [
      twoFactor({
        issuer: "OpenTrade",
      }),
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days; mobile sessions should not force constant re-login
      updateAge: 60 * 60 * 24,
    },
  }) as unknown as Auth;
}
