const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const output = path.join(root, "dist");
const configuredApi = (process.env.API_BASE_URL || "").trim().replace(/\/+$/, "");
const vercelBuild = process.env.VERCEL === "1";

if (vercelBuild && !configuredApi) {
  throw new Error("Set the API_BASE_URL environment variable in Vercel to your deployed backend URL.");
}
if (configuredApi) {
  let parsed;
  try {
    parsed = new URL(configuredApi);
  } catch {
    throw new Error("API_BASE_URL must be a valid absolute URL.");
  }
  if (!["https:", "http:"].includes(parsed.protocol) || (vercelBuild && parsed.protocol !== "https:")
    || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("API_BASE_URL must be an absolute HTTP(S) URL without credentials, query, or fragment; Vercel requires HTTPS.");
  }
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const item of ["index.html", "style.css", "script.js", "admin", "assets"]) {
  const source = path.join(root, item);
  if (fs.existsSync(source)) fs.cpSync(source, path.join(output, item), { recursive: true });
}
const config = `window.APP_CONFIG = Object.freeze({ apiBaseUrl: ${JSON.stringify(configuredApi)} });\n`;
fs.writeFileSync(path.join(output, "config.js"), config, "utf8");
console.log(`Frontend built in ${path.relative(root, output)}${configuredApi ? ` (API: ${configuredApi})` : ""}`);
