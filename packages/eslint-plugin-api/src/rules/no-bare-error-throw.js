/**
 * `throw new Error(...)` in apps/api always maps to a generic 500
 * INTERNAL_ERROR; use an ApiException subclass or a Nest built-in
 * HttpException instead. See plan/standards/api/errors.md.
 */
export const noBareErrorThrow = {
  meta: {
    type: "problem",
    docs: { description: "Disallow `throw new Error(...)` in apps/api handler code." },
    schema: [],
    messages: {
      bareThrow:
        "Do not `throw new Error(...)` here; use an ApiException subclass or a Nest built-in HttpException so the response gets a precise error code (see plan/standards/api/errors.md).",
    },
  },
  create(context) {
    return {
      NewExpression(node) {
        if (node.callee.type === "Identifier" && node.callee.name === "Error") {
          context.report({ node, messageId: "bareThrow" });
        }
      },
    };
  },
};
