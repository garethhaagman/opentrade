import { Global, Module } from "@nestjs/common";
import { databaseProvider } from "./database.providers.js";

/**
 * Global so every resource module can inject DATABASE without each one
 * importing this module explicitly. The single Database instance for the
 * whole process; no domain module constructs its own.
 */
@Global()
@Module({
  providers: [databaseProvider],
  exports: [databaseProvider],
})
export class DatabaseModule {}
