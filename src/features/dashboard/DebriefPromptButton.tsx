// Icon-only button in the firm detail header: copies a ready-to-paste Gemini debrief prompt for that
// firm (lib/debrief.ts) to the clipboard. A speech-bubble icon (it is a feedback write-up, not a
// generic copy), bordered like the app's other controls; on click it turns green with a check and a
// short "Prompt copied" note for two seconds.

import { Check, MessageSquareText } from "lucide-react";
import { useEffect, useState } from "react";
import { buildDebriefPrompt } from "../../lib/debrief";
import type { Project } from "../../types/project";

export function DebriefPromptButton({ project, firmId, firmName }: { project: Project; firmId: string; firmName: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    const prompt = buildDebriefPrompt(project, firmId);
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const label = `Copy debrief prompt for ${firmName}`;
  return (
    <span className="debrief-control no-print">
      <button
        type="button"
        className={`debrief-button${status === "copied" ? " is-copied" : ""}`}
        onClick={copy}
        aria-label={label}
        title={status === "failed" ? "Could not copy. Check clipboard permission." : label}
      >
        {status === "copied" ? (
          <Check size={15} strokeWidth={2} aria-hidden="true" />
        ) : (
          <MessageSquareText size={15} strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
      {status !== "idle" && (
        <span className="debrief-toast" aria-hidden="true">
          {status === "copied" ? "Prompt copied" : "Copy failed"}
        </span>
      )}
      <span className="visually-hidden" aria-live="polite">
        {status === "copied" ? "Debrief prompt copied" : status === "failed" ? "Copy failed" : ""}
      </span>
    </span>
  );
}
