import { Module } from "@nestjs/common";
import { createFillsRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { TradesController } from "./trades.controller.js";
import { TradesService } from "./trades.service.js";
import { FILLS_REPOSITORY } from "./trades.tokens.js";

@Module({
  controllers: [TradesController],
  providers: [
    TradesService,
    {
      provide: FILLS_REPOSITORY,
      useFactory: (db: Database) => createFillsRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [TradesService],
})
export class TradesModule {}
