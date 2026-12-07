import { noBareErrorThrow } from "./rules/no-bare-error-throw.js";
import { noFloatMoney } from "./rules/no-float-money.js";
import { noNumericId } from "./rules/no-numeric-id.js";
import { requirePermission } from "./rules/require-permission.js";

/**
 * Wire-style custom lint rules for apps/api, condensed per
 * .claude/skills/api-design/SKILL.md. Biome/Ultracite cover generic
 * correctness/style; this plugin is where OpenTrade-specific API
 * conventions live.
 */
const plugin = {
  rules: {
    "no-bare-error-throw": noBareErrorThrow,
    "no-float-money": noFloatMoney,
    "no-numeric-id": noNumericId,
    "require-permission": requirePermission,
  },
};

export default plugin;
