import { describe, expect, it } from "vitest";
import { anonymizeFirms, vendorLetters } from "../../src/lib/report/anonymize";
import type { Project } from "../../src/types/project";

function project(): Project {
  const sc = (firmId: string, value: number) => ({
    reviewerId: "r1", firmId, criterionId: "c1", value, comment: "", updatedAt: "",
  });
  return {
    schemaVersion: "1.0",
    project: { projectName: "P", localGovContact: "", procurementAgent: "", committeeMeetingDate: "", notes: "" },
    scoringScale: [{ value: 1, label: "Low" }, { value: 5, label: "High" }],
    scoringScaleMode: "continuous",
    criteria: [{ id: "c1", name: "Team", weight: 1, description: "" }],
    firms: [
      { id: "f1", name: "Second", invited: true, submitted: true, notes: "" },
      { id: "f2", name: "First", invited: true, submitted: true, notes: "" },
      { id: "f3", name: "NoBid", invited: true, submitted: false, notes: "" },
    ],
    reviewers: [{ id: "r1", name: "Rev", type: "wfrc", email: "", confidentialitySigned: true }],
    scores: [sc("f1", 3), sc("f2", 5)],
  };
}

describe("anonymizeFirms", () => {
  it("letters firms by rank, then non-submitters", () => {
    const names = Object.fromEntries(anonymizeFirms(project()).firms.map((f) => [f.id, f.name]));
    expect(names).toEqual({ f2: "Vendor A", f1: "Vendor B", f3: "Vendor C" });
  });
  it("makes a hand-picked tie winner Vendor A", () => {
    const p = project();
    p.scores = p.scores.map((s) => ({ ...s, value: 3 }));
    p.project.winnerFirmId = "f1";
    const names = Object.fromEntries(anonymizeFirms(p).firms.map((f) => [f.id, f.name]));
    expect(names.f1).toBe("Vendor A");
    expect(names.f2).toBe("Vendor B");
  });
  it("continues past Z", () => {
    expect(vendorLetters(25)).toBe("Z");
    expect(vendorLetters(26)).toBe("AA");
  });
});
