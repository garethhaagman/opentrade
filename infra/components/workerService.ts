import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface WorkerServiceArgs {
  databaseUrl: pulumi.Input<string>;
  environment: string;
  imageTag: pulumi.Input<string>;
  replicas?: number;
  runtime: Runtime;
  temporalHostPort: pulumi.Input<string>;
}

/**
 * TS job-orchestration container(s): claims lighter Postgres-backed jobs
 * directly, starts/signals Temporal workflows for everything heavier.
 * Horizontally scalable via `replicas`, no reverse-proxy/public ingress.
 * See plan/system_architecture/overview.md.
 */
export class WorkerService extends pulumi.ComponentResource {
  readonly replicaCount: number;

  constructor(name: string, args: WorkerServiceArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:WorkerService", name, {}, opts);

    this.replicaCount = args.replicas ?? 1;
    // Mocked: real provisioning branches on args.runtime the same way
    // ApiService does.

    this.registerOutputs({ replicaCount: this.replicaCount });
  }
}
