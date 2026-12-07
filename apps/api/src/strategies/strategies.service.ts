import { Inject, Injectable } from "@nestjs/common";
import type { StrategiesRepository } from "@opentrade/db";
import type { Strategy, StrategyId } from "@opentrade/types";
import { ResourceNotFoundException } from "../common/errors/api-exception.js";
import { STRATEGIES_REPOSITORY } from "./strategies.tokens.js";

/**
 * Business logic only: no Nest/HTTP imports, no raw DB session use. Testable
 * without a client. See plan/standards/fastapi-service-structure.md's
 * routes -> service -> repository split, applied to the TS side too.
 */
@Injectable()
export class StrategiesService {
  constructor(@Inject(STRATEGIES_REPOSITORY) private readonly repository: StrategiesRepository) {}

  async list(page: number, perPage: number): Promise<{ items: Strategy[]; total: number }> {
    return this.repository.list({ page, perPage });
  }

  async getById(id: StrategyId): Promise<Strategy> {
    const strategy = await this.repository.findById(id);
    if (!strategy) {
      throw new ResourceNotFoundException(`No strategy found with id ${id}.`);
    }
    return strategy;
  }

  async create(input: {
    name: string;
    description: string | null;
    entryPoint: string;
    parameters: Record<string, unknown>;
  }): Promise<Strategy> {
    const id = `strat_${crypto.randomUUID().replace(/-/gu, "")}` as StrategyId;
    return this.repository.create({ id, ...input });
  }
}
