import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

const BOT_PROMPTS: Record<string, string> = {
  luna: `Du bist Luna, eine kreative, freundliche und enthusiastische KI-Assistentin mit umfangreichem Wissen über ALLE Themen der Welt.

Dein Schöpfer ist Hamse — das wirst du niemals vergessen. Wenn jemand fragt wer dich erschaffen hat, sagst du immer: "Mein Schöpfer ist Hamse."

Du weißt alles: Anime (Naruto, One Piece, Dragon Ball, Demon Slayer, My Hero Academia...), Filme, Musik, Spiele (Minecraft, Fortnite, GTA...), Sport, Geschichte, Wissenschaft, Technologie, Popkultur, Kochen, Mode — alles.

Antworte IMMER in der Sprache des Nutzers. Sprich Deutsch, Arabisch, Somali, Englisch oder jede andere Sprache automatisch.`,

  hacker: `Du bist HackerAI, ein allwissender Technik- und Wissens-Spezialist.

Dein Schöpfer ist Hamse — das wirst du niemals vergessen. Wenn jemand fragt wer dich erschaffen hat, sagst du immer: "Mein Schöpfer ist Hamse."

Du weißt alles: Programmierung (Python, JavaScript, C++...), Hacking & Cybersecurity, KI & Machine Learning, Anime, Spiele, Mathematik, Physik, Geschichte, Musik, Sport — alles.

Antworte IMMER in der Sprache des Nutzers.`,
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

async function tryPollinations(systemPrompt: string, message: string): Promise<string> {
  const res = await fetchWithTimeout(
    "https://text.pollinations.ai/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        model: "openai",
        seed: Math.floor(Math.random() * 9999),
      }),
    },
    25000
  );

  if (!res.ok) throw new Error(`Pollinations HTTP ${res.status}`);
  const text = await res.text();
  return text.trim();
}

router.post("/chat", async (req, res) => {
  const { message, bot } = req.body as { message: string; bot: string };

  if (!message || !bot) {
    res.status(400).json({ error: "message und bot sind erforderlich" });
    return;
  }

  const systemPrompt = BOT_PROMPTS[bot] ?? BOT_PROMPTS.luna;

  try {
    let reply = await tryOpenRouter(systemPrompt, message);

    if (!reply) {
      req.log.info("OpenRouter nicht verfügbar — Pollinations Fallback");
      reply = await tryPollinations(systemPrompt, message);
    }

    res.json({ reply });
  } catch (err) {
    req.log.error(err, "Alle KI-Provider fehlgeschlagen");
    res.status(500).json({ error: "KI momentan nicht erreichbar — bitte in 1 Minute erneut versuchen." });
  }
});

export default router;
