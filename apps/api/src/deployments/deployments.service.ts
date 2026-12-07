import { Inject, Injectable } from "@nestjs/common";
import type { DeploymentsRepository } from "@opentrade/db";
import type { Deployment, DeploymentId, StrategyId } from "@opentrade/types";
import {
  ResourceConflictException,
  ResourceNotFoundException,
} from "../common/errors/api-exception.js";
import { DEPLOYMENTS_REPOSITORY } from "./deployments.tokens.js";

/**
 * Real implementation persists to `deployments`; status-change outbox events
 * (deployment.paused / deployment.stopped, see
 * plan/standards/api/events-and-streaming.md) are the responsibility of the
 * outbox relay reading the `events` table, not this service directly.
 */
@Injectable()
export class DeploymentsService {
  constructor(@Inject(DEPLOYMENTS_REPOSITORY) private readonly repository: DeploymentsRepository) {}

  async create(input: {
    strategyId: StrategyId;
    environment: Deployment["environment"];
    brokerAccountId: string;
    currentEquity: string;
  }): Promise<Deployment> {
    const id = `dep_${crypto.randomUUID().replace(/-/gu, "")}` as DeploymentId;
    return this.repository.create({ id, ...input });
  }

  async list(environment?: Deployment["environment"]): Promise<Deployment[]> {
    return this.repository.list(environment);
  }

  async getById(id: DeploymentId): Promise<Deployment> {
    const deployment = await this.repository.findById(id);
    if (!deployment) {
      throw new ResourceNotFoundException(`No deployment found with id ${id}.`);
    }
    return deployment;
  }

  async pause(id: DeploymentId): Promise<Deployment> {
    const updated = await this.repository.updateStatus(id, "paused");
    if (!updated) {
      throw new ResourceNotFoundException(`No deployment found with id ${id}.`);
    }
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
    const updated = await this.repository.updateEnvironment(id, "live");
    if (!updated) {
      throw new ResourceNotFoundException(`No deployment found with id ${id}.`);
    }
    return updated;
  }

  async liquidate(id: DeploymentId): Promise<Deployment> {
    const updated = await this.repository.updateStatus(id, "stopped");
    if (!updated) {
      throw new ResourceNotFoundException(`No deployment found with id ${id}.`);
    }
    return updated;
  }
}
