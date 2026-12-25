// Bundles the tests, so they run against the same code as the browser gets.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, ".test");
rmSync(out, { recursive: true, force: true });
await build({
  absWorkingDir: root,
  entryPoints: readdirSync(join(root, "test")).map((f) => `test/${f}`),
  outdir: out, outExtension: { ".js": ".mjs" }, bundle: true, platform: "node", target: "node20",
  format: "esm", loader: { ".webp": "dataurl", ".gz": "binary" }, logLevel: "warning",
});
const files = readdirSync(out).map((f) => join(out, f));
process.exit(spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" }).status ?? 1);
