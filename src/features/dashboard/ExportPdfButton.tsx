// "PDF Report" in the Dashboard toolbar: builds and downloads the formatted PDF report
// (lib/report/) — a designed document generated from the project's data (cover, results overview,
// evaluation framework, one profile per firm with its charts, reviewer scores and comments). It is
// real vector PDF with selectable text, not the browser's print dialog.
//
// The one true PRIMARY action in the Dashboard toolbar: the PDF is the procurement-record
// deliverable this tool exists to produce, so it keeps solid `button-primary` styling while every
// other toolbar control is secondary. The report code (PDF renderer, fonts, layout) is loaded on
// the first click, so it never weighs on the app's initial load.

import { ChevronDown, FileText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "../../lib/downloadBlob";
import { useLoadedProject } from "../../state/ProjectContext";

type Variant = "full" | "redacted";

export function ExportPdfButton() {
  const { project } = useLoadedProject();
  const [generating, setGenerating] = useState(false);
  const [failed, setFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close the menu on Escape or a click outside it.
  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function download(variant: Variant) {
    setMenuOpen(false);
    setGenerating(true);
    setFailed(false);
    try {
      const { generateReport } = await import("../../lib/report/generateReport");
      const { blob, filename } = await generateReport(project, variant);
      downloadBlob(blob, filename);
    } catch (error) {
      console.error("PDF report generation failed", error);
      setFailed(true);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="pdf-menu-control no-print" ref={wrapRef}>
      <button
        type="button"
        className="button button-primary no-print"
        onClick={() => setMenuOpen((open) => !open)}
        disabled={generating}
        data-loading={generating}
        aria-label="Export PDF report"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title={
          failed
            ? "The report could not be generated. Try again."
            : "Download the formatted PDF report"
        }
      >
        <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
        {generating ? "Building PDF…" : failed ? "Failed, retry" : "PDF Report"}
        {!generating && <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />}
      </button>
      {menuOpen && (
        <div className="pdf-menu-popover" role="menu" aria-label="PDF report version">
          <button type="button" role="menuitem" className="pdf-menu-item" onClick={() => download("full")}>
            <strong>Download Full</strong>
            <span>Complete report with firm and reviewer details</span>
          </button>
          <button type="button" role="menuitem" className="pdf-menu-item" onClick={() => download("redacted")}>
            <strong>Download Redacted</strong>
            <span>Firms shown as Vendor A, B, C; no reviewer information</span>
          </button>
        </div>
      )}
    </div>
  );
}
