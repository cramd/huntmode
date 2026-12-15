export type VerifiedMcpToken = {
  rawToken: string;
  firebaseUid: string;
  scopes: string[];
  expiresAt?: number;
  tokenId?: string;
  stytchUserId?: string;
};

export type AuthPort = {
  verifyAccessToken(bearerToken: string): Promise<VerifiedMcpToken | null>;
};