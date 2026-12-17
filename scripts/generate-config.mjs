import { copyFileSync, mkdirSync, rmSync } from "node:fs";

// SARdep is now a self-contained static learning app; no Firebase/Gemini config is generated.
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
copyFileSync("index.html", "dist/index.html");
copyFileSync("index.html", "gta_electronics_t4_san_andreas_tech_academy-3.html");
copyFileSync("_headers", "dist/_headers");
console.log("SARdep: static build ready; no Gemini API key or Firebase configuration required.");
