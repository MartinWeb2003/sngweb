import { ImageResponse } from "next/og";
import { fromPrice } from "@/config/packages";
import { formatPrice, showPrices, siteConfig } from "@/config/site";

export const alt = "moja pjesma: personalizirana pjesma po narudžbi i animirana video čestitka";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#fbf5ec",
          color: "#1b1512",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40, fontWeight: 700 }}>
          <svg width="64" height="50" viewBox="30 50 140 108">
            <path
              d="M40 146 L40 92 C40 58 80 58 80 92 L80 116 C80 150 120 150 120 116 L120 92 C120 58 160 58 160 92 L160 146"
              fill="none"
              stroke="#1b1512"
              strokeWidth="17"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {siteConfig.brandName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
            Pokloni pjesmu napisanu samo za njih
          </div>
          <div style={{ fontSize: 34, color: "#5e5047" }}>Pjesma + animirana video čestitka za WhatsApp i Viber</div>
        </div>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            background: "#ef5a3c",
            color: "white",
            fontSize: 34,
            fontWeight: 700,
            padding: "14px 30px",
            borderRadius: 999,
          }}
        >
          {showPrices() ? `već od ${formatPrice(fromPrice())}` : "poslušaj besplatno"}
        </div>
      </div>
    ),
    size,
  );
}
