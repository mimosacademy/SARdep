import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const html = readFileSync("index.html", "utf8");
const source = readFileSync("gta_electronics_t4_san_andreas_tech_academy-3.html", "utf8");
const functionFile = "api/gemini.js";

for (const id of ["view-mission", "view-ailab", "view-planner", "view-quiz", "view-game", "view-crew"]) {
  assert.ok(html.includes(`id="${id}"`), `Missing application module: ${id}`);
}
assert.ok(source.includes("<!DOCTYPE html>"), "Generated compatibility HTML is missing.");
assert.ok(html.includes("/firebase-config.js"), "Firebase runtime config script is not loaded.");
assert.ok(html.includes("/api/gemini"), "AI requests do not use the Vercel API route.");
assert.ok(!html.includes("/.netlify/functions/gemini"), "Legacy Netlify AI endpoint remains in the frontend.");
assert.ok(!html.includes('const apiKey = ""'), "A legacy client-side Gemini key integration remains.");
assert.ok(source.includes("PROFESSIONAL UI/UX LAYER"), "Professional UI layer is missing from the source HTML.");
assert.ok(existsSync(functionFile), "Gemini Netlify Function is missing.");
assert.ok(existsSync("vercel.json"), "Vercel configuration is missing.");
assert.ok(existsSync("scripts/generate-config.mjs"), "Firebase config generator is missing.");
assert.ok(existsSync("firestore.rules"), "Firestore security rules are missing.");
assert.ok(existsSync(".env.example"), "Safe environment example is missing.");
assert.ok(existsSync("dist/index.html"), "Frontend entry point was not copied to dist.");
assert.ok(existsSync("dist/firebase-config.js"), "Generated Firebase config was not copied to dist.");
assert.ok(existsSync("dist/_headers"), "Static security headers were not copied to dist.");
assert.equal(readFileSync("dist/index.html", "utf8"), html, "Published index.html differs from canonical source.");
assert.equal(source, html, "Generated compatibility HTML is stale; run the build.");
assert.ok(!existsSync("dist/api/gemini.js"), "Server function source must not be published as a static asset.");

const tempDir = mkdtempSync(join(tmpdir(), "sardep-check-"));
try {
  let inlineScriptIndex = 0;
  for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    const code = match[1].trim();
    if (!code) continue;
    const scriptPath = join(tempDir, `inline-${inlineScriptIndex++}.mjs`);
    writeFileSync(scriptPath, code, "utf8");
    execFileSync(process.execPath, ["--check", scriptPath], { stdio: "pipe" });
  }
  for (const file of [functionFile, "scripts/generate-config.mjs"]) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}

console.log("SARdep smoke test passed: core modules, synchronized entry point, Vercel wiring and JavaScript syntax are valid.");
