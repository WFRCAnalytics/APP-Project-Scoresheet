// The PDF refers to firms only as "Vendor A", "Vendor B", ... so it can be shared without naming
// anyone. Letters follow overall rank (the winning vendor is always Vendor A, which also makes a
// hand-picked tie-break winner Vendor A); firms that did not submit continue the lettering in list
// order. The real name appears once, on the cover's "Winning vendor" line.

import { buildRankedRows } from "../../features/dashboard/rankedRows";
import { resolveWinner } from "../winner";
import type { Project } from "../../types/project";

/** 0 -> "A", 25 -> "Z", 26 -> "AA", ... */
export function vendorLetters(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

/** A copy of the project with every firm renamed "Vendor X"; ids, scores and ranks are untouched. */
export function anonymizeFirms(project: Project): Project {
  const order = buildRankedRows(project).map((r) => r.firm.id);
  const winner = resolveWinner(project);
  if (winner.status === "decided") {
    order.splice(order.indexOf(winner.firm.id), 1);
    order.unshift(winner.firm.id);
  }
  for (const firm of project.firms) if (!order.includes(firm.id)) order.push(firm.id);
  const labels = new Map(order.map((id, i) => [id, `Vendor ${vendorLetters(i)}`]));
  return {
    ...project,
    firms: project.firms.map((f) => ({ ...f, name: labels.get(f.id) ?? f.name })),
  };
}
