import "reflect-metadata";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import * as YAML from "yaml";
import { AppModule } from "../src/app.module.js";

/**
 * Generates plan/standards/api/openapi.yaml from the real controllers'
 * @nestjs/swagger decorators. Never hand-edit the output. See
 * plan/standards/api/README.md and the api-design skill.
 *
 *   bun run openapi:export
 */
async function main(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });

  const config = new DocumentBuilder()
    .setTitle("OpenTrade API")
    .setDescription(
      "Owner-facing HTTP + SSE contract: strategies, backtests, deployments, orders, accounts, datasets, api keys."
    )
    .setVersion("1.0")
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  const outPath = path.resolve(import.meta.dirname, "../../../plan/standards/api/openapi.yaml");
  writeFileSync(outPath, YAML.stringify(document), "utf-8");
  console.log(`wrote ${outPath}`);

  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
