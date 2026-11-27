import { createHash, randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";

import { OAuthStateMismatch } from "../common/problem/domain-errors";

export interface GoogleClaims {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  nonce?: string;
}

export interface GoogleFlowState {
  state: string; // захист від login CSRF
  verifier: string; // PKCE: секрет, що лишається в нас
  nonce: string; // захист від повторного використання id_token
  challenge: string; // base64url(sha256(verifier))
}

export function generateFlowState(): GoogleFlowState {
  const verifier = randomBytes(32).toString("base64url");

  return {
    state: randomBytes(32).toString("base64url"),
    verifier,
    nonce: randomBytes(32).toString("base64url"),
    challenge: createHash("sha256").update(verifier).digest("base64url"),
  };
}

export function startGoogleAuthorizationUrl(flow: GoogleFlowState): string {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    throw new Error("GOOGLE_CLIENT_ID/GOOGLE_REDIRECT_URI are missing");
  }

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: flow.challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  return url.toString();
}

export class GoogleOAuth {
  private client: OAuth2Client | null = null;

  private getClient(): OAuth2Client {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } =
      process.env;

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
      throw new Error(
        "GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET/GOOGLE_REDIRECT_URI are missing",
      );
    }

    if (!this.client) {
      this.client = new OAuth2Client({
        clientId: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        redirectUri: GOOGLE_REDIRECT_URI,
      });
    }

    return this.client;
  }

  async exchangeCode(code: string, verifier: string): Promise<GoogleClaims> {
    const client = this.getClient();

    const { tokens } = await client.getToken({
      code,
      codeVerifier: verifier,
    });

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token ?? "",
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const claims = ticket.getPayload();

    if (!claims || typeof claims.sub !== "string" || claims.sub === "") {
      throw new OAuthStateMismatch();
    }

    return claims as GoogleClaims;
  }
}
