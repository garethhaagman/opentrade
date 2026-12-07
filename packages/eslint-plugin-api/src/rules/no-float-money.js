/**
 * Flags a money/quantity-shaped field (`price`, `*_price`, `balance`,
 * `*_pnl`, `amount`) typed `number` instead of a decimal string. See
 * plan/standards/numeric-and-money-data.md.
 */
const MONEY_NAME_PATTERN = /(^price$|_price$|^balance$|_balance$|_pnl$|^amount$|_amount$)/u;

export const noFloatMoney = {
  meta: {
    type: "problem",
    docs: { description: "Disallow a `number`-typed money/P&L-shaped property." },
    schema: [],
    messages: {
      floatMoney:
        "'{{name}}' looks like a money/quantity field but is typed as a number; use a decimal string type instead (see plan/standards/numeric-and-money-data.md).",
    },
  },
  create(context) {
    return {
      PropertyDefinition(node) {
        if (
          node.key.type === "Identifier" &&
          MONEY_NAME_PATTERN.test(node.key.name) &&
          node.typeAnnotation?.typeAnnotation?.type === "TSNumberKeyword"
        ) {
          context.report({ node, messageId: "floatMoney", data: { name: node.key.name } });
        }
      },
    };
  },
};
