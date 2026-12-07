import * as pulumi from "@pulumi/pulumi";
import { ApiService } from "./components/apiService.js";
import { ArcticDbService } from "./components/arcticdbService.js";
import { Network, type Runtime } from "./components/network.js";
import { ObjectStore } from "./components/objectStore.js";
import { ObservabilityStack } from "./components/observabilityStack.js";
import { Postgres } from "./components/postgres.js";
import { PythonAppService } from "./components/pythonAppService.js";
import { Redis } from "./components/redis.js";
import { TemporalService } from "./components/temporalService.js";
import { WebService } from "./components/webService.js";
import { WorkerService } from "./components/workerService.js";

const config = new pulumi.Config("opentrade");
const runtime = (config.get("runtime") as Runtime | undefined) ?? "compose";
const environment = config.require("environment");
const domain = config.get("domain");
const imageTag = config.get("imageTag") ?? "local";

const network = new Network("main", { runtime, environment });

const postgres = new Postgres("main", {
  runtime,
  environment,
  networkId: network.internalNetworkId,
});
const redis = new Redis("main", { runtime, environment, networkId: network.internalNetworkId });
const objectStore = new ObjectStore("main", {
  runtime,
  environment,
  networkId: network.internalNetworkId,
});
const arcticdb = new ArcticDbService("main", { runtime, environment, objectStore });
const temporal = new TemporalService("main", { runtime, environment, postgres });

const internalServiceToken = config.requireSecret("internalServiceToken");

const quant = new PythonAppService("quant", {
  runtime,
  environment,
  app: "quant",
  imageTag,
  port: 8001,
  databaseUrl: postgres.connectionString,
  internalServiceToken,
  temporalHostPort: temporal.hostPort,
  runsTemporalWorker: true,
});

const api = new ApiService("main", {
  runtime,
  environment,
  imageTag,
  databaseUrl: postgres.connectionString,
  redisUrl: redis.url,
  ...(domain ? { domain } : {}),
});

const worker = new WorkerService("main", {
  runtime,
  environment,
  imageTag,
  databaseUrl: postgres.connectionString,
  temporalHostPort: temporal.hostPort,
});

const web = new WebService("main", {
  runtime,
  environment,
  imageTag,
  apiUrl: api.url,
  ...(domain ? { domain: `app.${domain}` } : {}),
});

const observability = new ObservabilityStack("main", {
  runtime,
  environment,
  enabled: config.getBoolean("observabilityEnabled") ?? false,
});

export const apiUrl = api.url;
export const webUrl = web.url;
export const arcticdbUri = arcticdb.uri;
export const grafanaUrl = observability.grafanaUrl;
export const workerReplicas = worker.replicaCount;
export const quantServiceUrl = quant.internalUrl;
