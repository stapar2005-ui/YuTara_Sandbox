"use client";

import { useState } from "react";
import { FileCheck2 } from "lucide-react";
import { Modal } from "./Modal";
import type { Property } from "@/lib/marketplace";
import { ReviewChecklist } from "./ReviewChecklist";
import { DocumentDisclaimer } from "./DocumentDisclaimer";

export function DocumentVault({ property }: { property: Property }) {
  const [open, setOpen] = useState(false);
  const count = (property.documents ?? []).filter((d) => Boolean(d.fileName)).length;

  return (
    <>
      <button
        type="button"
        className="asset-documents vault-button"
        onClick={() => setOpen(true)}
      >
        <strong>
          <FileCheck2 size={15} /> Sample Document Checklist
        </strong>
        <span>{count} of 4 sample record(s) · view</span>
      </button>
      {open && (
        <Modal title="Listing Document Checklist (Demo)" onClose={() => setOpen(false)}>
          <ReviewChecklist documents={property.documents ?? []} />
          <div style={{ marginTop: 14 }}>
            <DocumentDisclaimer compact showOfficialHelp={false} />
          </div>
        </Modal>
      )}
    </>
  );
}
