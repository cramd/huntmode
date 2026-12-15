import { adminDb } from "@/lib/firebase-admin";
import { MCP_RATE_LIMIT_PER_MINUTE } from "@/lib/mcp/constants";

function minuteKey(date = new Date()): string {
  const d = new Date(date);
  d.setUTCSeconds(0, 0);
  return d.toISOString();
}

export async function checkMcpRateLimit(uid: string): Promise<boolean> {
  const windowKey = minuteKey();
  const docRef = adminDb
    .collection("users")
    .doc(uid)
    .collection("mcpRateLimit")
    .doc("current");

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const data = snap.data();
    const currentWindow =
      typeof data?.windowKey === "string" ? data.windowKey : "";
    const count =
      currentWindow === windowKey && typeof data?.count === "number"
        ? data.count
        : 0;
    if (count >= MCP_RATE_LIMIT_PER_MINUTE) return false;
    tx.set(
      docRef,
      { windowKey, count: count + 1, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return true;
  });
}