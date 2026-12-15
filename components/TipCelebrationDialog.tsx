"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Heart, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AnalyticsEvents, captureEvent } from "@/lib/analytics";
import {
  TIP_MILESTONE_COPY,
  ACCEPTED_CONFETTI_COLORS,
  isTippingEnabled,
  openTipUrl,
  type TipMilestoneStatus,
} from "@/lib/tipping";
import {
  getMilestoneBody,
  getMilestoneEyebrow,
  getMilestoneTitle,
  type JourneyStats,
  type MilestoneStage,
} from "@/lib/milestones";

type CelebrationVariant = "milestone" | "accepted";

type TipCelebrationDialogProps = {
  open: boolean;
  status: TipMilestoneStatus | "accepted" | null;
  company?: string;
  role?: string;
  onOpenChange: (open: boolean) => void;
  replay?: boolean;
  showConfetti?: boolean;
  variant?: CelebrationVariant;
  journeyStats?: JourneyStats;
};

export function fireSparkleConfetti(colors: string[]) {
  const defaults = {
    colors,
    disableForReducedMotion: true,
  };

  confetti({
    ...defaults,
    particleCount: 70,
    spread: 68,
    origin: { y: 0.55 },
    startVelocity: 32,
  });

  window.setTimeout(() => {
    confetti({
      ...defaults,
      particleCount: 36,
      spread: 100,
      scalar: 0.85,
      origin: { y: 0.4, x: 0.3 },
    });
    confetti({
      ...defaults,
      particleCount: 36,
      spread: 100,
      scalar: 0.85,
      origin: { y: 0.4, x: 0.7 },
    });
  }, 180);
}

export function TipCelebrationDialog({
  open,
  status,
  company,
  role,
  onOpenChange,
  replay = false,
  showConfetti = true,
  variant = "milestone",
  journeyStats,
}: TipCelebrationDialogProps) {
  const celebratedForOpen = useRef(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const isAccepted = variant === "accepted" || status === "accepted";
  const milestoneStatus =
    status && status !== "accepted" ? status : null;
  const copy = milestoneStatus ? TIP_MILESTONE_COPY[milestoneStatus] : null;

  const colors =
    isAccepted && copy === null
      ? ACCEPTED_CONFETTI_COLORS
      : copy?.confettiColors ?? ACCEPTED_CONFETTI_COLORS;

  const eyebrow = isAccepted
    ? getMilestoneEyebrow("accepted")
    : copy?.eyebrow ?? "";
  const title = isAccepted
    ? getMilestoneTitle("accepted")
    : copy?.title ?? "";
  const body = isAccepted
    ? getMilestoneBody("accepted", company, role)
    : milestoneStatus
      ? getMilestoneBody(milestoneStatus as MilestoneStage, company, role)
      : "";

  useEffect(() => {
    if (!open) {
      celebratedForOpen.current = false;
      return;
    }
    if (!status || celebratedForOpen.current) return;
    celebratedForOpen.current = true;

    if (!replay && milestoneStatus) {
      captureEvent(AnalyticsEvents.TIP_MILESTONE_SHOWN, {
        status: milestoneStatus,
      });
    }

    if (showConfetti && !reduceMotion) {
      fireSparkleConfetti(colors);
    }
  }, [
    open,
    status,
    milestoneStatus,
    replay,
    showConfetti,
    reduceMotion,
    colors,
  ]);

  const handleClose = () => {
    if (milestoneStatus && !replay) {
      captureEvent(AnalyticsEvents.TIP_MILESTONE_DISMISSED, {
        status: milestoneStatus,
      });
    }
    onOpenChange(false);
  };

  const handleTip = () => {
    if (!milestoneStatus) return;
    captureEvent(AnalyticsEvents.TIP_CTA_CLICKED, {
      source: "milestone",
      status: milestoneStatus,
    });
    openTipUrl(`milestone_${milestoneStatus}`);
    onOpenChange(false);
  };

  if (!status) return null;

  const contextLine =
    company || role ? [role, company].filter(Boolean).join(" · ") : null;

  const journeyLines: string[] = [];
  if (isAccepted && journeyStats) {
    if (journeyStats.applicationsStarted > 0) {
      journeyLines.push(
        `${journeyStats.applicationsStarted} application${journeyStats.applicationsStarted === 1 ? "" : "s"} in your hunt.`
      );
    }
    if (journeyStats.conversations > 0) {
      journeyLines.push(
        `${journeyStats.conversations} employer${journeyStats.conversations === 1 ? "" : "s"} took time to talk with you.`
      );
    }
    if (journeyStats.offers > 0) {
      journeyLines.push(
        `${journeyStats.offers} offer${journeyStats.offers === 1 ? "" : "s"} along the way.`
      );
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (!next ? handleClose() : onOpenChange(next))}
    >
      <DialogContent
        className="sm:max-w-md overflow-hidden border-white/10 bg-slate-950/95 p-0 text-white shadow-2xl shadow-indigo-500/20"
        showCloseButton={false}
        aria-label={
          isAccepted ? "Offer accepted celebration" : "Milestone celebration"
        }
      >
        <div className="relative px-5 pt-6 pb-2">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-indigo-500/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-8 right-6 h-16 w-16 rounded-full bg-amber-400/15 blur-2xl animate-pulse"
          />

          <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-400/20 via-indigo-500/20 to-emerald-400/10 shadow-[0_0_28px_rgba(251,191,36,0.18)]">
            <Sparkles
              className={`h-7 w-7 text-amber-300 ${reduceMotion ? "" : "animate-[spin_6s_linear_infinite]"}`}
            />
          </div>

          <DialogHeader className="relative space-y-2 text-center sm:text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300/90">
              {eyebrow}
            </p>
            <DialogTitle className="text-xl font-black tracking-tight text-white sm:text-2xl">
              {title}
            </DialogTitle>
            {contextLine && (
              <p className="text-xs font-semibold text-indigo-300/90">
                {contextLine}
              </p>
            )}
            <DialogDescription className="text-sm leading-relaxed text-slate-300">
              {body}
            </DialogDescription>
            {journeyLines.length > 0 && (
              <ul className="mt-3 space-y-1 text-left text-sm text-slate-400">
                {journeyLines.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            )}
            {isAccepted && (
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Go enjoy your new adventure. Your history stays here if you need
                it again.
              </p>
            )}
          </DialogHeader>

          {!isAccepted && isTippingEnabled() && copy?.tipAsk && (
            <p className="relative mt-4 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-3 text-sm leading-relaxed text-slate-400">
              {copy.tipAsk}
            </p>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 gap-2 border-t border-white/5 bg-slate-900/60 p-4 sm:flex-col sm:space-x-0">
          <Button
            onClick={handleClose}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-5 text-sm font-bold text-white"
          >
            {isAccepted ? "Thank you" : "Continue"}
          </Button>
          {!isAccepted && isTippingEnabled() && (
            <Button
              variant="ghost"
              onClick={handleTip}
              className="w-full rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <Heart className="mr-2 h-4 w-4 fill-white/20" />
              Say thanks with a tip
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}