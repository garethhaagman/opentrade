import { z } from "zod";

/**
 * Shared env schema for every TypeScript app (api, worker, web build-time vars).
 * Each app imports `loadEnv` with its own required-keys subset via `.pick()`/`.extend()`
 * rather than a second hand-maintained schema.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  MINIO_ENDPOINT: z.string(),
  MINIO_ROOT_USER: z.string(),
  MINIO_ROOT_PASSWORD: z.string(),
  MINIO_BUCKET: z.string().default("opentrade"),

  ARCTICDB_URI: z.string(),

  CLICKHOUSE_URL: z.string().url().optional(),

  TEMPORAL_HOST: z.string().default("localhost:7233"),
  TEMPORAL_NAMESPACE: z.string().default("opentrade-dev"),

  BETTER_AUTH_SECRET: z.string().min(16),
  BETTER_AUTH_URL: z.string().url(),

  ACCOUNT_CREDENTIALS_ENCRYPTION_KEY: z
    .string()
    .length(64, "must be a 32-byte key, hex-encoded (64 hex chars)"),

  API_PORT: z.coerce.number().int().positive().default(3000),

  QUANT_SERVICE_URL: z.string().url(),
  INTERNAL_SERVICE_TOKEN: z.string().min(8),

  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().optional().or(z.literal("")),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(source);
}
