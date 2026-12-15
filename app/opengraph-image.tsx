import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "HuntMode — a thoughtful companion for your job search";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export const runtime = "nodejs";

export default async function OpenGraphImage() {
  const markPath = join(process.cwd(), "public/huntmode-mark.png");
  const markData = await readFile(markPath);
  const markSrc = `data:image/png;base64,${markData.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          position: "relative",
          padding: "64px 72px",
          background:
            "linear-gradient(145deg, #020617 0%, #0f172a 35%, #1e1b4b 70%, #312e81 100%)",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -80,
            width: 480,
            height: 480,
            borderRadius: "50%",
            background: "rgba(99, 102, 241, 0.22)",
            filter: "blur(40px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -100,
            left: 40,
            width: 360,
            height: 360,
            borderRadius: "50%",
            background: "rgba(251, 191, 36, 0.12)",
            filter: "blur(32px)",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            marginBottom: 36,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- OG image API */}
          <img src={markSrc} width={96} height={96} alt="" />
          <span
            style={{
              fontSize: 72,
              fontWeight: 800,
              color: "#ffffff",
              letterSpacing: "-0.03em",
            }}
          >
            HuntMode
          </span>
        </div>

        <p
          style={{
            fontSize: 44,
            fontWeight: 600,
            color: "#f1f5f9",
            lineHeight: 1.2,
            margin: 0,
            maxWidth: 900,
          }}
        >
          A thoughtful companion for your job search
        </p>
        <p
          style={{
            fontSize: 28,
            fontWeight: 500,
            color: "#94a3b8",
            marginTop: 28,
            marginBottom: 0,
            maxWidth: 880,
          }}
        >
          Track applications · Tailor materials · Prep interviews
        </p>

        <span
          style={{
            position: "absolute",
            bottom: 48,
            right: 72,
            fontSize: 24,
            fontWeight: 600,
            color: "#a5b4fc",
          }}
        >
          huntmode.ca
        </span>
      </div>
    ),
    { ...size }
  );
}