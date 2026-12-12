import { ImageResponse } from "next/og";
import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";

export const alt = `${BRAND_NAME} — ${BRAND_MOTTO} 2026 Memory Wall & Wish Tree`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#0b2522",
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(210, 181, 121, 0.16), transparent 45%), radial-gradient(circle at 82% 76%, rgba(199, 68, 73, 0.22), transparent 50%)",
          color: "#f5f8f4",
          padding: "56px 68px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: "22px",
            border: "2px solid rgba(210, 181, 121, 0.35)",
            borderRadius: "28px",
            display: "flex",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: "690px",
            gap: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#d2b579",
            }}
          >
            <span>
              {BRAND_NAME} · {BRAND_MOTTO}
            </span>
          </div>

          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.08,
              color: "#f5f8f4",
              display: "flex",
            }}
          >
            Deco your 2026 wall with friends.
          </div>

          <div
            style={{
              fontSize: "27px",
              lineHeight: 1.4,
              color: "#c2d4cd",
              display: "flex",
            }}
          >
            Pick a Cozy Fairy Wall, 2026 Wish Tree, or Cozy Gift House. Hang 26
            free shining gifts, chocolates, and secret 2027 wishes.
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              marginTop: "8px",
            }}
          >
            <div
              style={{
                backgroundColor: "#c74449",
                color: "#ffffff",
                padding: "12px 26px",
                borderRadius: "999px",
                fontSize: "22px",
                fontWeight: 700,
                display: "flex",
              }}
            >
              100% Free · Zero Paywalls
            </div>
            <div
              style={{
                border: "1.5px solid rgba(210, 181, 121, 0.5)",
                color: "#f3dfb1",
                padding: "12px 24px",
                borderRadius: "999px",
                fontSize: "22px",
                fontWeight: 600,
                display: "flex",
              }}
            >
              Secret Notes by Default
            </div>
          </div>
        </div>

        {/* Right gift emblem */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "320px",
            height: "360px",
            borderRadius: "36px",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            border: "2px solid rgba(210, 181, 121, 0.4)",
          }}
        >
          <svg
            width="220"
            height="240"
            viewBox="0 0 220 240"
            fill="none"
          >
            {/* Hanging gold cord */}
            <line
              x1="110"
              y1="6"
              x2="110"
              y2="58"
              stroke="#d2b579"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx="110" cy="58" r="8" fill="#d2b579" />
            {/* Ribbon loops */}
            <path
              d="M110 74 C86 42, 54 46, 62 72 C68 88, 96 86, 110 74 Z"
              fill="#e4ca90"
            />
            <path
              d="M110 74 C134 42, 166 46, 158 72 C152 88, 124 86, 110 74 Z"
              fill="#d2b579"
            />
            {/* Gift box lid */}
            <rect
              x="40"
              y="74"
              width="140"
              height="34"
              rx="12"
              fill="#d6585d"
              stroke="#3b2834"
              strokeWidth="4"
            />
            {/* Gift box body */}
            <rect
              x="48"
              y="106"
              width="124"
              height="96"
              rx="16"
              fill="#c74449"
              stroke="#3b2834"
              strokeWidth="4"
            />
            {/* Vertical gold ribbon */}
            <rect x="97" y="74" width="26" height="128" fill="#e4ca90" />
            {/* Horizontal gold ribbon */}
            <rect x="48" y="142" width="124" height="22" fill="#d2b579" />
            {/* Sparkle stars */}
            <path
              d="M36 46 L40 56 L50 60 L40 64 L36 74 L32 64 L22 60 L32 56 Z"
              fill="#f3dfb1"
            />
            <path
              d="M184 184 L187 192 L195 195 L187 198 L184 206 L181 198 L173 195 L181 192 Z"
              fill="#f3dfb1"
            />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
