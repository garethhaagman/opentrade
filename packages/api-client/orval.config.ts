import { defineConfig } from "orval";

/**
 * Generates TypeScript types from plan/standards/api/openapi.yaml (the
 * @nestjs/swagger-derived spec, see apps/api/scripts/export-openapi.ts).
 * Never hand-edit src/generated/**. Regenerate with:
 *
 *   bun run --cwd packages/api-client generate
 *
 * Types-only: this does not generate an HTTP client. apps/web and
 * apps/mobile keep using the apiFetch<T>() pattern
 * (apps/web/src/lib/api-client.ts); these types give that pattern (and any
 * future caller) the real request/response shapes without hand-duplicating
 * them from openapi.yaml.
 */
export default defineConfig({
  opentrade: {
    input: {
      target: "../../plan/standards/api/openapi.yaml",
    },
    output: {
      mode: "single",
      target: "./src/generated/types.ts",
      client: "fetch",
      httpClient: "fetch",
      mock: false,
      allOf: true,
      override: {
        mutator: undefined,
      },
      fileExtension: ".ts",
    },
  },
});
