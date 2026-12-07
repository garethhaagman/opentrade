import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface WebServiceArgs {
  apiUrl: pulumi.Input<string>;
  domain?: string;
  environment: string;
  imageTag: pulumi.Input<string>;
  runtime: Runtime;
}

/**
 * Static build served via a lightweight web server, behind the same reverse
 * proxy as api in production. See plan/infra/docker-topology.md.
 */
export class WebService extends pulumi.ComponentResource {
  readonly url: pulumi.Output<string>;

  constructor(name: string, args: WebServiceArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:WebService", name, {}, opts);

    this.url = args.domain
      ? pulumi.output(`https://${args.domain}`)
      : pulumi.output("http://localhost:5173");

    this.registerOutputs({ url: this.url });
  }
}
