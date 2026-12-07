import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface ObjectStoreArgs {
  environment: string;
  networkId: pulumi.Input<string>;
  runtime: Runtime;
  storageGb?: number;
}

/**
 * Self-hosted MinIO: raw/landing-zone data (satellite imagery, scraped
 * text/PDFs, model artifacts), ArcticDB's backing store, and Postgres/
 * ArcticDB backups. See plan/data/object-storage-layout.md.
 */
export class ObjectStore extends pulumi.ComponentResource {
  readonly endpoint: pulumi.Output<string>;
  readonly bucket: pulumi.Output<string>;

  constructor(name: string, args: ObjectStoreArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:ObjectStore", name, {}, opts);

    this.endpoint =
      args.runtime === "compose"
        ? pulumi.output("http://minio:9000")
        : pulumi.output(`http://opentrade-minio.${args.environment}.svc:9000`);
    this.bucket = pulumi.output(`opentrade-${args.environment}`);

    this.registerOutputs({ endpoint: this.endpoint, bucket: this.bucket });
  }
}
