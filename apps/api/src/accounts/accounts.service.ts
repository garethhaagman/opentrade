import { Inject, Injectable } from "@nestjs/common";
import type { BrokerAdapter } from "@opentrade/brokers";
import { type AccountsRepository, encryptCredentials } from "@opentrade/db";
import type { Account, AccountId } from "@opentrade/types";
import { BROKER_ADAPTER } from "../brokers/brokers.tokens.js";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";
import { ACCOUNTS_REPOSITORY } from "./accounts.tokens.js";

/** Credentials are encrypted at rest (AES-256-GCM) and never returned by any read path. */
@Injectable()
export class AccountsService {
  constructor(
    @Inject(ACCOUNTS_REPOSITORY) private readonly repository: AccountsRepository,
    @Inject(BROKER_ADAPTER) private readonly broker: BrokerAdapter
  ) {}

  async list(): Promise<Account[]> {
    return this.repository.list();
  }

  async link(input: {
    broker: Account["broker"];
    environment: Account["environment"];
    credentials: Record<string, string>;
  }): Promise<Account> {
    const id = `acct_${crypto.randomUUID().replace(/-/gu, "")}` as AccountId;
    const balance = await this.broker.getAccountBalance();
    const encryptionKey = process.env.ACCOUNT_CREDENTIALS_ENCRYPTION_KEY ?? "";

    return this.repository.create({
      id,
      broker: input.broker,
      environment: input.environment,
      displayName: `${input.broker} (${input.environment})`,
      cashBalance: balance.cashBalance,
      buyingPower: balance.buyingPower,
      credentialsEncrypted: encryptCredentials(input.credentials, encryptionKey),
    });
  }

  async unlink(id: AccountId): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException(`No account found with id ${id}.`);
    }
  }
}
