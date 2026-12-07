import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";
import type { ObjectStore } from "./objectStore.js";

export interface ArcticDbServiceArgs {
  environment: string;
  objectStore: ObjectStore;
  runtime: Runtime;
}

/**
 * Time-series market data store, backed by the self-hosted object store.
 * See plan/data/arcticdb-schema.md.
 */
export class ArcticDbService extends pulumi.ComponentResource {
  readonly uri: pulumi.Output<string>;

  constructor(name: string, args: ArcticDbServiceArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:ArcticDbService", name, {}, opts);

    this.uri = pulumi.interpolate`s3://${args.objectStore.endpoint}:${args.objectStore.bucket}-arctic`;

    this.registerOutputs({ uri: this.uri });
  }
}
