const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const MAX_PROMPT_LENGTH = 12_000;
const MAX_SYSTEM_LENGTH = 2_500;
const MAX_BODY_BYTES = 16_000;
const requestWindows = new Map();

function send(res, status, payload, extraHeaders = {}) {
  res.status(status).set({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders
  }).json(payload);
}

function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function rateLimited(req) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim()
    || req.headers["x-real-ip"]
    || "unknown";
  const now = Date.now();
  for (const [key, value] of requestWindows) {
    if (now - value.startedAt >= WINDOW_MS) requestWindows.delete(key);
  }
  const current = requestWindows.get(ip);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
  }

  const rawLength = Number(req.headers["content-length"] || 0);
  if (rawLength > MAX_BODY_BYTES) return send(res, 413, { error: "Request is too large." });
  if (!String(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    return send(res, 415, { error: "Content-Type must be application/json." });
  }
  if (!allowedOrigin(req)) return send(res, 403, { error: "Invalid request origin." });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return send(res, 503, { error: "AI service is not configured. Add GEMINI_API_KEY in Vercel environment variables." });
  if (rateLimited(req)) {
    return send(res, 429, { error: "Too many AI requests. Please wait a moment and try again." }, { "Retry-After": "60" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return send(res, 400, { error: "Invalid JSON request." }); }
  }
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const systemInstruction = typeof body?.systemInstruction === "string" ? body.systemInstruction.trim() : "";
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH || systemInstruction.length > MAX_SYSTEM_LENGTH) {
    return send(res, 400, { error: "Prompt is empty or exceeds the allowed length." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
        generationConfig: { maxOutputTokens: 2048, temperature: 0.4 }
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 400;
      return send(res, status, { error: status === 429
        ? "AI request limit reached. Please try again shortly."
        : "The AI service could not complete the request." });
    }
    const text = data?.candidates?.[0]?.content?.parts
      ?.map(part => typeof part.text === "string" ? part.text : "")
      .join("\n")
      .trim();
    if (!text) return send(res, 502, { error: "The AI service returned an empty response." });
    return send(res, 200, { text });
  } catch {
    return send(res, 502, { error: "Unable to connect to the AI service." });
  }
}
