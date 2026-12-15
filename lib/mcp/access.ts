import { adminDb } from "@/lib/firebase-admin";
import type { AccessRequestStatus } from "@/lib/types";

export async function isHuntModeAccessApproved(uid: string): Promise<boolean> {
  const snap = await adminDb.collection("accessRequests").doc(uid).get();
  if (!snap.exists) return false;
  const status = snap.data()?.status as AccessRequestStatus | undefined;
  return status === "approved" || status === "pending";
}