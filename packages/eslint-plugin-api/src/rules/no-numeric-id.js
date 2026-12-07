/**
 * Flags an ID-shaped DTO property (`id`, `*Id`, `*_id`) typed `number`. All
 * @opentrade/types resource IDs are string-literal template types; a new
 * resource must follow the same pattern. See
 * plan/standards/numeric-and-money-data.md.
 */
const ID_NAME_PATTERN = /(^id$|Id$|_id$)/u;

export const noNumericId = {
  meta: {
    type: "problem",
    docs: { description: "Disallow a `number`-typed ID-shaped property." },
    schema: [],
    messages: {
      numericId:
        "'{{name}}' looks like an identifier but is typed as a number; IDs are always strings, even if all-digit (see plan/standards/numeric-and-money-data.md).",
    },
  },
  create(context) {
    return {
      PropertyDefinition(node) {
        if (
          node.key.type === "Identifier" &&
          ID_NAME_PATTERN.test(node.key.name) &&
          node.typeAnnotation?.typeAnnotation?.type === "TSNumberKeyword"
        ) {
          context.report({ node, messageId: "numericId", data: { name: node.key.name } });
        }
      },
    };
  },
};
