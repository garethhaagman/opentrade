# Biome's useImportType autofix silently breaks NestJS dependency injection

- **Date found:** 07 December 2026
- **Found by:** Claude Code, during initial monorepo scaffolding
- **Area:** apps/api/src (NestJS controllers and guards)
- **Severity:** critical

## Summary

Running `biome check --write .` converted several `import { FooService } from "./foo.service.js"` statements in NestJS controllers/guards into `import type { FooService } from ...`, because Biome's static analysis sees the import only used in a constructor parameter's type position. This is syntactically true but semantically wrong for NestJS: the app crashed on boot with zero error output.

## Expected behavior

`bun run openapi:export` (which boots a full Nest application via `NestFactory.create(AppModule)`) should start the app and write the generated OpenAPI spec.

## Actual behavior

The process exited with code 1 and **no stderr/stdout at all** (not even Nest's own startup logs), making this very difficult to diagnose. Earlier in the same investigation, the identical silent-exit symptom was caused by `NestFactory.create(..., { logger: false })` swallowing Nest's internal `ExceptionHandler` output before it calls `process.exit(1)` on a DI resolution failure. This second occurrence had `logger` unset (default true) in `main.ts`/`openapi:export`'s script, so the same investigation technique (bisecting imports down to a minimal repro module) was needed again to find it.

## Steps to reproduce

1. Have a NestJS controller like:

   ```ts
   import { ApiKeysService } from "./api-keys.service.js";
   // ...
   constructor(private readonly apiKeysService: ApiKeysService) {}
   ```
2. Run `biome check --write .` with the `useImportType` lint rule enabled (Biome's `recommended` ruleset includes it).
3. Biome rewrites the import to `import type { ApiKeysService } from "./api-keys.service.js";`.
4. Boot the app: `NestFactory.create(AppModule)`.
5. Process crashes with no error message.

## Evidence

Bisection isolated the crash to `NestFactory.create(AppModule)` specifically failing dependency resolution once the `import type` rewrite landed; re-adding a normal `import` (keeping the class as a real value import) fixed it immediately, with no other code change.

## Suspected root cause (at time of discovery)

NestJS's dependency injection relies on TypeScript's `emitDecoratorMetadata` compiler option emitting constructor parameter types as real runtime values (`Reflect.getMetadata("design:paramtypes", ...)`), which Nest's `Injector` reads to resolve providers. `import type` erases the import entirely at compile time (by design — it's meant for type-only usage), so the emitted metadata for that parameter degrades to a generic `Object`/`undefined` reference Nest cannot resolve, causing a DI resolution failure very early in app bootstrap.
