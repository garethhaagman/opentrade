# Authentication

## Why Better Auth

[Better Auth](https://www.better-auth.com) is a TypeScript-native auth library: session management, email/password, OAuth providers (useful later if sign-in via a broker's own OAuth is ever wanted), and 2FA, backed by Postgres via its own migration set, with first-class Next/React/React Native support. For a self-hosted, no-managed-services stance, it avoids a hosted auth vendor (Auth0/Clerk/WorkOS) while still being far less to hand-roll than a bespoke session system.

Given this is fundamentally a single-owner system, Better Auth's organization/multi-tenancy features are not used. What matters here is: one strong human login (ideally with mandatory 2FA, given this account can move money), long-lived mobile sessions that don't force constant re-login, and a clean separation between "human session" and "machine API key" (see [api/permissions.md](./api/permissions.md)).

## Session model

| Client | Auth mechanism |
| --- | --- |
| Web app | Better Auth session cookie (HTTP-only, secure, `SameSite=Lax`) |
| Mobile app (React Native) | Better Auth session token stored in platform secure storage (iOS Keychain / Android Keystore via `expo-secure-store` or equivalent), sent as `Authorization: Bearer <session-token>` since cookies don't work cleanly cross-origin on native |
| Research stack / scripts / AI background jobs | API key (`ot_sk_...`), see [api/permissions.md](./api/permissions.md) |

`packages/auth` wraps Better Auth's client and server SDKs so `apps/web`, `apps/mobile`, and `apps/api` all configure it identically (same cookie/token names, same session TTL, same 2FA requirement).

## 2FA

Mandatory, not optional, for the owner account: TOTP via Better Auth's two-factor plugin. This is a system that can place real orders; a compromised password alone must not be sufficient to log in.

## API keys

Issued and revoked only via an authenticated owner session (web app settings page), never self-service signup (there's no one else signing up). Stored hashed; scopes declared at creation time per [api/permissions.md](./api/permissions.md); shown once.

## Database

Better Auth's own schema (users, sessions, accounts, verification tokens, two-factor secrets) lives in the same self-hosted Postgres instance as the rest of the application data, applied via Better Auth's migration CLI as a distinct migration set from `@opentrade/db`'s application migrations, run in the same `make migrate` step.

## What's explicitly not built

Organization/workspace concepts, SSO/SAML, per-tenant data residency: all irrelevant for a single-owner system. If OpenTrade is ever opened up to other users as a hosted product, this doc is the place that assumption gets revisited first.
