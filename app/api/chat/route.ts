import { NextResponse } from "next/server";
import OpenAI from "openai";
import { serve, type Provider } from "@/lib/assistant/serve";
import { checkRateLimit } from "@/lib/chat/rateLimit";
import { CHAT_MAX_MESSAGE_CHARS, DEFAULT_CHAT_MODEL } from "@/lib/chat/constants";

export const runtime = "nodejs";

type Msg = { role: "user" | "assistant"; content: string; focus?: string[] };

function clientIp(request: Request) {
  const xf = request.headers.get("x-forwarded-for");
  return xf ? xf.split(",")[0]!.trim() : (request.headers.get("x-real-ip") ?? "unknown");
}
function sanitize(raw: unknown): Msg[] | null {
  if (!Array.isArray(raw)) return null;
  const out: Msg[] = [];
  for (const m of raw.slice(-14)) {
    if (!m || typeof m !== "object") continue;
    const { role, content, focus } = m as Msg;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim()) continue;
    out.push({
      role,
      content: content.slice(0, CHAT_MAX_MESSAGE_CHARS),
      focus: Array.isArray(focus) ? focus.filter((f) => typeof f === "string" && f.length < 60).slice(0, 4) : undefined,
    });
  }
  return out.some((m) => m.role === "user") ? out : null;
}
/** Groq through the OpenAI-compatible API. The key stays on the server. */
function groq(apiKey: string, model: string): Provider {
  const client = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1", maxRetries: 0 });
  return async ({ system, user, maxTokens }) => {
    const r = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.2,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
    });
    return r.choices[0]?.message?.content ?? "";
  };
}

export async function POST(request: Request) {
  const limited = checkRateLimit("chat:" + clientIp(request));
  if (!limited.ok)
    return NextResponse.json(
      { error: "rate-limited", retryAfter: limited.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
  const messages = sanitize((body as { messages?: unknown })?.messages);
  if (!messages) return NextResponse.json({ error: "bad-request" }, { status: 400 });
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_CHAT_MODEL;
  // Without a key the assistant still answers from verified local knowledge.
  const reply = await serve(messages, { provider: apiKey ? groq(apiKey, model) : undefined, model });
  return NextResponse.json(reply);
}
