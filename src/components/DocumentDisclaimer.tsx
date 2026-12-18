"use client";

import { FileText, Info } from "lucide-react";
import { OFFICIAL_REFERENCES, SITE_IDENTITY } from "@/lib/site-config";

export function DocumentDisclaimer({
  compact = false,
  showOfficialHelp = true,
}: {
  compact?: boolean;
  showOfficialHelp?: boolean;
}) {
  return (
    <div className={`yt-disclaimer-box ${compact ? "yt-disclaimer-compact" : ""}`}>
      <div className="yt-disclaimer-lead">
        <Info size={15} aria-hidden="true" />
        <p>{SITE_IDENTITY.documentReviewDisclaimer}</p>
      </div>
      {showOfficialHelp && (
        <details className="yt-disclaimer-details">
          <summary>
            <FileText size={13} aria-hidden="true" /> Where to confirm official records
          </summary>
          <ul>
            {OFFICIAL_REFERENCES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
