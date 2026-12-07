import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";
import type { Postgres } from "./postgres.js";

export interface TemporalServiceArgs {
  environment: string;
  postgres: Postgres;
  runtime: Runtime;
}

/**
 * Self-hosted Temporal server, Postgres-backed persistence (same instance,
 * a distinct database/schema, not a second Postgres deployment). Durable
 * workflow engine for ETL runs, backtest runs, the AI background strategy
 * search loop, and LLM enrichment jobs. See plan/data/etl-pipeline-design.md.
 */
export class TemporalService extends pulumi.ComponentResource {
  readonly hostPort: pulumi.Output<string>;
  readonly namespace: pulumi.Output<string>;

  constructor(name: string, args: TemporalServiceArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:TemporalService", name, {}, opts);

    this.hostPort =
      args.runtime === "compose"
        ? pulumi.output("temporal:7233")
        : pulumi.output(`opentrade-temporal.${args.environment}.svc:7233`);
    this.namespace = pulumi.output(`opentrade-${args.environment}`);

    this.registerOutputs({ hostPort: this.hostPort, namespace: this.namespace });
  }
}
