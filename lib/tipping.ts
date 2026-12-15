import type { ApplicationStatus } from "@/lib/types";
import { tippingUiEnabled } from "@/lib/edition";

/** Statuses that mean the hunt is heating up — celebrate + soft tip ask. */
export type TipMilestoneStatus = "phone_screen" | "interview" | "offer";

export const TIP_MILESTONE_STATUSES: TipMilestoneStatus[] = [
  "phone_screen",
  "interview",
  "offer",
];

export function isTipMilestoneStatus(
  status: ApplicationStatus
): status is TipMilestoneStatus {
  return (TIP_MILESTONE_STATUSES as ApplicationStatus[]).includes(status);
}

/**
 * External tip / “buy me a coffee” link.
 * Set NEXT_PUBLIC_TIP_URL in env (Buy Me a Coffee, Ko-fi, Stripe Payment Link, etc.).
 */
export function getTipUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_TIP_URL?.trim();
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isTippingEnabled(): boolean {
  return tippingUiEnabled() && Boolean(getTipUrl());
}

export type TipMilestoneCopy = {
  status: TipMilestoneStatus;
  eyebrow: string;
  title: string;
  body: string;
  tipAsk: string;
  confettiColors: string[];
};

export const TIP_MILESTONE_COPY: Record<TipMilestoneStatus, TipMilestoneCopy> = {
  phone_screen: {
    status: "phone_screen",
    eyebrow: "Phone screen",
    title: "You're getting warmer.",
    body: "",
    tipAsk:
      "If HuntMode helped you get here, a small tip helps keep hosting and development going.",
    confettiColors: ["#8b5cf6", "#a78bfa", "#c4b5fd", "#6366f1", "#fbbf24"],
  },
  interview: {
    status: "interview",
    eyebrow: "Interview",
    title: "They want to know more about you.",
    body: "",
    tipAsk:
      "If these tools made a difference, a thank-you tip supports HuntMode for the next hunter.",
    confettiColors: ["#f59e0b", "#fbbf24", "#fcd34d", "#6366f1", "#34d399"],
  },
  offer: {
    status: "offer",
    eyebrow: "Offer",
    title: "You have an offer.",
    body: "",
    tipAsk:
      "Grateful for the support along the way? A tip helps keep HuntMode available.",
    confettiColors: ["#10b981", "#34d399", "#6ee7b7", "#fbbf24", "#f472b6"],
  },
};

export const ACCEPTED_CONFETTI_COLORS = [
  "#10b981",
  "#34d399",
  "#6ee7b7",
  "#fbbf24",
  "#f472b6",
];

const STORAGE_PREFIX = "huntmode:tip";

function storageKey(suffix: string): string {
  return `${STORAGE_PREFIX}:${suffix}`;
}

function safeGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore quota / private mode
  }
}

/** Soft intro on dashboard after onboarding — show once until dismissed. */
export function shouldShowTipIntro(): boolean {
  return isTippingEnabled() && !safeGet(storageKey("intro-dismissed"));
}

export function dismissTipIntro(): void {
  safeSet(storageKey("intro-dismissed"), new Date().toISOString());
}

/**
 * Celebrate the first time a user reaches each milestone tier.
 * Offers always celebrate (rare + high emotion) unless celebrated in the last 7 days.
 * Works even when NEXT_PUBLIC_TIP_URL is unset — tip CTA is hidden separately.
 */
export function shouldCelebrateMilestone(status: TipMilestoneStatus): boolean {
  if (status === "offer") {
    const last = safeGet(storageKey("offer-celebrated-at"));
    if (!last) return true;
    const elapsed = Date.now() - Date.parse(last);
    return Number.isFinite(elapsed) && elapsed > 7 * 24 * 60 * 60 * 1000;
  }

  return !safeGet(storageKey(`milestone:${status}`));
}

export function markMilestoneCelebrated(status: TipMilestoneStatus): void {
  if (status === "offer") {
    safeSet(storageKey("offer-celebrated-at"), new Date().toISOString());
    return;
  }
  safeSet(storageKey(`milestone:${status}`), new Date().toISOString());
}

export function openTipUrl(source: string): void {
  const url = getTipUrl();
  if (!url) return;
  const withSource = (() => {
    try {
      const u = new URL(url);
      u.searchParams.set("utm_source", "huntmode");
      u.searchParams.set("utm_medium", "tip");
      u.searchParams.set("utm_campaign", source);
      return u.toString();
    } catch {
      return url;
    }
  })();
  window.open(withSource, "_blank", "noopener,noreferrer");
}
