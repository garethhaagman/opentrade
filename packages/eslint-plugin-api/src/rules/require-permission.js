/**
 * Every @Get/@Post/@Put/@Patch/@Delete handler must carry either
 * @RequirePermission(...) or @Public(), nothing else. A route with neither
 * is a misconfiguration the global guard would otherwise fail closed on
 * silently at runtime; catch it at lint time instead. See
 * plan/standards/api/permissions.md.
 */
const HTTP_METHOD_DECORATORS = new Set(["Get", "Post", "Put", "Patch", "Delete"]);

function decoratorName(decorator) {
  const expr = decorator.expression;
  if (expr.type === "CallExpression" && expr.callee.type === "Identifier") {
    return expr.callee.name;
  }
  if (expr.type === "Identifier") {
    return expr.name;
  }
}

export const requirePermission = {
  meta: {
    type: "problem",
    docs: { description: "Require @RequirePermission or @Public on every HTTP handler." },
    schema: [],
    messages: {
      missing:
        "Handler '{{name}}' has an HTTP method decorator but no @RequirePermission(...) or @Public(); every endpoint must declare one (see plan/standards/api/permissions.md).",
    },
  },
  create(context) {
    return {
      MethodDefinition(node) {
        const decorators = node.decorators ?? [];
        const names = decorators.map(decoratorName);
        const hasHttpMethod = names.some((n) => HTTP_METHOD_DECORATORS.has(n));
        if (!hasHttpMethod) {
          return;
        }

        const hasAuth = names.includes("RequirePermission") || names.includes("Public");
        if (!hasAuth) {
          context.report({
            node,
            messageId: "missing",
            data: { name: node.key.name ?? "<handler>" },
          });
        }
      },
    };
  },
};
