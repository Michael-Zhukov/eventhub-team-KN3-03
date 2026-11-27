export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class EventNotFound extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} не знайдено`);
  }
}

export class OAuthStateMismatch extends DomainError {
  constructor() {
    super("Стан входу через Google не збігається");
  }
}

export class OAuthNotConfigured extends DomainError {
  constructor() {
    super("Вхід через Google не налаштовано: заповніть GOOGLE_* у .env");
  }
}

export class OAuthEmailNotVerified extends DomainError {
  constructor() {
    super("Google-акаунт не підтверджує пошту");
  }
}

export class AccountExistsWithPassword extends DomainError {
  constructor() {
    super("Ця пошта вже зареєстрована з паролем");
  }
}

export class GoogleCallbackFailed extends DomainError {
  constructor() {
    super("Не вдалося входити через Google. Спробуйте ще раз");
  }
}

export function oauthErrorCode(err: unknown): string {
  if (err instanceof OAuthStateMismatch) return "oauth-state-mismatch";
  if (err instanceof OAuthEmailNotVerified) return "oauth-email-not-verified";
  if (err instanceof AccountExistsWithPassword) return "account-exists-with-password";
  if (err instanceof OAuthNotConfigured) return "google-not-configured";
  if (err instanceof GoogleCallbackFailed) return "oauth-callback-failed";
  return "oauth-callback-failed";
}

export class InvalidCursor extends DomainError {
  constructor(readonly cursor: string) {
    super(`Некоректний cursor: ${cursor}`);
  }
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export class RequestValidationFailed extends DomainError {
  constructor(readonly issues: ValidationIssue[]) {
    super("Помилка валідації запиту");
  }
}
