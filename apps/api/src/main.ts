import "reflect-metadata";
import "./instrumentation.js";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { createApp } from "./create-app.js";

async function bootstrap(): Promise<void> {
  const app = await createApp();

  const isDevMode = (process.env.NODE_ENV ?? "development") !== "production";
  if (isDevMode) {
    const config = new DocumentBuilder()
      .setTitle("OpenTrade API")
      .setDescription(
        "Owner-facing HTTP + SSE contract: strategies, backtests, deployments, orders, accounts, datasets, api keys."
      )
      .setVersion("1.0")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("docs", app, document);
  }

  const port = Number(process.env.API_PORT ?? 3000);
  await app.listen(port);
  console.log(`[api] listening on :${port}${isDevMode ? " (docs at /docs)" : ""}`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
