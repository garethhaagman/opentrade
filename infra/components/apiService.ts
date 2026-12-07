import * as pulumi from "@pulumi/pulumi";
import type { Runtime } from "./network.js";

export interface ApiServiceArgs {
  databaseUrl: pulumi.Input<string>;
  domain?: string;
  environment: string;
  imageTag: pulumi.Input<string>;
  redisUrl: pulumi.Input<string>;
  runtime: Runtime;
}

/**
 * apps/api container + reverse proxy + TLS termination. The only publicly
 * exposed TS service besides web. See plan/infra/docker-topology.md.
 */
export class ApiService extends pulumi.ComponentResource {
  readonly url: pulumi.Output<string>;

  constructor(name: string, args: ApiServiceArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:ApiService", name, {}, opts);

    // Mocked for scaffold purposes: the compose runtime relies on
    // docker-compose.yml's `api` service definition directly; this
    // component's job in staging/production is provisioning the container
    // (ECS/Fargate-equivalent task, or a Kubernetes Deployment under the
    // kubernetes runtime branch) plus the reverse-proxy/TLS config in front
    // of it, using `imageTag` built and pushed by CI.
    this.url = args.domain
      ? pulumi.output(`https://${args.domain}`)
      : pulumi.output("http://localhost:3000");

    this.registerOutputs({ url: this.url });
  }
}
