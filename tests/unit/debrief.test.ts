import { describe, expect, it } from "vitest";
import { buildDebriefData, buildDebriefPrompt } from "../../src/lib/debrief";
import type { Project } from "../../src/types/project";

function project(): Project {
  const sc = (reviewerId: string, firmId: string, value: number, comment = "") => ({
    reviewerId, firmId, criterionId: "c1", value, comment, updatedAt: "",
  });
  return {
    schemaVersion: "1.0",
    project: { projectName: "Corridor Study", localGovContact: "", procurementAgent: "", committeeMeetingDate: "2026-10-30", notes: "" },
    scoringScale: [{ value: 1, label: "Low" }, { value: 5, label: "High" }],
    scoringScaleMode: "continuous",
    criteria: [{ id: "c1", name: "Team", weight: 1, description: "" }],
    firms: [
      { id: "f1", name: "Winner Co", invited: true, submitted: true, notes: "" },
      { id: "f2", name: "Runner Up LLC", invited: true, submitted: true, notes: "" },
    ],
    reviewers: [
      { id: "r1", name: "Alice Reviewer", type: "wfrc", email: "", confidentialitySigned: true },
      { id: "r2", name: "Bob Reviewer", type: "applicant", email: "", confidentialitySigned: true },
    ],
    scores: [
      sc("r1", "f1", 5, "Great team"), sc("r2", "f1", 4),
      sc("r1", "f2", 3.2, "Thin on local experience"), sc("r2", "f2", 4.2),
    ],
  };
}

describe("debrief prompt", () => {
  it("gives a firm its own score, rank, range and unattributed comments", () => {
    const d = buildDebriefData(project(), "f2")!;
    expect(d.outcome).toBe("not_selected");
    expect(d.overall).toEqual({ score: 3.7, rank: 2, firmsEvaluated: 2 });
    expect(d.criteria[0]).toMatchObject({ score: 3.7, range: { low: 3.2, high: 4.2 }, comments: ["Thin on local experience"] });
    expect(buildDebriefData(project(), "f1")!.outcome).toBe("selected");
  });

  it("never leaks reviewer names or other firms", () => {
    const text = buildDebriefPrompt(project(), "f2")!;
    expect(text).not.toMatch(/Alice|Bob/);
    expect(text).not.toMatch(/Winner Co/);
    expect(text).toContain("Runner Up LLC");
  });

  it("has no debrief for a firm that did not submit", () => {
    const p = project();
    p.firms[1].submitted = false;
    expect(buildDebriefPrompt(p, "f2")).toBeNull();
  });
});
