import { ImageResponse } from "next/og";

export const alt = "Mon Bijou Macaron — Tunisie";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#FBF6EF", color: "#3B2621" }}>
        <div style={{ display: "flex", width: 140, height: 1, background: "#C9A86A", marginBottom: 40 }} />
        <div style={{ fontSize: 92, fontStyle: "italic", fontFamily: "serif" }}>Mon Bijou Macaron</div>
        <div style={{ fontSize: 26, letterSpacing: 12, marginTop: 24, textTransform: "uppercase", color: "#8A6A2E" }}>Tunisie</div>
        <div style={{ display: "flex", width: 140, height: 1, background: "#C9A86A", marginTop: 40 }} />
      </div>
    ),
    size,
  );
}
