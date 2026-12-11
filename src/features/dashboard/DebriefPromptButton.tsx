// Icon-only button in the firm detail header: copies a ready-to-paste Gemini debrief prompt for that
// firm (lib/debrief.ts) to the clipboard. The icon flips to a check for two seconds as feedback.

import { Check, ClipboardCopy } from "lucide-react";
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
    <>
      <button
        type="button"
        className="icon-button no-print"
        onClick={copy}
        aria-label={label}
        title={status === "failed" ? "Could not copy. Check clipboard permission." : label}
      >
        {status === "copied" ? (
          <Check size={16} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <ClipboardCopy size={16} strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {status === "copied" ? "Debrief prompt copied" : status === "failed" ? "Copy failed" : ""}
      </span>
    </>
  );
}
