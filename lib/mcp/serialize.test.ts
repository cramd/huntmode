import { describe, expect, it } from "vitest";
import type { Application } from "@/lib/types";
import { listMoments } from "@/lib/milestones";
import { applicationDetail as appDetail, momentForMcp } from "@/lib/mcp/serialize";

const baseApp: Application = {
  id: "app1",
  uid: "u1",
  company: "Acme",
  role: "Engineer",
  jobUrl: "https://jobs.example.com/1",
  jobDescription: "Build things",
  status: "applied",
  appliedAt: "2025-01-01",
  createdAt: "2025-01-01",
  updatedAt: "2025-01-02",
  notes: "secret notes",
  generatedCV: "cv text",
  generatedCoverLetter: "cl text",
  resumeUsed: "res1",
  milestones: [{ stage: "applied", at: "2025-01-01", note: "private" }],
};

describe("serialize", () => {
  it("omits notes from application detail", () => {
    const detail = appDetail(baseApp);
    expect(detail).not.toHaveProperty("notes");
    expect((detail.milestones as { note?: string }[])[0]).not.toHaveProperty(
      "note"
    );
  });

  it("application detail never exposes notes or ai key field names", () => {
    const detail = appDetail(baseApp);
    const json = JSON.stringify(detail);
    expect(detail).not.toHaveProperty("notes");
    expect(detail).not.toHaveProperty("aiApiKey");
    expect(json).not.toContain("secret notes");
  });

  it("momentForMcp strips private notes", () => {
    const moments = listMoments([baseApp]);
    const pub = momentForMcp(moments[0]);
    expect(pub).not.toHaveProperty("note");
    expect(moments[0].note).toBe("private");
  });
});