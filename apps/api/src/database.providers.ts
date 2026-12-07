import type { Provider } from "@nestjs/common";
import { Database } from "@opentrade/db";

export const DATABASE = "DATABASE";

/** Single Database instance for the whole process; every repository factory injects it. */
export const databaseProvider: Provider = {
  provide: DATABASE,
  useFactory: () => new Database(process.env.DATABASE_URL ?? ""),
};
