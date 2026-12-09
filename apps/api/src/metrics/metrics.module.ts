import { Module } from "@nestjs/common";
import { createOrdersRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { MetricsController } from "./metrics.controller.js";
import { MetricsService } from "./metrics.service.js";
import { METRICS_ORDERS_REPOSITORY } from "./metrics.tokens.js";

@Module({
  controllers: [MetricsController],
  providers: [
    MetricsService,
    {
      provide: METRICS_ORDERS_REPOSITORY,
      useFactory: (db: Database) => createOrdersRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [MetricsService],
})
export class MetricsModule {}
