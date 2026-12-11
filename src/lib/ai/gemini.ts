import "server-only";

// Minimal client for the Google Gemini REST API (generateContent).
// Returns parsed JSON that matches the given JSON schema, or throws AiError.

export class AiError extends Error {
  constructor(message: string, readonly retryable = false) {
    super(message);
  }
}

// Main model first, then fallbacks (used when Google answers "overloaded" / "rate limited").
export function modelChain(env: Record<string, string | undefined> = process.env) {
  const main = env.GEMINI_MODEL || "gemini-3.8-flash";
  const fallbacks = (env.GEMINI_FALLBACK_MODELS ?? "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-flash-lite-latest")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return [...new Set([main, ...fallbacks])];
}

const RETRYABLE = new Set([429, 500, 503, 504]);

export type AiTurn = { role: "user" | "assistant"; text: string };

type GenerateOptions = {
  system: string;
  turns: AiTurn[];
  schema: Record<string, unknown>;
  maxOutputTokens?: number;
  timeoutMs?: number;
};

export const aiEnabled = () => Boolean(process.env.GEMINI_API_KEY);

export async function generateJson<T>({ system, turns, schema, maxOutputTokens = 2048, timeoutMs = 25_000 }: GenerateOptions): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError("AI is not configured (GEMINI_API_KEY is empty)");

  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.text }] })),
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: schema,
      maxOutputTokens,
      thinkingConfig: { thinkingLevel: "low" },
    },
  });

  // One shared time budget for all attempts, so the visitor never waits longer than timeoutMs.
  const deadline = Date.now() + timeoutMs;
  let lastError = new AiError("AI request failed");
  const models = modelChain();
  for (const [i, model] of models.entries()) {
    const left = deadline - Date.now();
    if (left < 1500) break;
    // Each model gets a fair share of the time left, so a slow overloaded model can't eat the whole budget.
    const isLast = i === models.length - 1;
    const attemptMs = isLast ? left : Math.min(left, Math.max(8000, left / (models.length - i)));
    const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(attemptMs),
        cache: "no-store",
      });
    } catch (e) {
      lastError = new AiError(`AI request failed: ${(e as Error).message}`);
      if (isLast) throw lastError;
      console.warn(`[ai] ${model} timed out or failed, trying the next model`);
      continue;
    }
    const data = await res.json().catch(() => null);
    try {
      return parseGeminiResponse<T>(res.status, data);
    } catch (e) {
      if (!(e instanceof AiError) || !e.retryable) throw e;
      lastError = e;
      console.warn(`[ai] ${model} unavailable (HTTP ${res.status}), trying the next model`);
    }
  }
  throw lastError;
}

// Pure parser, unit-tested without network.
export function parseGeminiResponse<T>(status: number, data: unknown): T {
  const d = data as {
    error?: { message?: string; status?: string };
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  } | null;
  if (!d) throw new AiError(`AI returned an invalid response (HTTP ${status})`, RETRYABLE.has(status));
  if (d.error) throw new AiError(`AI error ${status}: ${d.error.status ?? ""} ${d.error.message ?? ""}`.trim(), RETRYABLE.has(status));
  if (d.promptFeedback?.blockReason) throw new AiError(`AI blocked the message: ${d.promptFeedback.blockReason}`);
  const candidate = d.candidates?.[0];
  if (!candidate) throw new AiError("AI returned no answer");
  if (candidate.finishReason && candidate.finishReason !== "STOP") throw new AiError(`AI stopped: ${candidate.finishReason}`);
  const text = (candidate.content?.parts ?? []).filter((p) => p.text && !p.thought).map((p) => p.text).join("");
  if (!text) throw new AiError("AI answer has no text");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AiError("AI answer is not valid JSON");
  }
}
