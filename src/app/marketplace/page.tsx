"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MarketplacePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/?view=marketplace");
  }, [router]);

  return (
    <div className="app-shell" style={{ minHeight: "100dvh", display: "grid", placeItems: "center" }}>
      <span className="spinner" aria-label="Loading marketplace" />
    </div>
  );
}
