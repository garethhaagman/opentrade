import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface RedisArgs {
  environment: string;
  networkId: pulumi.Input<string>;
  runtime: Runtime;
}

/**
 * Cache + pub/sub fan-out for SSE events. No persistent volume: everything
 * stored here (session cache, rate limits, idempotency keys, realtime
 * fan-out) is reconstructible or has its durable copy elsewhere (idempotency
 * keys are also in Postgres). See plan/system_architecture/overview.md.
 */
export class Redis extends pulumi.ComponentResource {
  readonly url: pulumi.Output<string>;

  constructor(name: string, args: RedisArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:Redis", name, {}, opts);

    this.url =
      args.runtime === "compose"
        ? pulumi.output("redis://redis:6379")
        : pulumi.output(`redis://opentrade-redis.${args.environment}.svc:6379`);

    this.registerOutputs({ url: this.url });
  }
}
