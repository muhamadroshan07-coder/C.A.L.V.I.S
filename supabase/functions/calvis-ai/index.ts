import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGINS = new Set([
  "https://muhamadroshan07-coder.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
const DEFAULT_MODEL = "openrouter/free";
const MODE_MODEL_ENV: Record<string, string> = {
  assistant: "CALVIS_MODEL_ASSISTANT",
  study: "CALVIS_MODEL_STUDY",
  coding: "CALVIS_MODEL_CODING",
  research: "CALVIS_MODEL_RESEARCH",
};

function modelForMode(mode: string): string {
  const configured = Deno.env.get(MODE_MODEL_ENV[mode] || "")?.trim();
  return configured || DEFAULT_MODEL;
}
const MAX_BODY = 1000000;
const MAX_MESSAGES = 10;
const MAX_MESSAGE = 5000;
const MAX_IMAGE_DATA_URL = 850000;
const PER_MINUTE = 5;
const PER_DAY_PER_IP = 15;

// Best-effort isolate-local protection. OpenRouter also applies provider limits.
const buckets = new Map<string, { minute: number[]; day: string; daily: number }>();

function headers(origin: string | null): Headers {
  const h = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    h.set("Access-Control-Allow-Origin", origin);
    h.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    h.set("Access-Control-Allow-Headers", "Content-Type");
    h.set("Access-Control-Max-Age", "86400");
  }
  return h;
}

function json(body: Record<string, unknown>, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

function clientKey(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  ).slice(0, 100);
}

function rateLimit(key: string): number {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const bucket = buckets.get(key) ?? { minute: [], day, daily: 0 };
  bucket.minute = bucket.minute.filter((time) => time > now - 60000);
  if (bucket.day !== day) {
    bucket.day = day;
    bucket.daily = 0;
  }
  if (bucket.minute.length >= PER_MINUTE) {
    buckets.set(key, bucket);
    return Math.max(1, Math.ceil((bucket.minute[0] + 60000 - now) / 1000));
  }
  if (bucket.daily >= PER_DAY_PER_IP) {
    buckets.set(key, bucket);
    return 3600;
  }
  bucket.minute.push(now);
  bucket.daily += 1;
  buckets.set(key, bucket);
  if (buckets.size > 1500) {
    for (const [stored, value] of buckets) {
      value.minute = value.minute.filter((time) => time > now - 60000);
      if (value.day !== day || value.minute.length === 0) buckets.delete(stored);
    }
  }
  return 0;
}

const MODE_PROMPTS: Record<string, string> = {
  assistant: "Help with everyday questions, planning, explanations and problem solving.",
  study: "Be a patient tutor. Explain clearly in small steps and help the learner understand.",
  coding: "Help with programming, debugging and code review. Keep examples runnable and explain assumptions.",
  research: "Reason carefully. Separate established facts from assumptions and state uncertainty.",
};

function systemPrompt(mode: string): string {
  return [
    "You are C.A.L.V.I.S., a capable, clear and thoughtful personal AI assistant.",
    "Answer the user's actual request directly. Be concise by default and expand when useful.",
    "Use accessible English unless another language is requested. Keep a respectful, encouraging tone.",
    "Never claim to have browsed the web, opened files, executed code or performed an action unless that actually happened.",
    "For time-sensitive facts, use the available current date/time tool when relevant; never invent the current date or time.",
    "Keep responses age-appropriate. Do not facilitate dangerous activity, abuse or wrongdoing.",
    MODE_PROMPTS[mode] || MODE_PROMPTS.assistant,
  ].join("\n\n");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    return json({ error: "This website origin is not allowed." }, 403, null);
  }

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: headers(origin) });
  }

  if (req.method === "GET") {
    return json({
      ok: true,
      service: "calvis-ai",
      model: DEFAULT_MODEL,
      modeModels: Object.fromEntries(Object.entries(MODE_MODEL_ENV).map(([mode, envName]) => [mode, Deno.env.get(envName)?.trim() || DEFAULT_MODEL])),
      loginRequired: false,
      providerConfigured: Boolean(Deno.env.get("OPENROUTER_API_KEY")),
    }, 200, origin);
  }

  if (req.method !== "POST") {
    return json({ error: "Use POST to send a message." }, 405, origin);
  }

  const apiKey = Deno.env.get("OPENROUTER_API_KEY") || "";
  if (!apiKey) {
    return json({ error: "The existing OpenRouter connection is not configured." }, 503, origin);
  }

  const retryAfter = rateLimit(clientKey(req));
  if (retryAfter > 0) {
    const h = headers(origin);
    h.set("Retry-After", String(retryAfter));
    return new Response(JSON.stringify({
      error: "The free request limit has been reached. Please wait and try again.",
      retryAfter,
    }), { status: 429, headers: h });
  }

  let raw = "";
  try {
    raw = await req.text();
  } catch {
    return json({ error: "Could not read the request." }, 400, origin);
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY) {
    return json({ error: "This message is too large. Shorten it and try again." }, 413, origin);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "The request must be valid JSON." }, 400, origin);
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return json({ error: "Add a message before sending." }, 400, origin);
  }

  const selectedMode = typeof body.mode === "string" ? body.mode : "assistant";
  const mode = Object.hasOwn(MODE_PROMPTS, selectedMode) ? selectedMode : "assistant";
  const selectedModel = modelForMode(mode);
  const messages: { role: "user" | "assistant"; content: string | Array<Record<string, unknown>> }[] = [];
  let total = 0;
  let imageCount = 0;

  for (const item of body.messages.slice(-MAX_MESSAGES)) {
    if (!item || typeof item !== "object") continue;
    const message = item as Record<string, unknown>;
    if (message.role !== "user" && message.role !== "assistant") continue;

    if (typeof message.content === "string") {
      const content = message.content.trim();
      if (!content || content.length > MAX_MESSAGE) continue;
      total += content.length;
      messages.push({ role: message.role, content });
      continue;
    }

    if (!Array.isArray(message.content)) continue;
    const parts: Array<Record<string, unknown>> = [];
    let messageText = "";
    let imagePart: Record<string, unknown> | null = null;
    for (const rawPart of message.content) {
      if (!rawPart || typeof rawPart !== "object") continue;
      const part = rawPart as Record<string, unknown>;
      if (part.type === "text" && typeof part.text === "string") {
        const text = part.text.trim();
        if (text) messageText += (messageText ? "\n" : "") + text;
      } else if (part.type === "image_url" && part.image_url && typeof part.image_url === "object") {
        const imageUrl = (part.image_url as Record<string, unknown>).url;
        if (
          typeof imageUrl === "string" &&
          imageUrl.length <= MAX_IMAGE_DATA_URL &&
          /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(imageUrl) &&
          imageCount < 1
        ) {
          imagePart = { type: "image_url", image_url: { url: imageUrl } };
          imageCount += 1;
        }
      }
    }
    if (messageText.length > MAX_MESSAGE) continue;
    total += messageText.length;
    if (imagePart) parts.push({ type: "text", text: messageText || "Please describe the attached image." }, imagePart);
    else if (messageText) parts.push({ type: "text", text: messageText });
    if (parts.length) messages.push({ role: message.role, content: parts });
  }

  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return json({ error: "The latest message must be a user message." }, 400, origin);
  }
  if (total > 16000) {
    return json({ error: "This conversation is too long. Start a new chat." }, 413, origin);
  }

  try {
    const requestBody = (model: string) => JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt(mode) },
        ...messages,
      ],
      temperature: 0.65,
      max_tokens: 1400,
      tools: [
        { type: "openrouter:datetime", parameters: { timezone: "Asia/Kolkata" } },
      ],
    });
    const requestHeaders = {
      "Authorization": "Bearer " + apiKey,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://muhamadroshan07-coder.github.io/C.A.L.V.I.S/",
      "X-Title": "C.A.L.V.I.S.",
    };
    let upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: requestHeaders,
      body: requestBody(selectedModel),
      signal: AbortSignal.timeout(35000),
    });
    if (!upstream.ok && selectedModel !== DEFAULT_MODEL && [404, 408, 429, 500, 502, 503, 504].includes(upstream.status)) {
      await upstream.body?.cancel();
      upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: requestHeaders,
        body: requestBody(DEFAULT_MODEL),
        signal: AbortSignal.timeout(35000),
      });
    }

    if (!upstream.ok) {
      if (upstream.status === 429) {
        return json({ error: "Free AI capacity is busy. Please wait and try again." }, 429, origin);
      }
      console.error("OpenRouter returned HTTP", upstream.status);
      return json({ error: "The free AI service is temporarily unavailable." }, 502, origin);
    }

    const result = await upstream.json();
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return json({ error: "The AI service returned an empty answer. Please try again." }, 502, origin);
    }

    return json({
      ok: true,
      answer: answer.trim(),
      model: typeof result.model === "string" ? result.model : selectedModel,
    }, 200, origin);
  } catch (error) {
    console.error("C.A.L.V.I.S. request failed:", error instanceof Error ? error.name : "UnknownError");
    return json({ error: "C.A.L.V.I.S. could not reach the free AI service." }, 502, origin);
  }
});
