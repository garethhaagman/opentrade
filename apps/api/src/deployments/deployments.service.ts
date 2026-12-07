import { Injectable } from "@nestjs/common";
import type { Deployment, DeploymentId } from "@opentrade/types";
import {
  ResourceConflictException,
  ResourceNotFoundException,
} from "../common/errors/api-exception.js";

/**
 * Mocked in-memory store. Real implementation persists to `deployments` and
 * writes a `deployment.paused`/`deployment.stopped` outbox event in the same
 * transaction as the status change (see plan/standards/api/events-and-streaming.md).
 */
@Injectable()
export class DeploymentsService {
  private readonly deployments = new Map<string, Deployment>();

  register(deployment: Deployment): void {
    this.deployments.set(deployment.id, deployment);
  }

  async list(environment?: Deployment["environment"]): Promise<Deployment[]> {
    const all = [...this.deployments.values()];
    return environment ? all.filter((d) => d.environment === environment) : all;
  }

  async getById(id: DeploymentId): Promise<Deployment> {
    const deployment = this.deployments.get(id);
    if (!deployment) {
      throw new ResourceNotFoundException(`No deployment found with id ${id}.`);
    }
    return deployment;
  }

  async pause(id: DeploymentId): Promise<Deployment> {
    const deployment = await this.getById(id);
    const updated: Deployment = {
      ...deployment,
      status: "paused",
      updated_at: new Date().toISOString(),
    };
    this.deployments.set(id, updated);
    return updated;
  }

  /**
   * Switches environment: sandbox -> live. Only reachable from the app's Live
   * mode, which requires its own step-up re-authentication; this endpoint
   * itself does not re-verify that, it trusts the owner-session guard having
   * already run. See plan/trading/live-vs-sandbox-mode.md.
   */
  async promoteToLive(id: DeploymentId): Promise<Deployment> {
    const deployment = await this.getById(id);
    if (deployment.environment === "live") {
      throw new ResourceConflictException(`Deployment ${id} is already live.`);
    }
    const updated: Deployment = {
      ...deployment,
      environment: "live",
      updated_at: new Date().toISOString(),
    };
    this.deployments.set(id, updated);
    return updated;
  }

  async liquidate(id: DeploymentId): Promise<Deployment> {
    const deployment = await this.getById(id);
    const updated: Deployment = {
      ...deployment,
      status: "stopped",
      updated_at: new Date().toISOString(),
    };
    this.deployments.set(id, updated);
    return updated;
  }
}
