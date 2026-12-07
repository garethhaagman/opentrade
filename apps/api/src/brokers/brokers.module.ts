import { Global, Module } from "@nestjs/common";
import { SandboxBrokerAdapter } from "@opentrade/brokers";
import { BROKER_ADAPTER } from "./brokers.tokens.js";

/**
 * Global, like DatabaseModule: every resource module that places/cancels
 * orders injects BROKER_ADAPTER rather than constructing an adapter itself.
 * Only one broker is wired up today (sandbox); swapping or adding a second
 * broker means changing this provider's useFactory, never OrdersService.
 */
@Global()
@Module({
  providers: [
    {
      provide: BROKER_ADAPTER,
      useFactory: () => new SandboxBrokerAdapter(),
    },
  ],
  exports: [BROKER_ADAPTER],
})
export class BrokersModule {}
