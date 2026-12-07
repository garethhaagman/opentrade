import { Module } from "@nestjs/common";
import { createDatasetsRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { DatasetsController } from "./datasets.controller.js";
import { DatasetsService } from "./datasets.service.js";
import { DATASETS_REPOSITORY } from "./datasets.tokens.js";

@Module({
  controllers: [DatasetsController],
  providers: [
    DatasetsService,
    {
      provide: DATASETS_REPOSITORY,
      useFactory: (db: Database) => createDatasetsRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [DatasetsService],
})
export class DatasetsModule {}
