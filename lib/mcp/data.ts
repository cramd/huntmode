import { adminDb } from "@/lib/firebase-admin";
import type {
  ActivityLog,
  Application,
  Goal,
  MasterResume,
  UserProfile,
} from "@/lib/types";

export async function adminGetApplications(uid: string): Promise<Application[]> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("applications")
    .orderBy("createdAt", "desc")
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Application));
}

export async function adminGetApplication(
  uid: string,
  id: string
): Promise<Application | null> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("applications")
    .doc(id)
    .get();
  if (!snap.exists) return null;
  return { id: snap.id, ...snap.data() } as Application;
}

export async function adminGetMasterResumes(uid: string): Promise<MasterResume[]> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("masterResumes")
    .orderBy("createdAt", "desc")
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as MasterResume));
}

export async function adminGetMasterResume(
  uid: string,
  id: string
): Promise<MasterResume | null> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("masterResumes")
    .doc(id)
    .get();
  if (!snap.exists) return null;
  return { id: snap.id, ...snap.data() } as MasterResume;
}

export async function adminGetGoals(uid: string): Promise<Goal[]> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("goals")
    .orderBy("createdAt", "asc")
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Goal));
}

export async function adminGetActivityLogs(uid: string): Promise<ActivityLog[]> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("activity")
    .orderBy("date", "desc")
    .limit(30)
    .get();
  return snap.docs.map((d) => d.data() as ActivityLog);
}

export async function adminGetUserProfile(
  uid: string
): Promise<UserProfile | null> {
  const snap = await adminDb
    .collection("users")
    .doc(uid)
    .collection("profile")
    .doc("data")
    .get();
  if (!snap.exists) return null;
  return snap.data() as UserProfile;
}