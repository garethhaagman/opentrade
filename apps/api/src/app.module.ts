import { type MiddlewareConsumer, Module, type NestModule } from "@nestjs/common";
import { AccountsModule } from "./accounts/accounts.module.js";
import { ApiKeysModule } from "./api-keys/api-keys.module.js";
import { BacktestsModule } from "./backtests/backtests.module.js";
import { BrokersModule } from "./brokers/brokers.module.js";
import { RateLimitMiddleware } from "./common/middleware/rate-limit.middleware.js";
import { RequestLoggingMiddleware } from "./common/middleware/request-logging.middleware.js";
import { DatabaseModule } from "./database.module.js";
import { DatasetsModule } from "./datasets/datasets.module.js";
import { DeploymentsModule } from "./deployments/deployments.module.js";
import { EventsModule } from "./events/events.module.js";
import { HealthModule } from "./health/health.module.js";
import { MetricsModule } from "./metrics/metrics.module.js";
import { OrdersModule } from "./orders/orders.module.js";
import { AbilityFactory } from "./permissions/ability.factory.js";
import { StrategiesModule } from "./strategies/strategies.module.js";
import { TradesModule } from "./trades/trades.module.js";

/**
 * Every domain router is mounted here, exactly once, and nowhere else. See
 * plan/standards/fastapi-service-structure.md's "Routers are composed once"
 * rule, applied the same way on the TS side.
 */
@Module({
  imports: [
    DatabaseModule,
    BrokersModule,
    HealthModule,
    StrategiesModule,
    BacktestsModule,
    DeploymentsModule,
    OrdersModule,
    TradesModule,
    MetricsModule,
    AccountsModule,
    DatasetsModule,
    ApiKeysModule,
    EventsModule,
  ],
  providers: [AbilityFactory],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggingMiddleware, RateLimitMiddleware).forRoutes("*");
  }
}
