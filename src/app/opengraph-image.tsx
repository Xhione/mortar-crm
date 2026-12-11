import { ImageResponse } from "next/og";

export const alt = "Mortar — CRM for renovation contractors";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const brick = (x: number, y: number, w: number, color = "#ffffff") => (
  <div style={{ position: "absolute", left: x * 4, top: y * 4, width: w * 4, height: 24, background: color }} />
);

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f4f2ec", color: "#15171c", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ position: "relative", display: "flex", width: 112, height: 112, background: "#15171c" }}>
            {brick(2, 4, 14)}
            {brick(18, 4, 8, "#ff5b14")}
            {brick(2, 12, 6)}
            {brick(10, 12, 16)}
            {brick(2, 20, 14)}
            {brick(18, 20, 8)}
          </div>
          <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: -2 }}>Mortar</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1, letterSpacing: -3 }}>The CRM for</div>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1, letterSpacing: -3, color: "#ff5b14" }}>renovation contractors.</div>
        </div>
        <div style={{ fontSize: 26, color: "#5b5e66" }}>Leads · AI quotes with e-signature · Crew schedule · Invoices · Client portal</div>
      </div>
    ),
    size,
  );
}
