import OpenAI from "openai";
import { DEFAULT_CHAT_MODEL } from "@/lib/chat/constants";
import type { Provider, ServeOptions } from "@/lib/assistant/serve";

/** Groq through the OpenAI-compatible API. The key stays on the server. */
function groq(apiKey: string, model: string): Provider {
  const client = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1", maxRetries: 0 });
  return async ({ system, user, maxTokens, signal }) => {
    const r = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.2,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
    }, { signal });
    return r.choices[0]?.message?.content ?? "";
  };
}

type Flags = { ASV_OFFLINE?: string; ASV_ENABLE_PROVIDER?: string; NODE_ENV?: string };

/** Server-owned switches only. A request cannot opt in to spending credits. */
export function providerEnabled(flags: Flags) {
  return flags.ASV_OFFLINE !== "1" && (flags.ASV_ENABLE_PROVIDER === "1" ||
    (flags.NODE_ENV === "production" && flags.ASV_ENABLE_PROVIDER !== "0"));
}

export function providerOptions(): ServeOptions {
  if (!providerEnabled(process.env)) return {};
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return {};
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_CHAT_MODEL;
  return { provider: groq(key, model), model };
}
