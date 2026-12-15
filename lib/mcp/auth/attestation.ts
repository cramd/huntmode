import { SignJWT, importPKCS8 } from "jose";
import { randomUUID } from "node:crypto";
import {
  getAttestationAudience,
  getAttestationIssuer,
} from "@/lib/mcp/config";

let signingKey: CryptoKey | null = null;

async function getSigningKey(): Promise<CryptoKey> {
  if (signingKey) return signingKey;
  const pem = process.env.MCP_ATTESTATION_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!pem?.trim()) {
    throw new Error("MCP_ATTESTATION_PRIVATE_KEY is not configured");
  }
  signingKey = await importPKCS8(pem, "RS256");
  return signingKey;
}

export async function mintMcpAttestationJwt(input: {
  firebaseUid: string;
  email: string;
}): Promise<string> {
  const key = await getSigningKey();
  const kid = process.env.MCP_ATTESTATION_KID?.trim() || "huntmode-mcp-1";
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    email: input.email.trim().toLowerCase(),
  })
    .setProtectedHeader({ alg: "RS256", kid })
    .setIssuer(getAttestationIssuer())
    .setAudience(getAttestationAudience())
    .setSubject(input.firebaseUid)
    .setJti(randomUUID())
    .setIssuedAt(now)
    .setExpirationTime(now + 120)
    .sign(key);
}