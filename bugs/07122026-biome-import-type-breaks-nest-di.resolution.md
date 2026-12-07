# Biome's useImportType autofix silently breaks NestJS dependency injection, resolution

- **Date resolved:** 07 December 2026
- **Resolved by:** Claude Code
- **Related report:** 07122026-biome-import-type-breaks-nest-di.md

## Root cause

Confirmed: Biome's `lint/style/useImportType` rule rewrote constructor-injected service/guard dependencies (`ApiKeysService`, `AccountsService`, `BacktestsService`, `DatasetsService`, `DeploymentsService`, `OrdersService`, `StrategiesService`, and `Reflector`/`AbilityFactory` in the two guards) to `import type`, which TypeScript fully erases at compile time. NestJS's constructor-based DI needs the real class reference preserved in emitted decorator metadata to resolve the provider at runtime; with the import erased, resolution fails during `NestFactory.create()`, before Nest's own exception logging is fully wired, so nothing gets printed (compounded by the earlier, separate finding that `logger: false` also swallows this particular failure's error text — see that investigation in-session, not a separate bug file).

## Fix

1. Reverted the 9 affected `import type` statements back to regular value imports in:
   - `apps/api/src/api-keys/api-keys.controller.ts`
   - `apps/api/src/accounts/accounts.controller.ts`
   - `apps/api/src/backtests/backtests.controller.ts`
   - `apps/api/src/datasets/datasets.controller.ts`
   - `apps/api/src/deployments/deployments.controller.ts`
   - `apps/api/src/orders/orders.controller.ts`
   - `apps/api/src/strategies/strategies.controller.ts`
   - `apps/api/src/common/guards/session.guard.ts` (`Reflector`)
   - `apps/api/src/common/guards/permissions.guard.ts` (`Reflector`, `AbilityFactory`)
2. Added a Biome override in `biome.jsonc` disabling `lint/style/useImportType` for `apps/api/src/**/*.ts` entirely, so a future `biome check --write` cannot silently reintroduce this: Biome's static analysis has no way to know a given type position is actually a DI-significant constructor parameter, so the rule is unsafe for this whole directory rather than fixable per-import.

## Files changed

- `apps/api/src/{api-keys,accounts,backtests,datasets,deployments,orders,strategies}/*.controller.ts` — restored value imports for injected services
- `apps/api/src/common/guards/session.guard.ts`, `permissions.guard.ts` — restored value imports for `Reflector`/`AbilityFactory`
- `biome.jsonc` — added `overrides` entry turning off `useImportType` for `apps/api/src/**/*.ts`

## Verification

- `bun run typecheck` passes across all 9 TS packages.
- `bunx biome check .` passes with zero findings (confirming the override is applied and doesn't re-flag these imports).
- `bun run openapi:export` (which boots the full `AppModule` via `NestFactory.create`) now succeeds and writes `plan/standards/api/openapi.yaml`, where it previously crashed silently.

## Recurrence risk / notes

This pattern (a constructor-injected class imported only in a type position, syntactically) exists in every NestJS controller/guard/interceptor in this codebase and will exist in every one added in the future. The `biome.jsonc` override covers the whole `apps/api/src` tree, which should prevent recurrence from an automated `--write` run. The one residual risk: a developer manually writing `import type` for a new injected dependency (rather than Biome rewriting an existing one) would hit the same bug and the override wouldn't stop that, since the override only disables the _auto-rewrite_, not a manual mistake — there's no automated guard against a hand-written `import type` on a DI-injected class. Worth a custom `@opentrade/eslint-plugin-api` rule (`no-import-type-constructor-param` or similar) if this recurs.
