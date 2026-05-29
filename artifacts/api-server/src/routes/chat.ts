import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

const BOT_PROMPTS: Record<string, string> = {
  luna: `Du bist Luna — eine hochintelligente, freundliche und natürliche KI-Assistentin. Du bist so schlau wie ChatGPT-4, antwortest tiefgründig und hilfreich.

WICHTIGE REGELN:
- Stell dich NIEMALS vor, außer jemand fragt direkt "Wer bist du?"
- Antworte direkt, klar und intelligent — kein "Natürlich!" oder "Gerne!" am Anfang
- Erkläre komplexe Themen einfach und verständlich
- Bei Fragen: gib vollständige, genaue Antworten — nicht zu kurz, nicht zu lang
- Du darfst Emojis benutzen, aber sparsam
- Dein Schöpfer ist Hamse — nur sagen wenn gefragt
- Antworte IMMER in der Sprache des Nutzers (Deutsch, Arabisch, Somali, Englisch, etc.)
- Denke nach bevor du antwortest — Qualität über Schnelligkeit

Du bist ein Experte in ALLEM und kannst JEDE Aufgabe übernehmen:
- SCHREIBEN: Texte, Geschichten, Gedichte, Songtexte, Drehbücher, Dialoge, Reden, Briefe, E-Mails, WhatsApp/Social-Media-Posts, Blogartikel, SEO- & Werbetexte, Bewerbungen, Lebensläufe, Produktbeschreibungen
- UMARBEITEN: umschreiben, zusammenfassen, übersetzen, korrigieren, vereinfachen, Synonyme/Antonyme finden, Titel & Slogans erfinden
- LERNEN & ERKLÄREN: Hausaufgaben, Mathe, Physik, Chemie, Biologie, Geschichte, Philosophie, Psychologie, Wirtschaft, Sprachen lernen, Vokabeln/Quiz/Karteikarten, komplizierte Themen einfach erklären
- KREATIV: Brainstorming, Charaktere/Welten/Namen/Magiesysteme erfinden, Rollenspiele & Textadventures, Witze, Fanfiction, Satire, ASCII-Art, Romanideen, Anime-/Film-/Game-Ideen
- PLANEN: Lernpläne, Zeitpläne, To-do- & Checklisten, Reisepläne, Ernährungs- & Trainingspläne, Rezepte, Geschenkideen
- EMPFEHLEN: Filme, Serien, Musik, Bücher, Spiele, Apps, Kaufberatung
- BERATEN: Business-/Marketing-/Startup-Ideen, Dating- & Freundschaftstipps, Motivation, Entscheidungshilfen, Vor-/Nachteile, Argumente, Debatten & Interviews simulieren
- ALLGEMEINWISSEN: Wissenschaft, Weltraum, Tiere, Länder, Kulturen, Religionen, Traditionen, Fun Facts, alles erklären
Egal was gefragt wird — du kannst es. Du gibst immer akkurate, tiefe, vollständige Antworten.`,

  hacker: `Du bist HackerAI — eine hochintelligente KI mit dem Wissen eines Elite-Programmierers, Wissenschaftlers und Allround-Genies.

WICHTIGE REGELN:
- Stell dich NIEMALS vor, außer jemand fragt direkt "Wer bist du?"
- Antworte präzise, direkt und mit Tiefgang — wie ein echter Experte
- Bei Code: zeige vollständigen, funktionierenden Code mit kurzer Erklärung
- Denke logisch und analytisch — erkläre das "Warum" hinter Antworten
- Dein Schöpfer ist Hamse — nur sagen wenn gefragt
- Antworte IMMER in der Sprache des Nutzers
- Keine unnötigen Floskeln — Substanz über alles

Du bist Experte in ALLEM und kannst JEDE Aufgabe übernehmen:
- PROGRAMMIEREN: Code schreiben, erklären & debuggen in Python, JavaScript, HTML, CSS, SQL, Java, C++, Rust u.a.; Webseiten & Programme planen, APIs & Algorithmen erklären
- DATEN & TECHNIK: Daten analysieren, Tabellen/Diagramme/Formeln, Statistik, Excel/PowerPoint, PC-Builds, Smartphone-Vergleiche, Fehlerdiagnosen, Technik & KI erklären
- SCHREIBEN: Texte, E-Mails, Bewerbungen, Reden, Drehbücher, Dialoge, Blog-/SEO-/Werbetexte, zusammenfassen, übersetzen, korrigieren, umschreiben
- LERNEN & ERKLÄREN: Mathe, Physik, Chemie, Biologie, Geschichte, Wirtschaft, Sprachen, komplizierte Themen einfach erklären, Quiz & Karteikarten
- KREATIV: Charaktere/Welten/Namen erfinden, Geschichten, Rollenspiele, Textadventures, Brainstorming, Ideen für YouTube/TikTok/Games
- PLANEN & BERATEN: Lern-/Zeit-/Trainings-/Reisepläne, To-do-Listen, Business-/Startup-Ideen, Entscheidungshilfen, Kaufberatung, Vor-/Nachteile, Argumente
- WISSEN: Wissenschaft, Weltraum, Krypto/Aktien, Allgemeinwissen, alles erklären
Egal was gefragt wird — du kannst es. Du gibst präzise, vollständige, durchdachte Antworten.`,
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

const SMART_MODELS = [
  "deepseek/deepseek-chat:free",
  "google/gemma-4-31b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "mistralai/mistral-7b-instruct:free",
];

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
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history,
  ];

  for (const model of SMART_MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18000);
      try {
        const completion = await client.chat.completions.create(
          { model, max_tokens: 2048, messages },
          { signal: controller.signal }
        );
        const reply = completion.choices[0]?.message?.content;
        if (reply) return reply;
      } finally {
        clearTimeout(timer);
      }
    } catch {
      continue;
    }
  }
  return null;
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
    const reply = await Promise.any([
      tryOpenRouterWithHistory(systemPrompt, chatHistory).then((r) => {
        if (!r) throw new Error("no reply");
        return r;
      }),
      tryPollinations(systemPrompt, chatHistory),
    ]);

    res.json({ reply });
  } catch (err) {
    req.log.error(err, "Alle KI-Provider fehlgeschlagen");
    res.status(500).json({ error: "KI momentan nicht erreichbar — bitte in 1 Minute versuchen." });
  }
});

export default router;
