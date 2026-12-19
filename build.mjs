// Bundles src/ into dist/ds-hs-theme.js (single file, fonts embedded).
// Target is Chrome 95 so it still runs on old Android 5 tablets (last WebView for Lollipop).
import { build, context } from "esbuild";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const b64 = (p) => readFileSync(p).toString("base64");
const face = (family, file, weight) =>
  `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;` +
  `src:url(data:font/woff2;base64,${b64(file)}) format("woff2");}`;
const fs = "node_modules/@fontsource";
const fontCss =
  [400, 500].map((w) => face("Strand Sans", `${fs}/barlow/files/barlow-latin-${w}-normal.woff2`, w)).join("") +
  [400, 500, 600].map((w) => face("Strand Cond", `${fs}/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`, w)).join("") +
  face("Strand Mono", `${fs}/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2`, 400);

const options = {
  entryPoints: ["src/index.js"],
  bundle: true,
  format: "iife",
  target: ["chrome95"],
  outfile: "dist/ds-hs-theme.js",
  minify: true,
  legalComments: "none",
  define: {
    __DS_VERSION__: JSON.stringify(pkg.version),
    __DS_FONT_CSS__: JSON.stringify(fontCss),
  },
  banner: { js: `/* DS-HS Theme v${pkg.version} — https://github.com/Voxvalve/DS-HS-Theme — MIT */` },
  logLevel: "info",
};

if (process.argv.includes("--watch")) {
  const ctx = await context(options);
  await ctx.watch();
} else {
  await build(options);
}
