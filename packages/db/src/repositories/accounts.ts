import type { Account, AccountId, BrokerName } from "@opentrade/types";
import type { Database } from "../database.js";

interface AccountRow {
  broker: BrokerName;
  buying_power: string;
  cash_balance: string;
  credentials_encrypted: Buffer;
  display_name: string;
  environment: Account["environment"];
  id: string;
  linked_at: Date;
}

function toAccount(row: AccountRow): Account {
  return {
    id: row.id as AccountId,
    broker: row.broker,
    environment: row.environment,
    display_name: row.display_name,
    cash_balance: row.cash_balance,
    buying_power: row.buying_power,
    linked_at: row.linked_at.toISOString(),
  };
}

export function createAccountsRepository(db: Database) {
  return {
    async list(): Promise<Account[]> {
      const rows = await db.query<AccountRow>("SELECT * FROM accounts ORDER BY linked_at DESC");
      return rows.map(toAccount);
    },

    async findById(id: AccountId): Promise<Account | null> {
      const [row] = await db.query<AccountRow>("SELECT * FROM accounts WHERE id = $1", [id]);
      return row ? toAccount(row) : null;
    },

    async create(input: {
      id: AccountId;
      broker: BrokerName;
      environment: Account["environment"];
      displayName: string;
      cashBalance: string;
      buyingPower: string;
      credentialsEncrypted: Buffer;
    }): Promise<Account> {
      const [row] = await db.query<AccountRow>(
        `INSERT INTO accounts (id, broker, environment, display_name, cash_balance, buying_power, credentials_encrypted)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          input.id,
          input.broker,
          input.environment,
          input.displayName,
          input.cashBalance,
          input.buyingPower,
          input.credentialsEncrypted,
        ]
      );
      if (!row) {
        throw new Error("insert returned no row");
      }
      return toAccount(row);
    },

    async delete(id: AccountId): Promise<boolean> {
      const rows = await db.query<{ id: string }>(
        "DELETE FROM accounts WHERE id = $1 RETURNING id",
        [id]
      );
      return rows.length > 0;
    },
  };
}

export type AccountsRepository = ReturnType<typeof createAccountsRepository>;
