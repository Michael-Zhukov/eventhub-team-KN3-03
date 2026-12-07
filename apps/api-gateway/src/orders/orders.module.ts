import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { PrismaService } from "../prisma.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { OrdersRepository } from "./orders.repository";
import { ExpiredHoldsSweeper } from "./expired-holds.sweeper";

@Module({
  imports: [JwtModule.register({})],
  controllers: [OrdersController],
  providers: [
    PrismaService,
    JwtAuthGuard,
    OrdersRepository,
    OrdersService,
    ExpiredHoldsSweeper,
  ],
  exports: [OrdersRepository, OrdersService],
})
export class OrdersModule {}
