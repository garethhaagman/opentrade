import { Body, Controller, Get, Headers, Param, Post, UseInterceptors } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import type { DeploymentId, OrderId } from "@opentrade/types";
import { RequirePermission } from "../common/decorators/require-permission.decorator.js";
import { ValidationException } from "../common/errors/api-exception.js";
import { IdempotencyInterceptor } from "../common/interceptors/idempotency.interceptor.js";
import { type CreateOrderRequestDto, OrderDto } from "./dto/order.dto.js";
import { OrdersService } from "./orders.service.js";

/**
 * Idempotency-Key is mandatory here: a network timeout on order placement
 * must never become two live orders. See plan/standards/api/headers.md.
 */
@ApiTags("orders")
@Controller("v1")
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get("deployments/:deploymentId/orders")
  @RequirePermission("read", "Order")
  @ApiOperation({ summary: "List orders for a deployment, newest first (cursor-paginated)" })
  @ApiParam({ name: "deploymentId", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @ApiOkResponse({ type: [OrderDto] })
  async list(@Param("deploymentId") deploymentId: string): Promise<OrderDto[]> {
    return this.ordersService.listForDeployment(deploymentId as DeploymentId);
  }

  @Post("deployments/:deploymentId/orders")
  @RequirePermission("create", "Order")
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: "Place an order against a deployment" })
  @ApiParam({ name: "deploymentId", example: "dep_01jd5x2n0h5x0s4o9t6v8w1y3a" })
  @ApiHeader({
    name: "Idempotency-Key",
    required: true,
    description: "Required: see plan/standards/api/headers.md.",
  })
  @ApiCreatedResponse({ type: OrderDto })
  async create(
    @Param("deploymentId") deploymentId: string,
    @Body() body: CreateOrderRequestDto,
    @Headers("idempotency-key") idempotencyKey: string | undefined
  ): Promise<OrderDto> {
    if (!idempotencyKey) {
      // Mirrors api/headers.md: a missing Idempotency-Key on order placement is a validation error,
      // not a silently-accepted request.
      throw new ValidationException("Idempotency-Key header is required when placing an order.", [
        {
          field: "Idempotency-Key",
          code: "REQUIRED",
          message: "Idempotency-Key header is required.",
        },
      ]);
    }
    return this.ordersService.create(deploymentId as DeploymentId, {
      symbol: body.symbol,
      side: body.side,
      type: body.type,
      quantity: body.quantity,
      limitPrice: body.limit_price ?? null,
      clientOrderId: body.client_order_id,
    });
  }

  @Post("orders/:id/cancel")
  @RequirePermission("delete", "Order")
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: "Cancel an order" })
  @ApiParam({ name: "id", example: "ord_01jd5x4q2j7z2u6q1v8x0y3a5c" })
  @ApiOkResponse({ type: OrderDto })
  async cancel(@Param("id") id: string): Promise<OrderDto> {
    return this.ordersService.cancel(id as OrderId);
  }
}
