/**
 * Subjects a permission can apply to. See plan/standards/api/permissions.md.
 * OpenTrade is single-owner: "role" here means owner (manage all) vs. a scoped
 * machine API key, not multi-tenant RBAC.
 */
export type PermissionAction = "manage" | "create" | "read" | "update" | "delete";

export type PermissionSubject =
  | "all"
  | "Strategy"
  | "Backtest"
  | "Deployment"
  | "Order"
  | "Trade"
  | "Metrics"
  | "Account"
  | "Dataset"
  | "EnrichmentJob"
  | "ApiKey";

export interface Principal {
  id: string;
  kind: "owner" | "api_key";
  scopes: string[];
}
