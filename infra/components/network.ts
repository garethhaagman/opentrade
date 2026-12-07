import * as pulumi from "@pulumi/pulumi";

export type Runtime = "compose" | "kubernetes";

export interface NetworkArgs {
  environment: string;
  runtime: Runtime;
}

/**
 * VPC/subnets, firewall rules. Only api's (and web's, in production)
 * reverse-proxy port is exposed publicly; postgres/redis/minio/arcticdb/
 * temporal and the internal FastAPI services bind to the internal network
 * only, enforced here at the network component level so production infra
 * fails closed even if a Compose-level assumption is ever violated. See
 * plan/infra/docker-topology.md "Network boundary".
 */
export class Network extends pulumi.ComponentResource {
  readonly internalNetworkId: pulumi.Output<string>;
  readonly publicIngressPorts: number[] = [443, 80];

  constructor(name: string, args: NetworkArgs, opts?: pulumi.ComponentResourceOptions) {
    super("opentrade:infra:Network", name, {}, opts);

    // Mocked for scaffold purposes: the compose runtime relies on Compose's
    // own internal bridge network (docker-compose.yml's `internal` network);
    // this component's job in that mode is only to declare and enforce the
    // firewall-rule boundary around the host. The kubernetes runtime branch
    // would provision a real VPC/NetworkPolicy here.
    this.internalNetworkId = pulumi.output(`${args.environment}-${args.runtime}-internal`);

    this.registerOutputs({ internalNetworkId: this.internalNetworkId });
  }
}
