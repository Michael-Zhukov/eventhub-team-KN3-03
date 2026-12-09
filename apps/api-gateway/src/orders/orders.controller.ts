import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";

import { idempotencyKey } from "@eventhub/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { OrdersService } from "./orders.service";
import { CreateOrderDto, OrderIdParamDto } from "./orders.dto";

type AuthRequest = {
  user: { sub: string };
};

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    @Inject(OrdersService)
    private readonly service: OrdersService,
  ) {}

  @Get()
  list(@Req() req: AuthRequest) {
    return this.service.list(req.user.sub);
  }

  @Post()
  @HttpCode(201)
  async create(
    @Req() req: AuthRequest,
    @Body() body: CreateOrderDto,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Res({ passthrough: true })
    response: { status(code: number): unknown },
  ) {
    let key: string | undefined;

    if (rawKey !== undefined) {
      const parsed = idempotencyKey.safeParse(rawKey);

      if (!parsed.success) {
        throw new BadRequestException("Некоректний заголовок Idempotency-Key");
      }

      key = parsed.data;
    }

    const result = await this.service.create(req.user.sub, body, key);

    response.status(result.replayed ? 200 : 201);

    return result.order;
  }

  @Get(":orderId")
  getOne(@Req() req: AuthRequest, @Param() params: OrderIdParamDto) {
    return this.service.getOne(params.orderId, req.user.sub);
  }

  @Post(":orderId/cancel")
  @HttpCode(200)
  cancel(@Req() req: AuthRequest, @Param() params: OrderIdParamDto) {
    return this.service.cancel(params.orderId, req.user.sub);
  }
}
