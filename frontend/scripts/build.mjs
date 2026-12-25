// Bundles the frontend into the integration folder, or into one demo page.
import { build, context } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "../custom_components/roofless/frontend");
const { version } = JSON.parse(
  readFileSync(join(root, "../custom_components/roofless/manifest.json"), "utf8"),
);
const demo = process.argv.includes("--demo");
const common = {
  absWorkingDir: root,
  bundle: true,
  minify: true,
  target: "es2021",
  legalComments: "none",
  loader: { ".webp": "dataurl", ".gz": "binary" },
  define: { __VERSION__: JSON.stringify(version), __DEMO__: String(demo) },
  logLevel: "info",
};

if (demo) {
  // One self-contained page, with the font and places inlined.
  const { outputFiles } = await build({
    ...common, entryPoints: ["src/demo.ts"], format: "iife", write: false,
    outdir: "x",
  });
  const font = readFileSync(join(root, "fonts/geist.woff2")).toString("base64");
  const page = readFileSync(join(root, "src/demo.html"), "utf8")
    .replace("/*FONT*/", () => `@font-face{font-family:Geist;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format("woff2")}`)
    .replace("/*SCRIPT*/", () => outputFiles[0].text.replaceAll("</script", "<\\/script"));
  mkdirSync(join(root, "dist"), { recursive: true });
  writeFileSync(join(root, "dist/demo.html"), page);
} else {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(join(root, "fonts"), out, { recursive: true });
  const options = {
    ...common,
    entryPoints: { "roofless": "src/index.ts" },
    outdir: out, format: "esm", splitting: true, chunkNames: "chunk-[hash]",
  };
  if (process.argv.includes("--watch")) await (await context(options)).watch();
  else await build(options);
}
