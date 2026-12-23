import { NextResponse } from "next/server";
import { serve } from "@/lib/assistant/serve";
import { isFocusId, validPlace, type Turn } from "@/lib/assistant/context";
import { checkRateLimit } from "@/lib/chat/rateLimit";
import { CHAT_MAX_MESSAGE_CHARS } from "@/lib/chat/constants";
import { providerOptions } from "./provider";

export const runtime = "nodejs";

const MAX_BYTES = 96 * 1024;
const MAX_QUESTION = 1000; // Same as the chat input and offline engine.

function clientIp(request: Request) {
  const xf = request.headers.get("x-forwarded-for");
  return xf ? xf.split(",")[0]!.trim() : (request.headers.get("x-real-ip") ?? "unknown");
}

function sanitize(raw: unknown): Turn[] | null {
  if (!Array.isArray(raw) || raw.at(-1)?.role !== "user") return null;
  const turns: Turn[] = [];
  for (const m of raw.slice(-13)) {
    if (!m || typeof m !== "object") return null;
    const { role, content, focus } = m as Turn;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim()) return null;
    if (role === "user" && content.length > MAX_QUESTION) return null;
    const ids = role === "assistant" && Array.isArray(focus)
      ? focus.slice(0, 4).filter((id) => typeof id === "string" && isFocusId(id)) : undefined;
    turns.push({ role, content: content.slice(0, CHAT_MAX_MESSAGE_CHARS), focus: ids });
  }
  return turns;
}

// Limit streamed bodies as well as requests declaring a Content-Length.
async function readBody(request: Request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "", size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new RangeError("too-large");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as { messages?: unknown; place?: unknown } | null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const limited = checkRateLimit("chat:" + clientIp(request));
  if (!limited.ok)
    return NextResponse.json(
      { error: "rate-limited", retryAfter: limited.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return NextResponse.json({ error: "bad-request" }, { status: 415 });
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    return NextResponse.json({ error: "too-large" }, { status: 413 });
  let messages: Turn[] | null;
  let place: string | undefined;
  try {
    const body = await readBody(request);
    messages = sanitize(body?.messages);
    if (validPlace(body?.place)) place = body.place;
  } catch (error) {
    if (error instanceof RangeError) return NextResponse.json({ error: "too-large" }, { status: 413 });
    messages = null;
  }
  if (!messages) return NextResponse.json({ error: "bad-request" }, { status: 400 });
  const reply = await serve(messages, { ...providerOptions(), signal: request.signal, place });
  return NextResponse.json(reply, { headers: { "Cache-Control": "no-store", "X-ASV-Mode": reply.mode } });
}
