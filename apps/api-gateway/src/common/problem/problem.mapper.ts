import { HttpException } from "@nestjs/common";
import type { Problem } from "@eventhub/contracts";

import {
  AccountExistsWithPassword,
  SeatsUnavailable,
  OrderNotFound,
  OrderStateConflict,
  IdempotencyKeyReused,
  EventNotFound,
  GoogleCallbackFailed,
  InvalidCursor,
  OAuthEmailNotVerified,
  OAuthNotConfigured,
  OAuthStateMismatch,
  RequestValidationFailed,
} from "./domain-errors";

export interface ProblemBody extends Problem {
  instance?: string;
  errors?: RequestValidationFailed["issues"];
}

export function toProblem(err: unknown): ProblemBody {
  if (err instanceof SeatsUnavailable) {
    return {
      type: "/errors/seats-unavailable",
      title: "Місця вже зайняті",
      status: 409,
      detail: err.message,
      seatIds: err.seatIds,
    };
  }

  if (err instanceof OrderNotFound) {
    return {
      type: "/errors/not-found",
      title: "Замовлення не знайдено",
      status: 404,
      detail: err.message,
    };
  }

  if (err instanceof OrderStateConflict) {
    return {
      type: "/errors/order-state",
      title: "Неможливо змінити стан замовлення",
      status: 409,
      detail: err.message,
      current: err.current,
    };
  }

  if (err instanceof IdempotencyKeyReused) {
    return {
      type: "/errors/idempotency-key-reused",
      title: "Ключ ідемпотентності вже використано",
      status: 422,
      detail: err.message,
    };
  }

  if (err instanceof RequestValidationFailed) {
    return {
      type: "/errors/invalid-query",
      title: "Некоректний параметр запиту",
      status: 400,
      detail: err.issues
        .map((issue) => `${issue.field}: ${issue.message}`)
        .join("; "),
      errors: err.issues,
    };
  }

  if (err instanceof EventNotFound) {
    return {
      type: "/errors/not-found",
      title: "Подію не знайдено",
      status: 404,
      detail: err.message,
    };
  }

  if (err instanceof OAuthStateMismatch) {
    return {
      type: "/errors/oauth-state-mismatch",
      title: "Сесія входу недійсна",
      status: 401,
      detail: err.message,
    };
  }

  if (err instanceof OAuthNotConfigured) {
    return {
      type: "/errors/google-not-configured",
      title: "Вхід через Google не налаштовано",
      status: 409,
      detail: err.message,
    };
  }

  if (err instanceof OAuthEmailNotVerified) {
    return {
      type: "/errors/oauth-email-not-verified",
      title: "Google-акаунт не підтверджує пошту",
      status: 400,
      detail: err.message,
    };
  }

  if (err instanceof AccountExistsWithPassword) {
    return {
      type: "/errors/account-exists-with-password",
      title: "Пошту вже зареєстровано з паролем",
      status: 409,
      detail: err.message,
    };
  }

  if (err instanceof GoogleCallbackFailed) {
    return {
      type: "/errors/oauth-callback-failed",
      title: "Не вдалося входити через Google",
      status: 400,
      detail: err.message,
    };
  }

  if (err instanceof InvalidCursor) {
    return {
      type: "/errors/invalid-cursor",
      title: "Некоректний cursor",
      status: 400,
      detail: err.message,
    };
  }
  if (err instanceof HttpException) {
    const status = err.getStatus();
    const response = err.getResponse();

    return {
      type: "about:blank",
      title: err.name,
      status,
      detail:
        typeof response === "string"
          ? response
          : typeof response === "object" &&
              response !== null &&
              "message" in response
            ? String(response.message)
            : err.message,
    };
  }
  return {
    type: "about:blank",
    title: "Внутрішня помилка сервера",
    status: 500,
  };
}
