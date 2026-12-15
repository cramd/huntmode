"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  getApplications,
  getUserProfile,
  updateApplication,
} from "@/lib/db";
import type { Application, ApplicationMilestone, UserProfile } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  listMoments,
  getMilestoneTitle,
  getMilestoneBody,
  updateMilestoneNote,
  confettiEnabled,
  type MomentListItem,
  type MilestoneStage,
} from "@/lib/milestones";
import { TipCelebrationDialog } from "@/components/TipCelebrationDialog";
import type { TipMilestoneStatus } from "@/lib/tipping";
import { toast } from "sonner";

function stageToDialogStatus(
  stage: MilestoneStage
): TipMilestoneStatus | "accepted" | null {
  if (stage === "accepted") return "accepted";
  if (
    stage === "phone_screen" ||
    stage === "interview" ||
    stage === "offer"
  ) {
    return stage;
  }
  return null;
}

export default function MomentsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);
  const [replayItem, setReplayItem] = useState<MomentListItem | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteKey, setSavingNoteKey] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([getApplications(user.uid), getUserProfile(user.uid)]).then(
      ([apps, prof]) => {
        setApplications(apps);
        setProfile(prof);
        setLoading(false);
      }
    );
  }, [user]);

  const moments = useMemo(() => listMoments(applications), [applications]);

  const momentKey = (item: MomentListItem) =>
    `${item.applicationId}:${item.stage}:${item.at}`;

  const handleCelebrateAgain = (item: MomentListItem) => {
    const dialogStatus = stageToDialogStatus(item.stage);
    if (!dialogStatus) return;
    setReplayItem(item);
    setReplayOpen(true);
  };

  const handleSaveNote = async (item: MomentListItem) => {
    if (!user || item.legacy) {
      toast.message(
        "Notes are saved for milestones recorded after this update. Change stage once to capture this moment."
      );
      return;
    }
    const key = momentKey(item);
    const note = noteDrafts[key] ?? item.note ?? "";
    setSavingNoteKey(key);
    try {
      const app = applications.find((a) => a.id === item.applicationId);
      if (!app) return;
      const milestones: ApplicationMilestone[] = updateMilestoneNote(
        app.milestones ?? [],
        item.stage,
        item.at,
        note
      );
      await updateApplication(user.uid, app.id, { milestones });
      setApplications((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, milestones } : a))
      );
      toast.success("Saved");
    } catch {
      toast.error("Could not save note");
    } finally {
      setSavingNoteKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <div className="border-b border-white/5 pb-5">
        <h1 className="text-2xl font-black text-white tracking-tight">Moments</h1>
        <p className="text-xs text-slate-400 mt-1 font-medium max-w-lg">
          Private milestones from your search — revisit them whenever you need a
          reminder of how far you&apos;ve come.
        </p>
      </div>

      {moments.length === 0 ? (
        <Card className="bg-slate-900/40 border-white/5">
          <CardContent className="p-6 text-sm text-slate-400">
            When you move an application forward, meaningful steps will appear
            here.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {moments.map((item) => {
            const key = momentKey(item);
            const title = getMilestoneTitle(item.stage);
            const body = getMilestoneBody(item.stage, item.company, item.role);
            const dateLabel = (() => {
              try {
                return format(parseISO(item.at), "MMM d, yyyy");
              } catch {
                return item.at;
              }
            })();
            const canReplay = stageToDialogStatus(item.stage) !== null;

            return (
              <li key={key}>
                <Card className="bg-slate-900/40 border-white/5">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300/80">
                          {dateLabel}
                          {item.legacy ? " · recorded from current stage" : ""}
                        </p>
                        <p className="text-sm font-bold text-white mt-0.5">
                          {title}
                        </p>
                        <p className="text-xs text-indigo-300/90 font-semibold">
                          {item.role} · {item.company}
                        </p>
                        <p className="text-sm text-slate-400 mt-2">{body}</p>
                      </div>
                      {canReplay && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-white/10 shrink-0"
                          onClick={() => handleCelebrateAgain(item)}
                        >
                          <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                          Celebrate again
                        </Button>
                      )}
                    </div>

                    {!item.legacy && (
                      <div className="space-y-2 border-t border-white/5 pt-3">
                        <Label
                          htmlFor={`note-${key}`}
                          className="text-xs text-slate-500"
                        >
                          What do you want to remember? (optional, private)
                        </Label>
                        <Textarea
                          id={`note-${key}`}
                          value={noteDrafts[key] ?? item.note ?? ""}
                          onChange={(e) =>
                            setNoteDrafts((d) => ({
                              ...d,
                              [key]: e.target.value,
                            }))
                          }
                          rows={2}
                          className="bg-slate-950/50 border-white/10 text-sm resize-none"
                          placeholder="Only you can see this."
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={savingNoteKey === key}
                          onClick={() => handleSaveNote(item)}
                          className="text-xs"
                        >
                          Save note
                        </Button>
                      </div>
                    )}

                    <Link
                      href={`/applications/${item.applicationId}`}
                      className="text-xs text-indigo-400 hover:text-indigo-300"
                    >
                      Open application
                    </Link>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <TipCelebrationDialog
        open={replayOpen}
        status={
          replayItem ? stageToDialogStatus(replayItem.stage) : null
        }
        variant={
          replayItem?.stage === "accepted" ? "accepted" : "milestone"
        }
        company={replayItem?.company}
        role={replayItem?.role}
        replay
        showConfetti={confettiEnabled(profile)}
        onOpenChange={(open) => {
          setReplayOpen(open);
          if (!open) setReplayItem(null);
        }}
      />
    </div>
  );
}