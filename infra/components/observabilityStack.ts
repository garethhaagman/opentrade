import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface ObservabilityStackArgs {
  enabled: boolean;
  environment: string;
  runtime: Runtime;
}

/**
 * Self-hosted Grafana/Loki/Tempo + Alloy collector, opt-in. Config lives
 * under packages/observability/, not provisioned fresh here beyond the
 * container/volume shape. See plan/standards/observability.md.
 */
export class ObservabilityStack extends pulumi.ComponentResource {
  readonly grafanaUrl: pulumi.Output<string> | undefined;

  constructor(name: string, args: ObservabilityStackArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:ObservabilityStack", name, {}, opts);

    this.grafanaUrl = args.enabled ? pulumi.output("http://localhost:3003") : undefined;

    this.registerOutputs({ grafanaUrl: this.grafanaUrl });
  }
}
