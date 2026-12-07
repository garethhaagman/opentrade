import apiPlugin from "@opentrade/eslint-plugin-api";
import uiPlugin from "@opentrade/eslint-plugin-ui";
import tsParser from "@typescript-eslint/parser";

/**
 * ESLint is only for the architectural rules Biome/Ultracite can't express.
 * Biome (root biome.jsonc, via Ultracite) is the first-pass linter/formatter
 * for everything generic; this config is scoped to apps/api/src and
 * apps/web/src where the custom plugins apply. See
 * plan/standards/linting-and-hooks.md and the api-design skill's
 * "Lint enforcement" section.
 */
export default [
  {
    files: ["apps/api/src/**/*.ts"],
    languageOptions: { parser: tsParser },
    plugins: { "opentrade-api": apiPlugin },
    rules: {
      "opentrade-api/no-bare-error-throw": "error",
      "opentrade-api/no-float-money": "error",
      "opentrade-api/no-numeric-id": "error",
      "opentrade-api/require-permission": "error",
    },
  },
  {
    files: ["apps/web/src/**/*.tsx", "apps/web/src/**/*.ts"],
    languageOptions: { parser: tsParser },
    plugins: { "opentrade-ui": uiPlugin },
    rules: {
      "opentrade-ui/no-hardcoded-colors": "warn",
    },
  },
];
