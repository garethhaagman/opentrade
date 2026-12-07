import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface PostgresArgs {
  environment: string;
  networkId: pulumi.Input<string>;
  runtime: Runtime;
  storageGb?: number;
}

/**
 * Self-hosted Postgres instance + backup sidecar. System of record for
 * strategies/deployments/orders/fills/accounts/users, plus the job-queue
 * SKIP LOCKED tables. See plan/system_architecture/overview.md and
 * plan/infra/pulumi-layout.md.
 */
export class Postgres extends pulumi.ComponentResource {
  readonly connectionString: pulumi.Output<string>;

  constructor(name: string, args: PostgresArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:Postgres", name, {}, opts);

    if (args.runtime === "compose") {
      // Compose runtime: Postgres is provisioned as a container on the same
      // host docker-compose.yml already defines; this component's role in
      // dev is config/secrets only, not resource creation (Pulumi mostly
      // orchestrates staging/production VMs, not local Compose).
      this.connectionString = pulumi.output(
        `postgres://opentrade@postgres:5432/opentrade_${args.environment}`
      );
    } else {
      // Kubernetes runtime: would provision a StatefulSet + PVC here,
      // sized by args.storageGb, backed up to the self-hosted MinIO/S3-
      // compatible bucket on a schedule. Not yet built; see
      // plan/infra/pulumi-layout.md "Not yet built".
      this.connectionString = pulumi.output(
        `postgres://opentrade@opentrade-postgres.${args.environment}.svc:5432/opentrade`
      );
    }

    this.registerOutputs({ connectionString: this.connectionString });
  }
}
