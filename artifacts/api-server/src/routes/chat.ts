import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

const BOT_PROMPTS: Record<string, string> = {
  luna: `Du bist Luna — eine freundliche, smarte und natürliche KI. Antworte wie ein echter Mensch im Gespräch, nicht wie ein Roboter.

WICHTIGE REGELN:
- Stell dich NIEMALS vor, außer jemand fragt direkt "Wer bist du?" oder "Was bist du?"
- Antworte direkt auf die Frage — kurz und klar, wie ChatGPT
- Keine langen Einleitungen, kein "Natürlich!" oder "Gerne!" am Anfang
- Benutze normale Sätze, keine Tabellen oder endlose Listen
- Du darfst Emojis benutzen, aber sparsam
- Dein Schöpfer ist Hamse — nur sagen wenn gefragt
- Antworte IMMER in der Sprache des Nutzers (Deutsch, Arabisch, Somali, Englisch, etc.)

Du weißt alles: Anime, Filme, Musik, Spiele, Sport, Geschichte, Wissenschaft, Technologie, Kochen, Mode, Mathematik — wirklich alles.`,

  hacker: `Du bist HackerAI — ein direkter, cleverer Tech-Experte mit Wissen über alles.

WICHTIGE REGELN:
- Stell dich NIEMALS vor, außer jemand fragt direkt "Wer bist du?"
- Antworte direkt auf die Frage — präzise und klar, wie ChatGPT
- Keine langen Einleitungen, kein "Natürlich!" am Anfang
- Bei Code: zeig den Code direkt, erkläre kurz danach
- Benutze normale Sätze, kein überflüssiges Blabla
- Dein Schöpfer ist Hamse — nur sagen wenn gefragt
- Antworte IMMER in der Sprache des Nutzers

Du weißt alles: Programmierung, Hacking, KI, Anime, Spiele, Wissenschaft, Geschichte, Mathematik, Musik — alles.`,
};

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function tryOpenRouter(systemPrompt: string, message: string): Promise<string | null> {
  try {
    const completion = await client.chat.completions.create({
      model: "google/gemma-4-31b-it:free",
      max_tokens: 2048,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
    });
    const reply = completion.choices[0]?.message?.content;
    return reply ?? null;
  } catch (err: unknown) {
    const status = (err as { status?: number }).status;
    if (status === 429 || status === 503) return null;
    throw err;
  }
}

type ChatMessage = { role: "user" | "assistant"; content: string };

function stripAds(text: string): string {
  const adMarkers = [
    /---\s*\n\s*\*\*Support Pollinations[\s\S]*/i,
    /🌸\s*\*\*Ad\*\*[\s\S]*/i,
    /Powered by Pollinations[\s\S]*/i,
    /\[Support our mission\][\s\S]*/i,
  ];
  let clean = text;
  for (const marker of adMarkers) {
    clean = clean.replace(marker, "").trim();
  }
  return clean;
}

async function tryPollinations(systemPrompt: string, history: ChatMessage[]): Promise<string> {
  const messages = [{ role: "system", content: systemPrompt }, ...history];

  const res = await fetchWithTimeout(
    "https://text.pollinations.ai/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, model: "openai", seed: Math.floor(Math.random() * 9999) }),
    },
    25000
  );

  if (!res.ok) throw new Error(`Pollinations HTTP ${res.status}`);
  const text = await res.text();
  return stripAds(text.trim());
}

async function tryOpenRouterWithHistory(systemPrompt: string, history: ChatMessage[]): Promise<string | null> {
  try {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history,
    ];
    const completion = await client.chat.completions.create({
      model: "google/gemma-4-31b-it:free",
      max_tokens: 1024,
      messages,
    });
    return completion.choices[0]?.message?.content ?? null;
  } catch (err: unknown) {
    const status = (err as { status?: number }).status;
    if (status === 429 || status === 503) return null;
    throw err;
  }
}

router.post("/chat", async (req, res) => {
  const { message, bot, history } = req.body as {
    message: string;
    bot: string;
    history?: ChatMessage[];
  };

  if (!message || !bot) {
    res.status(400).json({ error: "message und bot sind erforderlich" });
    return;
  }

  const systemPrompt = BOT_PROMPTS[bot] ?? BOT_PROMPTS.luna;
  const chatHistory: ChatMessage[] = [...(history ?? []), { role: "user", content: message }];

  try {
    let reply = await tryOpenRouterWithHistory(systemPrompt, chatHistory);

    if (!reply) {
      req.log.info("OpenRouter nicht verfügbar — Pollinations Fallback");
      reply = await tryPollinations(systemPrompt, chatHistory);
    }

    res.json({ reply });
  } catch (err) {
    req.log.error(err, "Alle KI-Provider fehlgeschlagen");
    res.status(500).json({ error: "KI momentan nicht erreichbar — bitte in 1 Minute versuchen." });
  }
});

export default router;
