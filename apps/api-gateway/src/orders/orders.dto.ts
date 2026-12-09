import {
  createOrderBody,
  orderIdParam,
} from "@eventhub/contracts";

import { createZodDto } from "../common/validation/zod-dto";

export class CreateOrderDto extends createZodDto(createOrderBody) {}

export class OrderIdParamDto extends createZodDto(orderIdParam) {}
