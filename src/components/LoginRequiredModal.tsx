"use client";

import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { Modal } from "@/components/Modal";

export function LoginRequiredModal({
  nextPath,
  onClose,
}: {
  nextPath: string;
  onClose: () => void;
}) {
  const encodedNext = encodeURIComponent(nextPath);
  return (
    <Modal title="Sign in to contact the seller" onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>
        Create a demo account or sign in to send an inquiry, request a property
        site visit, or track reported progress.
      </p>
      <div className="modal-foot" style={{ justifyContent: "flex-end", flexWrap: "wrap", gap: 8 }}>
        <button type="button" className="button button-ghost" onClick={onClose}>
          Cancel
        </button>
        <Link
          className="button button-ghost"
          href={`/register?next=${encodedNext}`}
          onClick={onClose}
        >
          <UserPlus size={15} /> Create Account
        </Link>
        <Link
          className="button button-primary"
          href={`/login?next=${encodedNext}`}
          onClick={onClose}
        >
          <LogIn size={15} /> Log In
        </Link>
      </div>
    </Modal>
  );
}
