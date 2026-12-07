import { Module } from "@nestjs/common";
import { createDeploymentsRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { DeploymentsController } from "./deployments.controller.js";
import { DeploymentsService } from "./deployments.service.js";
import { DEPLOYMENTS_REPOSITORY } from "./deployments.tokens.js";

@Module({
  controllers: [DeploymentsController],
  providers: [
    DeploymentsService,
    {
      provide: DEPLOYMENTS_REPOSITORY,
      useFactory: (db: Database) => createDeploymentsRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [DeploymentsService],
})
export class DeploymentsModule {}
