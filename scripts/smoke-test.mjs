import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const html = readFileSync("index.html", "utf8");
const source = readFileSync("gta_electronics_t4_san_andreas_tech_academy-3.html", "utf8");
const netlifyConfig = readFileSync("netlify.toml", "utf8");

for (const id of ["view-mission", "view-planner", "view-quiz", "view-game"]) {
  assert.ok(html.includes(`id="${id}"`), `Missing application module: ${id}`);
}
assert.ok(source.includes("<!DOCTYPE html>"), "Generated compatibility HTML is missing.");
assert.ok(!html.includes("/api/gemini"), "Gemini API endpoint remains in frontend.");
assert.ok(!html.toLowerCase().includes("firebase"), "Firebase integration remains in frontend.");
assert.ok(!html.includes("callGeminiText"), "Gemini caller remains in frontend.");
assert.ok(!html.includes('id="view-ailab"'), "AI Lab UI remains in frontend.");
assert.ok(!html.includes('id="view-crew"'), "Firebase multiplayer UI remains in frontend.");
assert.ok(!html.includes("switchTab('crew')"), "Dead Firebase profile navigation remains.");
assert.ok(!html.includes("switchTab('ailab')"), "Dead Gemini AI navigation remains.");
assert.ok(!html.includes("switchAiSubTab"), "Dead AI subtab navigation remains.");
assert.ok(!html.includes("gstatic.com/firebase"), "Firebase SDK import remains in frontend.");
assert.ok(html.includes("window.toggleRadioPlayPause"), "Local radio controls are missing.");
assert.ok(!existsSync("netlify/functions/gemini.mjs"), "Unused Gemini Netlify function remains in repository.");
assert.ok(!netlifyConfig.includes("functions ="), "Netlify config still publishes serverless functions.");
assert.ok(!netlifyConfig.includes("GEMINI_API_KEY"), "Netlify config still references Gemini credentials.");
assert.ok(!netlifyConfig.includes("firebase-config.js"), "Netlify config still references Firebase config.");
assert.ok(existsSync("vercel.json"), "Vercel configuration is missing.");
assert.ok(existsSync("scripts/generate-config.mjs"), "Static build generator is missing.");
assert.ok(existsSync("dist/index.html"), "Frontend entry point was not copied to dist.");
assert.ok(existsSync("dist/_headers"), "Static security headers were not copied to dist.");
assert.equal(readFileSync("dist/index.html", "utf8"), html, "Published index.html differs from canonical source.");
assert.equal(source, html, "Generated compatibility HTML is stale; run the build.");
assert.ok(!existsSync("dist/api/gemini.js"), "API function must not be published.");

const tempDir = mkdtempSync(join(tmpdir(), "sardep-check-"));
try {
  let inlineScriptIndex = 0;
  for (const match of html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)) {
    const code = match[1].trim();
    if (!code) continue;
    const scriptPath = join(tempDir, `inline-${inlineScriptIndex++}.mjs`);
    writeFileSync(scriptPath, code, "utf8");
    execFileSync(process.execPath, ["--check", scriptPath], { stdio: "pipe" });
  }
  for (const file of ["scripts/generate-config.mjs"]) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}

console.log("SARdep smoke test passed: offline learning modules, synchronized HTML, no Firebase/Gemini integration, static deployment wiring and JavaScript syntax are valid.");
