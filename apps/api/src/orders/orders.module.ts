import { Module } from "@nestjs/common";
import { createOrdersRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";
import { ORDERS_REPOSITORY } from "./orders.tokens.js";

@Module({
  controllers: [OrdersController],
  providers: [
    OrdersService,
    {
      provide: ORDERS_REPOSITORY,
      useFactory: (db: Database) => createOrdersRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
