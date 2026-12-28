import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmpOut = path.join(root, ".tmp_bundle.js");
const rolldownBin = path.join(root, "node_modules", ".bin", "rolldown");

execFileSync(rolldownBin, [path.join(root, "src/main.js"), "--format", "iife", "--minify", "--file", tmpOut], {
  stdio: "inherit",
});

const tpl = fs.readFileSync(path.join(root, "src/template.html"), "utf8");
const bundle = fs.readFileSync(tmpOut, "utf8");
fs.unlinkSync(tmpOut);

// Pakai fungsi: sebagai string, pola "$`" atau "$&" di dalam bundle akan ikut diganti dan merusak skrip.
const html = tpl.replace("<!-- BUNDLE_SCRIPT -->", () => `<script>\n${bundle}\n</script>`);
fs.writeFileSync(path.join(root, "index.html"), html);
console.log(`Built index.html (${(html.length / 1024).toFixed(1)} KB)`);
