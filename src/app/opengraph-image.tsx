import { ImageResponse } from "next/og";

export const alt = "YuTara — Panabo City Land Discovery & Marketplace";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #2d2217 0%, #3a301e 48%, #4b5d1f 100%)",
          color: "#f9f6f0",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              background: "rgba(249, 246, 240, 0.96)",
              color: "#2d2217",
              padding: "14px 26px",
              borderRadius: "18px",
            }}
          >
            <svg width="38" height="38" viewBox="0 0 48 48" fill="none">
              <ellipse cx="22" cy="18" rx="9" ry="13" fill="#6d8c22" />
              <ellipse
                cx="31"
                cy="24"
                rx="8"
                ry="10"
                transform="rotate(24 31 24)"
                fill="#557219"
              />
              <path d="M8 31 C12 41, 28 41, 32 31 Z" fill="#8b4d2b" />
            </svg>
            <span
              style={{
                fontSize: "34px",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "#557219",
              }}
            >
              YuTara
            </span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "999px",
              border: "1px solid rgba(249, 246, 240, 0.3)",
              background: "rgba(45, 34, 23, 0.45)",
              fontSize: "20px",
              letterSpacing: "0.06em",
              color: "#d9e89c",
            }}
          >
            PANABO CITY · DAVAO DEL NORTE
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              fontWeight: 600,
              color: "#c8e06c",
              letterSpacing: "0.04em",
            }}
          >
            YUTA BA? YUTARA!
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Find &amp; Compare Land</span>
            <span style={{ color: "#d4eb7f" }}>in Panabo City.</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              lineHeight: 1.35,
              color: "rgba(249, 246, 240, 0.88)",
              maxWidth: "880px",
            }}
          >
            Browse Panabo barangay maps, compare lot details, check document
            review status, and connect directly with sellers.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(249, 246, 240, 0.22)",
            paddingTop: "22px",
            fontSize: "22px",
            color: "rgba(249, 246, 240, 0.86)",
          }}
        >
          <span>40 Panabo Barangays · Pre-Publication Document Review</span>
          <span style={{ fontWeight: 700, color: "#d4eb7f" }}>yutara.xyz</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
