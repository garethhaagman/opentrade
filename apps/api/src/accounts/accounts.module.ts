import { Module } from "@nestjs/common";
import { createAccountsRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { AccountsController } from "./accounts.controller.js";
import { AccountsService } from "./accounts.service.js";
import { ACCOUNTS_REPOSITORY } from "./accounts.tokens.js";

@Module({
  controllers: [AccountsController],
  providers: [
    AccountsService,
    {
      provide: ACCOUNTS_REPOSITORY,
      useFactory: (db: Database) => createAccountsRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [AccountsService],
})
export class AccountsModule {}
