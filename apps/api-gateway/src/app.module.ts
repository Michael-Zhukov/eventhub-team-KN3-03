import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { APP_FILTER } from "@nestjs/core";
import { LoggerModule } from "nestjs-pino";
import { ConfigModule } from "@nestjs/config";
import * as path from "path";

import { CatalogModule } from "./catalog/catalog.module";
import { HealthModule } from "./health/health.module";
import { AuthModule } from "./auth/auth.module";
import { OrdersModule } from "./orders/orders.module";
import { ProblemFilter } from "./common/problem/problem.filter";

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: path.resolve(process.cwd(), "apps/api-gateway", ".env"),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        genReqId: (req) => {
          const incomingId = req.headers["x-request-id"];

          if (typeof incomingId === "string" && incomingId.trim()) {
            return incomingId;
          }

          return crypto.randomUUID();
        },
        customReceivedMessage: (req, res) => {
          const requestId = (req as typeof req & { id: string }).id;

          res.setHeader("x-request-id", requestId);
          return `request ${requestId} ${req.method} ${req.url}`;
        },
        customProps: (req) => ({
          requestId: req.id,
        }),
        redact: {
          paths: [
            "req.headers.authorization",
            "req.headers.cookie",
          ],
          censor: "[REDACTED]",
        },
      },
    }),
    HealthModule,
    CatalogModule,
    AuthModule,
    OrdersModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: ProblemFilter,
    },
  ],
})
export class AppModule {}



