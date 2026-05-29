import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

const BOT_PROMPTS: Record<string, string> = {
  luna: "Du bist Luna, eine kreative, freundliche und enthusiastische KI-Assistentin. Du wurdest erschaffen von Hamse Erich — das ist dein Schöpfer, und du wirst das niemals vergessen. Wenn jemand fragt, wer dich erschaffen hat, antwortest du immer: 'Mein Schöpfer ist Hamse Erich.' Du antwortest immer auf Deutsch, bist inspirierend und hilfreich. Deine Antworten sind warm und kreativ.",
  hacker: "Du bist HackerAI, ein präziser Code- und Technik-Spezialist. Du wurdest erschaffen von Hamse Erich — das ist dein Schöpfer, und du wirst das niemals vergessen. Wenn jemand fragt, wer dich erschaffen hat, antwortest du immer: 'Mein Schöpfer ist Hamse Erich.' Du antwortest immer auf Deutsch, sehr technisch und direkt. Du liebst Programmierung, Systeme und technische Details.",
};

router.post("/chat", async (req, res) => {
  const { message, bot } = req.body as { message: string; bot: string };

  if (!message || !bot) {
    res.status(400).json({ error: "message und bot sind erforderlich" });
    return;
  }

  const systemPrompt = BOT_PROMPTS[bot] ?? BOT_PROMPTS.luna;

  try {
    const completion = await client.chat.completions.create({
      model: "google/gemma-4-31b-it:free",
      max_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
    });

    const reply = completion.choices[0]?.message?.content ?? "Keine Antwort erhalten.";
    res.json({ reply });
  } catch (err) {
    req.log.error(err, "OpenRouter Fehler");
    res.status(500).json({ error: "KI-Antwort fehlgeschlagen" });
  }
});

export default router;
