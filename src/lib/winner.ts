// Which firm is the "winning vendor" printed on the report's cover. It is simply the firm ranked
// first by overall weighted score. Only when two or more firms tie for first does a person have to
// choose (ProjectInfo.winnerFirmId, set from the Dashboard); the choice is honored only while it
// is still one of the tied firms, so a stale pick can never override a clear leader.

import { buildRankedRows } from "../features/dashboard/rankedRows";
import type { Firm, Project } from "../types/project";

export type WinnerResult =
  /** A single top-ranked firm (or a tie the user has resolved). */
  | { status: "decided"; firm: Firm }
  /** Two or more firms tie for first and none has been chosen yet. */
  | { status: "tie"; tied: Firm[] }
  /** Nothing to name: no submitted firms, or no scores recorded yet. */
  | { status: "none" };

export function resolveWinner(project: Project): WinnerResult {
  const rows = buildRankedRows(project);
  if (rows.length === 0 || rows.every((r) => r.comp.scored === 0)) return { status: "none" };
  const topRank = rows[0].overallRank;
  const leaders = rows.filter((r) => r.overallRank === topRank).map((r) => r.firm);
  if (leaders.length === 1) return { status: "decided", firm: leaders[0] };
  const chosen = leaders.find((f) => f.id === project.project.winnerFirmId);
  return chosen ? { status: "decided", firm: chosen } : { status: "tie", tied: leaders };
}
