import { Module } from "@nestjs/common";
import { createApiKeysRepository, type Database } from "@opentrade/db";
import { DATABASE } from "../database.providers.js";
import { ApiKeysController } from "./api-keys.controller.js";
import { ApiKeysService } from "./api-keys.service.js";
import { API_KEYS_REPOSITORY } from "./api-keys.tokens.js";

@Module({
  controllers: [ApiKeysController],
  providers: [
    ApiKeysService,
    {
      provide: API_KEYS_REPOSITORY,
      useFactory: (db: Database) => createApiKeysRepository(db),
      inject: [DATABASE],
    },
  ],
  exports: [ApiKeysService],
})
export class ApiKeysModule {}
