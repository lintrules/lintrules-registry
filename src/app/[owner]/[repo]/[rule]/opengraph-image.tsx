import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { webRouter } from "~/server/api/routers/web";
import { createTRPCContext } from "~/server/api/trpc";
import { fromPromise } from "~/server/result/from-promise";
import { ogPalette } from "~/styles/og-palette";

export const alt = "A lint rule on lintrules.sh";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The card a shared rule link unfurls into: the mark, the rule id, its owner and its summary.
export default async function OpenGraphImage({ params }: { params: Promise<{ owner: string; repo: string; rule: string }> }) {
  const ref = await params;
  const [found, logo] = await Promise.all([fromPromise(webRouter.createCaller(createTRPCContext()).rule(ref)), readFile(join(process.cwd(), "public/logo.svg"))]);
  const summary = found.ok ? found.value.summary : "A lint rule on lintrules.sh";
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: ogPalette.background, color: ogPalette.foreground }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 600 }}>
        <div style={{ width: 40, height: 72, backgroundImage: `url(data:image/svg+xml;base64,${logo.toString("base64")})`, backgroundSize: "40px 72px" }} />
        <span style={{ display: "flex" }}>
          lintrules<span style={{ color: ogPalette.primary }}>.sh</span>
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 34, color: ogPalette["muted-foreground"] }}>
          {`${ref.owner}/${ref.repo}`}
        </div>
        <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>{ref.rule}</div>
        <div style={{ fontSize: 34, color: ogPalette["muted-foreground"], lineHeight: 1.3 }}>{summary}</div>
      </div>
      <div style={{ display: "flex", fontSize: 30, borderTop: `2px solid ${ogPalette.border}`, paddingTop: 24 }}>
        {`npx @lintrules/cli add ${ref.owner}/${ref.repo}/${ref.rule}`}
      </div>
    </div>,
    size,
  );
}
