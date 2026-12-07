import tsParser from "@typescript-eslint/parser";

/** Shared parser config every @opentrade/eslint-plugin-* consumer extends. */
export const baseParserConfig = {
  languageOptions: {
    parser: tsParser,
    parserOptions: {
      project: true,
    },
  },
};
