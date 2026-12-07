import { Module } from "@nestjs/common";
import { createBacktestsRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { DeploymentsModule } from "../deployments/deployments.module.js";
import { BacktestsController } from "./backtests.controller.js";
import { BacktestsService } from "./backtests.service.js";
import { BACKTESTS_REPOSITORY } from "./backtests.tokens.js";

@Module({
  imports: [DeploymentsModule],
  controllers: [BacktestsController],
  providers: [
    BacktestsService,
    {
      provide: BACKTESTS_REPOSITORY,
      useFactory: (db: Database) => createBacktestsRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [BacktestsService],
})
export class BacktestsModule {}
