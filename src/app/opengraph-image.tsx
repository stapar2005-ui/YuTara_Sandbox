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
            <svg width="44" height="44" viewBox="0 0 200 200" fill="none">
              <g transform="translate(100 102) scale(0.95) translate(-97 -91)">
                <path
                  fill="#718215"
                  d="M93 119C49 116 17 96 18 66c1-23 22-35 42-26 27 12 35 40 33 79Z"
                />
                <path
                  fill="#718215"
                  d="M95 121C79 83 78 42 101 17c17-18 40-13 45 7 7 29-17 64-51 97Z"
                />
                <path
                  fill="#718215"
                  d="M93 120c20-32 37-48 58-55 18-6 28 4 24 19-7 27-39 39-82 36Z"
                />
                <path
                  fill="#704126"
                  d="M18 121c26 1 50 1 77 0 14 14 16 30 2 43-23 23-64 10-79-43Z"
                />
                <path
                  fill="#bc7046"
                  d="M18 121c27 2 51 0 77 0 9 8 16 16 19 25-29 14-71 7-96-25Z"
                />
                <path
                  fill="#e1c8b7"
                  d="M95 121c11-19 25-29 42-30 15-1 21 9 15 21-9 18-29 26-57 29Z"
                />
              </g>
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
