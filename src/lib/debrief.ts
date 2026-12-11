// The "debrief prompt" copied from a firm's Dashboard panel and pasted into Gemini: a fixed set of
// instructions plus that firm's own results as JSON, so every consultant debrief comes out in the
// same shape. Privacy by construction — the data holds this firm only (no other firm's name or
// score) and no reviewer information beyond pooled, unattributed comment text and each criterion's
// lowest-to-highest score range.

import { overallAvg, overallWeightedTotal, round2 } from "./calculations";
import { buildRankedRows } from "../features/dashboard/rankedRows";
import { resolveWinner } from "./winner";
import type { Project } from "../types/project";

export interface DebriefCriterion {
  name: string;
  weight: number;
  /** Average of all reviewers' scores; null when nobody has scored this criterion. */
  score: number | null;
  /** Lowest and highest individual score given (unattributed); null when unscored. */
  range: { low: number; high: number } | null;
  /** Comment texts only: no reviewer, no per-comment score. */
  comments: string[];
}

export interface DebriefData {
  project: { name: string; date: string };
  outcome: "selected" | "not_selected";
  firm: { name: string };
  scale: { min: number; max: number };
  overall: { score: number; rank: number; firmsEvaluated: number };
  criteria: DebriefCriterion[];
}

export function buildDebriefData(project: Project, firmId: string): DebriefData | null {
  const firm = project.firms.find((f) => f.id === firmId);
  const rows = buildRankedRows(project);
  const row = rows.find((r) => r.firm.id === firmId);
  if (!firm || !row) return null; // only submitted (ranked) firms get a debrief

  const scaleValues = project.scoringScale.map((p) => p.value);
  const reviewerIds = new Set(project.reviewers.map((r) => r.id));
  const winner = resolveWinner(project);

  return {
    project: {
      name: project.project.projectName.trim() || "Untitled project",
      date: project.project.committeeMeetingDate,
    },
    outcome: winner.status === "decided" && winner.firm.id === firmId ? "selected" : "not_selected",
    firm: { name: firm.name },
    scale: {
      min: scaleValues.length > 0 ? Math.min(...scaleValues) : 0,
      max: scaleValues.length > 0 ? Math.max(...scaleValues) : 0,
    },
    overall: {
      score: round2(overallWeightedTotal(project, firmId)),
      rank: row.overallRank,
      firmsEvaluated: rows.length,
    },
    criteria: project.criteria.map((criterion) => {
      const scores = project.scores.filter(
        (s) => s.firmId === firmId && s.criterionId === criterion.id && reviewerIds.has(s.reviewerId),
      );
      const values = scores.map((s) => s.value);
      const avg = overallAvg(project, firmId, criterion.id);
      return {
        name: criterion.name,
        weight: criterion.weight,
        score: avg === null ? null : round2(avg),
        range: values.length > 0 ? { low: round2(Math.min(...values)), high: round2(Math.max(...values)) } : null,
        comments: scores.map((s) => s.comment.trim()).filter((c) => c !== ""),
      };
    }),
  };
}

const INSTRUCTIONS = `You are helping a regional planning agency write a debrief for a consultant firm that responded to a procurement. Write in a professional, respectful, constructive tone. The reader is the firm's proposal team, and they want to know how to compete better next time.

RULES
- Use ONLY the data in the JSON below. Do not invent scores, comments, or facts.
- Never name or guess at individual reviewers, never report any individual reviewer's score, and never say who scored or commented on what. Refer to "the evaluation committee" or "reviewers" collectively. This applies whatever the outcome, including when the firm was selected.
- Do not mention any other firm by name, and do not state any other firm's scores.
- Quote or paraphrase reviewer comments only when they appear in the data. Do not add detail beyond them.
- Each criterion has a "score" (the average of all reviewers) and a "range" (the lowest and highest individual score given). The range is background for you only: use it to judge whether reviewers largely agreed or were split, and let that shape your wording (for example "reviewers were consistent" or "opinions varied"). NEVER state, quote, or hint at the range or its low and high values in the debrief, and do not speculate about who gave which score. Report only the average score.
- If a criterion has no comments, base that section on its score and range alone and say so plainly.
- Judge scores against the scale given in the data. Do not call a score "low" or "high" without that context.
- If "outcome" is "selected", write the debrief as a summary of what the committee valued. Skip the "Areas to improve" framing and title that section "Points the committee noted" instead.

OUTPUT FORMAT (use exactly these headings, in this order)
1. Summary: 2-3 sentences. State the outcome, the overall score and rank, and the single biggest reason for it.
2. How you scored: a table with one row per criterion (Criterion | Weight | Your score | Scale max). Then one line stating the weighted overall score.
3. Strengths: up to 3 bullets. Each names the criterion, cites the score, and gives the reason from the comments.
4. Areas to improve: up to 3 bullets, same format, ordered by how much each cost the firm (weight x gap to scale max).
5. Suggestions for future proposals: 3 specific, actionable recommendations tied to the areas above.
6. Closing: 1-2 sentences thanking the firm and inviting follow-up questions.

Keep the whole debrief under 500 words, excluding the table.

DATA`;

/** The complete text to paste into Gemini for one firm, or null if it has no debrief (not ranked). */
export function buildDebriefPrompt(project: Project, firmId: string): string | null {
  const data = buildDebriefData(project, firmId);
  if (!data) return null;
  return `${INSTRUCTIONS}\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\`\n`;
}
