import type {
  Application,
  ApplicationMilestone,
  ApplicationStatus,
  MilestoneStage,
  UserProfile,
} from "@/lib/types";
import type { TipMilestoneStatus } from "@/lib/tipping";

export type { ApplicationMilestone, MilestoneStage };

export const QUIET_ACK_COPY: Partial<Record<ApplicationStatus, string>> = {
  rejected:
    "That one didn't work out. The effort you put into it still counts.",
  withdrawn: "You decided this one wasn't the right fit.",
};

export const FIRST_APPLICATION_ACK = "You're back in the game.";

const CONVERSATION_STAGES: ApplicationStatus[] = [
  "phone_screen",
  "interview",
  "offer",
  "accepted",
];

export function statusToMilestoneStage(
  status: ApplicationStatus
): MilestoneStage | null {
  if (status === "applied") return "applied";
  if (status === "phone_screen") return "phone_screen";
  if (status === "interview") return "interview";
  if (status === "offer") return "offer";
  if (status === "accepted") return "accepted";
  return null;
}

export function hasMilestone(
  milestones: ApplicationMilestone[] | undefined,
  stage: MilestoneStage
): boolean {
  return (milestones ?? []).some((m) => m.stage === stage);
}

export function appendMilestone(
  milestones: ApplicationMilestone[] | undefined,
  stage: MilestoneStage,
  at = new Date().toISOString()
): ApplicationMilestone[] {
  if (hasMilestone(milestones, stage)) return milestones ?? [];
  return [...(milestones ?? []), { stage, at }];
}

export function celebrationsEnabled(profile: UserProfile | null | undefined): boolean {
  return profile?.celebrationsEnabled !== false;
}

export function confettiEnabled(profile: UserProfile | null | undefined): boolean {
  return profile?.confettiEnabled !== false;
}

export function getMilestoneTitle(stage: MilestoneStage): string {
  switch (stage) {
    case "applied":
      return "You're back in the game.";
    case "phone_screen":
      return "You're getting warmer.";
    case "interview":
      return "They want to know more about you.";
    case "offer":
      return "You have an offer.";
    case "accepted":
      return "You did it.";
    default:
      return "";
  }
}

export function getMilestoneEyebrow(stage: MilestoneStage): string {
  switch (stage) {
    case "phone_screen":
      return "Phone screen";
    case "interview":
      return "Interview";
    case "offer":
      return "Offer";
    case "accepted":
      return "Offer accepted";
    default:
      return "Progress";
  }
}

export function getMilestoneBody(
  stage: MilestoneStage,
  company?: string,
  role?: string
): string {
  const co = company?.trim() || "this company";
  const r = role?.trim() || "this role";
  switch (stage) {
    case "phone_screen":
      return `Someone at ${co} is willing to talk with you about ${r}.`;
    case "interview":
      return `${co} set aside time to learn more about you for ${r}.`;
    case "offer":
      return `${co} made you an offer for ${r}. That took real work on your part.`;
    case "accepted":
      return `You accepted the role at ${co}. We're glad we could be a small part of your journey.`;
    default:
      return "";
  }
}

export function isCelebrationStage(
  status: ApplicationStatus
): status is TipMilestoneStatus {
  return (
    status === "phone_screen" || status === "interview" || status === "offer"
  );
}

export interface JourneyStats {
  applicationsStarted: number;
  conversations: number;
  offers: number;
}

export function computeJourneyStats(applications: Application[]): JourneyStats {
  const started = applications.filter((a) => a.status !== "draft").length;
  const conversations = new Set(
    applications
      .filter((a) => CONVERSATION_STAGES.includes(a.status))
      .map((a) => a.company?.trim().toLowerCase())
      .filter(Boolean)
  ).size;
  const offers = applications.filter((a) =>
    ["offer", "accepted"].includes(a.status)
  ).length;
  return {
    applicationsStarted: started,
    conversations,
    offers,
  };
}

export interface ProgressFact {
  text: string;
}

export function buildProgressFacts(applications: Application[]): ProgressFact[] {
  const facts: ProgressFact[] = [];
  const started = applications.filter((a) => a.status !== "draft").length;
  if (started > 0) {
    facts.push({
      text:
        started === 1
          ? "You have taken one real step in your search."
          : `You have taken ${started} real steps in your search.`,
    });
  }
  const conversationCompanies = new Set(
    applications
      .filter((a) => CONVERSATION_STAGES.includes(a.status))
      .map((a) => a.company?.trim())
      .filter(Boolean)
  );
  const convoCount = conversationCompanies.size;
  if (convoCount > 0) {
    facts.push({
      text:
        convoCount === 1
          ? "You have had a conversation with one employer."
          : `You have had conversations with ${convoCount} employers.`,
    });
  }
  const offers = applications.filter((a) =>
    ["offer", "accepted"].includes(a.status)
  ).length;
  if (offers > 0) {
    facts.push({
      text:
        offers === 1
          ? "You have received an offer."
          : `You have received ${offers} offers.`,
    });
  }
  return facts.slice(0, 3);
}

export interface MomentListItem {
  applicationId: string;
  company: string;
  role: string;
  stage: MilestoneStage;
  at: string;
  note?: string;
  legacy?: boolean;
}

export function listMoments(applications: Application[]): MomentListItem[] {
  const items: MomentListItem[] = [];
  for (const app of applications) {
    const recorded = app.milestones ?? [];
    if (recorded.length > 0) {
      for (const m of recorded) {
        items.push({
          applicationId: app.id,
          company: app.company,
          role: app.role,
          stage: m.stage,
          at: m.at,
          note: m.note,
        });
      }
    } else {
      const stage = statusToMilestoneStage(app.status);
      if (
        stage &&
        ["phone_screen", "interview", "offer", "accepted"].includes(stage)
      ) {
        items.push({
          applicationId: app.id,
          company: app.company,
          role: app.role,
          stage,
          at: app.updatedAt,
          legacy: true,
        });
      }
    }
  }
  return items.sort(
    (a, b) => Date.parse(b.at || "0") - Date.parse(a.at || "0")
  );
}

export function updateMilestoneNote(
  milestones: ApplicationMilestone[],
  stage: MilestoneStage,
  at: string,
  note: string
): ApplicationMilestone[] {
  return milestones.map((m) =>
    m.stage === stage && m.at === at ? { ...m, note: note.trim() || undefined } : m
  );
}