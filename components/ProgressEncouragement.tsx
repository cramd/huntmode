"use client";

import type { Application } from "@/lib/types";
import { buildProgressFacts } from "@/lib/milestones";

type ProgressEncouragementProps = {
  applications: Application[];
};

export function ProgressEncouragement({
  applications,
}: ProgressEncouragementProps) {
  const facts = buildProgressFacts(applications);
  if (facts.length === 0) return null;

  return (
    <div className="mt-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300/80 mb-1">
        Look how far you&apos;ve come
      </p>
      <ul className="space-y-0.5">
        {facts.map((f) => (
          <li key={f.text} className="text-xs text-slate-300 font-medium">
            {f.text}
          </li>
        ))}
      </ul>
    </div>
  );
}