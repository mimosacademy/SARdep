const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const MAX_PROMPT_LENGTH = 12_000;
const MAX_SYSTEM_LENGTH = 2_500;
const MAX_BODY_BYTES = 16_000;
const requestWindows = new Map();

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    },
    body: JSON.stringify(payload)
  };
}

function isAllowedOrigin(event) {
  const origin = event.headers?.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const requestHost = event.headers?.["x-forwarded-host"] || event.headers?.host;
    return Boolean(requestHost && originHost === requestHost);
  } catch {
    return false;
  }
}

function isRateLimited(event) {
  const ip = event.headers?.["x-nf-client-connection-ip"]
    || event.headers?.["client-ip"]
    || "unknown";
  const now = Date.now();
  for (const [key, value] of requestWindows) if (now - value.startedAt >= WINDOW_MS) requestWindows.delete(key);
  const current = requestWindows.get(ip);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
}

export default async (request, context) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers: { "Content-Type": "application/json", "Allow": "POST", "Cache-Control": "no-store" }
    });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return json(413, { error: "Request is too large." });
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json(415, { error: "Content-Type must be application/json." });
  }

  const apiKey = Netlify.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "AI service is not configured. Add GEMINI_API_KEY in Netlify environment variables." }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }

  if (!isAllowedOrigin({ headers: Object.fromEntries(request.headers.entries()) })) {
    return new Response(JSON.stringify({ error: "Invalid request origin." }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }

  const eventLike = { headers: Object.fromEntries(request.headers.entries()) };
  if (isRateLimited(eventLike)) {
    return new Response(JSON.stringify({ error: "Too many AI requests. Please wait a moment and try again." }), {
      status: 429,
      headers: { "Content-Type": "application/json", "Retry-After": "60", "Cache-Control": "no-store" }
    });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON request." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }

  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const systemInstruction = typeof body?.systemInstruction === "string" ? body.systemInstruction.trim() : "";
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH || systemInstruction.length > MAX_SYSTEM_LENGTH) {
    return new Response(JSON.stringify({ error: "Prompt is empty or exceeds the allowed length." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }

  const model = Netlify.env.get("GEMINI_MODEL") || "gemini-2.5-flash";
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
      return new Response(JSON.stringify({
        error: status === 429
          ? "AI request limit reached. Please try again shortly."
          : "The AI service could not complete the request."
      }), {
        status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }

    const text = data?.candidates?.[0]?.content?.parts
      ?.map(part => typeof part.text === "string" ? part.text : "")
      .join("\n")
      .trim();

    if (!text) {
      return new Response(JSON.stringify({ error: "The AI service returned an empty response." }), {
        status: 502,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }

    return new Response(JSON.stringify({ text }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  } catch {
    return new Response(JSON.stringify({ error: "Unable to connect to the AI service." }), {
      status: 502,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
  }
};
