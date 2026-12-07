/**
 * Flags a hex/rgb color literal in a className or inline style in apps/web,
 * in place of the design-system's CSS variable tokens (see
 * apps/web/src/styles/globals.css and plan/trading/live-vs-sandbox-mode.md's
 * live/sandbox color tokens for the one place a literal color is deliberate
 * -- that file, not component code).
 */
const COLOR_LITERAL_PATTERN = /#[0-9a-fA-F]{3,8}\b|rgba?\(/u;

export const noHardcodedColors = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow hardcoded hex/rgb colors outside the design-system token file.",
    },
    schema: [],
    messages: {
      hardcoded:
        "Hardcoded color literal found; use a design-system token (CSS variable) instead of a raw hex/rgb value.",
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === "string" && COLOR_LITERAL_PATTERN.test(node.value)) {
          context.report({ node, messageId: "hardcoded" });
        }
      },
    };
  },
};
