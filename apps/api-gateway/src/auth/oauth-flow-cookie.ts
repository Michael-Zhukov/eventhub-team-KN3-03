import type { GoogleFlowState } from "./google-oauth";

export const OAUTH_FLOW_COOKIE_NAME = "oauthFlow";

export const OAUTH_FLOW_COOKIE_PATH = "/auth";

type SetCookieResponse = {
  cookie: (name: string, value: string, options: Record<string, unknown>) => void;
  clearCookie: (name: string, options: { path: string }) => void;
};

type CookieRequest = {
  cookies?: Record<string, string>;
};

export function setOAuthFlowCookie(res: SetCookieResponse, state: GoogleFlowState): void {
  res.cookie(OAUTH_FLOW_COOKIE_NAME, JSON.stringify(state), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: OAUTH_FLOW_COOKIE_PATH,
    maxAge: 10 * 60 * 1000,
  });
}

export function readOAuthFlow(req: CookieRequest): GoogleFlowState | null {
  const raw = req.cookies?.[OAUTH_FLOW_COOKIE_NAME];

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as GoogleFlowState;

    if (!parsed || typeof parsed.state !== "string") {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function clearOAuthFlowCookie(res: SetCookieResponse): void {
  res.clearCookie(OAUTH_FLOW_COOKIE_NAME, { path: OAUTH_FLOW_COOKIE_PATH });
}
