import { Module } from "@nestjs/common";
import { createStrategiesRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { StrategiesController } from "./strategies.controller.js";
import { StrategiesService } from "./strategies.service.js";
import { STRATEGIES_REPOSITORY } from "./strategies.tokens.js";

@Module({
  controllers: [StrategiesController],
  providers: [
    StrategiesService,
    {
      provide: STRATEGIES_REPOSITORY,
      useFactory: (db: Database) => createStrategiesRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [StrategiesService],
})
export class StrategiesModule {}
