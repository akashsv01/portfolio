import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 } as const;

export async function OgImageResponse() {
  const file = await readFile(
    join(process.cwd(), "public", "world", "share.jpg"),
  );
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background: "#040e29",
        color: "#fff",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={"data:image/jpeg;base64," + file.toString("base64")}
        width={1200}
        height={630}
        alt=""
      />
      <div
        style={{
          position: "absolute",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          left: 0,
          top: 0,
          width: 760,
          height: 630,
          paddingLeft: 55,
          background:
            "linear-gradient(90deg,#041332 18%,rgba(4,19,50,.85) 55%,rgba(4,19,50,0) 100%)",
        }}
      >
        <div style={{ fontSize: 24, letterSpacing: 4, color: "#94dfff" }}>
          THE VORA ATLAS
        </div>
        <div
          style={{
            fontSize: 67,
            fontWeight: 700,
            marginTop: 12,
            letterSpacing: -3,
          }}
        >
          Akash S Vora
        </div>
        <div style={{ fontSize: 31, marginTop: 15 }}>Software Engineer</div>
        <div style={{ fontSize: 23, marginTop: 14, color: "#b7ddff" }}>
          Building thoughtful software for a complex world.
        </div>
      </div>
    </div>,
    OG_SIZE,
  );
}
