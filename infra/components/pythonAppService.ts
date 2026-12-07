import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export type PythonApp = "quant" | "strategies";

export interface PythonAppServiceArgs {
  app: PythonApp;
  databaseUrl: pulumi.Input<string>;
  environment: string;
  imageTag: pulumi.Input<string>;
  internalServiceToken: pulumi.Input<string>;
  port: number;
  runsTemporalWorker?: boolean;
  runtime: Runtime;
  temporalHostPort?: pulumi.Input<string>;
}

/**
 * Component for apps/quant: one FastAPI process (pipelines/datasets/backtests
 * routers) plus a Temporal worker process, internal-network-only, no public
 * ingress. apps/strategies has no container of its own (installed into
 * quant's and worker's images), so it never instantiates this component
 * directly. See plan/standards/fastapi-service-structure.md and
 * plan/infra/docker-topology.md "Image boundaries".
 */
export class PythonAppService extends pulumi.ComponentResource {
  readonly internalUrl: pulumi.Output<string>;

  constructor(name: string, args: PythonAppServiceArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:PythonAppService", name, {}, opts);

    this.internalUrl =
      args.runtime === "compose"
        ? pulumi.output(`http://${args.app}:${args.port}`)
        : pulumi.output(`http://opentrade-${args.app}.${args.environment}.svc:${args.port}`);

    if (args.runsTemporalWorker && !args.temporalHostPort) {
      throw new Error(
        `PythonAppService(${args.app}): runsTemporalWorker requires temporalHostPort`
      );
    }

    this.registerOutputs({ internalUrl: this.internalUrl });
  }
}
