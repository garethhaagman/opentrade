export type AccountId = `acct_${string}`;

export type BrokerName = "sandbox_broker";

export interface Account {
  broker: BrokerName;
  buying_power: string;
  cash_balance: string;
  display_name: string;
  environment: "sandbox" | "live";
  id: AccountId;
  linked_at: string;
}

export interface LinkAccountRequest {
  broker: BrokerName;
  credentials: Record<string, string>;
  environment: "sandbox" | "live";
}
