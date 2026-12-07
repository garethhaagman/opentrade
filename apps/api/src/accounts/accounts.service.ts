import { Injectable } from "@nestjs/common";
import type { Account, AccountId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";

/** Mocked in-memory store; real implementation encrypts credentials at rest, never returns them. */
@Injectable()
export class AccountsService {
  private readonly accounts = new Map<string, Account>();

  async list(): Promise<Account[]> {
    return [...this.accounts.values()];
  }

  async link(input: {
    broker: Account["broker"];
    environment: Account["environment"];
  }): Promise<Account> {
    const id = `acct_${crypto.randomUUID().replace(/-/gu, "")}` as AccountId;
    const account: Account = {
      id,
      broker: input.broker,
      environment: input.environment,
      display_name: `${input.broker} (${input.environment})`,
      cash_balance: "100000.00",
      buying_power: "100000.00",
      linked_at: new Date().toISOString(),
    };
    this.accounts.set(id, account);
    return account;
  }

  async unlink(id: AccountId): Promise<void> {
    if (!this.accounts.delete(id)) {
      throw new ResourceNotFoundException(`No account found with id ${id}.`);
    }
  }
}
