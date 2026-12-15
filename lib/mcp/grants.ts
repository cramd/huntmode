import { adminDb } from "@/lib/firebase-admin";

export async function isMcpGrantRevoked(
  uid: string,
  tokenId: string | undefined
): Promise<boolean> {
  if (!tokenId) return false;
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("mcpGrants")
    .doc(tokenId)
    .get();
  if (!snap.exists) return false;
  return snap.data()?.revoked === true;
}

export async function revokeMcpGrant(
  uid: string,
  connectedAppId: string,
  label?: string
): Promise<void> {
  await adminDb
    .collection("users")
    .doc(uid)
    .collection("mcpGrants")
    .doc(connectedAppId)
    .set({
      revoked: true,
      connectedAppId,
      label: label ?? "revoked",
      revokedAt: new Date().toISOString(),
    });
}