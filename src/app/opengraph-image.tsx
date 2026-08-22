import { ImageResponse } from "next/og";

export const alt = "ApplyPulse — Know what is actually getting you interviews.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ background: "#080808", color: "#fafafa", display: "flex", flexDirection: "column", height: "100%", justifyContent: "space-between", padding: "64px 72px", width: "100%" }}>
      <div style={{ alignItems: "center", display: "flex", fontSize: 28, fontWeight: 700, gap: 16 }}>
        <div style={{ alignItems: "center", background: "#fafafa", borderRadius: 14, color: "#080808", display: "flex", height: 52, justifyContent: "center", width: 52 }}>J.</div>
        ApplyPulse
      </div>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 930 }}>
        <div style={{ color: "#d7ff68", display: "flex", fontSize: 20, letterSpacing: 3, marginBottom: 24, textTransform: "uppercase" }}>Outcome intelligence for your job search</div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, letterSpacing: -4, lineHeight: 1.04 }}>Know what is actually getting you interviews.</div>
      </div>
      <div style={{ borderTop: "1px solid #27272a", color: "#a1a1aa", display: "flex", fontSize: 21, justifyContent: "space-between", paddingTop: 22 }}><span>Resume experiments · Evidence inbox · Application funnel</span><span>Open source</span></div>
    </div>,
    size,
  );
}
