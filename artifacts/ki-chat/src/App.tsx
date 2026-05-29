import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

/* ─── Text-to-Speech ─── */
function cleanForSpeech(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/#{1,6}\s/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, "")
    .replace(/[-–—]{2,}/g, ", ")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .trim()
    .slice(0, 500);
}

function pickVoice(voices: SpeechSynthesisVoice[], botId: string): SpeechSynthesisVoice | undefined {
  const german = voices.filter((v) => v.lang.toLowerCase().startsWith("de"));
  const pool = german.length > 0 ? german : voices;
  if (botId === "luna") {
    return (
      pool.find((v) => /anna|lisa|klara|sarah|julia|maria|petra|female|frau/i.test(v.name)) ||
      pool[0]
    );
  }
  return (
    pool.find((v) => /hans|markus|max|thomas|daniel|male|herr|stefan/i.test(v.name)) ||
    pool[0]
  );
}

function useSpeech() {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const keepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const refresh = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length > 0) voicesRef.current = v;
    };
    refresh();
    window.speechSynthesis.addEventListener("voiceschanged", refresh);
    const retry = setTimeout(refresh, 500);
    return () => {
      clearTimeout(retry);
      window.speechSynthesis.removeEventListener("voiceschanged", refresh);
      if (keepAliveRef.current) { clearInterval(keepAliveRef.current); keepAliveRef.current = null; }
      window.speechSynthesis.cancel();
    };
  }, []);

  const stopAudio = useCallback(() => {
    if (keepAliveRef.current) { clearInterval(keepAliveRef.current); keepAliveRef.current = null; }
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(null);
  }, []);

  const speak = useCallback(
    (text: string, msgId: string, botId: string) => {
      if (!window.speechSynthesis) return;
      if (speaking === msgId) {
        stopAudio();
        return;
      }
      window.speechSynthesis.cancel();

      const clean = cleanForSpeech(text);
      if (!clean) return;

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = "de-DE";
      utterance.pitch = botId === "luna" ? 1.25 : 0.75;
      utterance.rate = 1.0;
      const voice = pickVoice(voicesRef.current, botId);
      if (voice) utterance.voice = voice;
      utterance.onend = () => stopAudio();
      utterance.onerror = () => stopAudio();

      setSpeaking(msgId);
      window.speechSynthesis.speak(utterance);
      window.speechSynthesis.resume();
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
      keepAliveRef.current = setInterval(() => {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } else {
          if (keepAliveRef.current) { clearInterval(keepAliveRef.current); keepAliveRef.current = null; }
        }
      }, 10000);
    },
    [speaking, stopAudio]
  );

  return { speaking, speak, stop: stopAudio };
}

type BotId = "luna" | "hacker";

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  botId?: BotId;
  imageUrl?: string;
  videoFrames?: string[];
  timestamp: number;
}

const QUALITY = "3D render, octane render, unreal engine 5, ultra detailed, hyperrealistic, 8k, volumetric lighting, ray tracing, depth of field, vibrant colors, modern, cinematic, trending on artstation, masterpiece";

const CHAT_STORAGE_PREFIX = "ki-chat-messages";

function chatStorageKey(): string {
  const token = localStorage.getItem("ki-token");
  if (!token) return `${CHAT_STORAGE_PREFIX}:anon`;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return `${CHAT_STORAGE_PREFIX}:${payload.id ?? "anon"}`;
  } catch {
    return `${CHAT_STORAGE_PREFIX}:anon`;
  }
}

function extractImagePrompt(text: string): string {
  let p = text.trim();
  p = p.replace(/^(bitte\s+)?(kannst du\s+)?(mir\s+)?(bitte\s+)?(kannst du\s+)?/i, "");
  p = p.replace(/^(erstelle|erstell|generiere|generier|mache|mach|zeichne|zeichen|male|mal|gib mir|gibmir|zeige mir|zeig mir|create|draw|generate|paint|design|entwirf|entwerfe|show me|give me)\s+/i, "");
  p = p.replace(/^(mir\s+)?(ein|eine|einen|me|a|an|the|das|der|die)\s+/i, "");
  p = p.replace(/^(bild|bilder|foto|fotos|image|picture|zeichnung|grafik|logo|selfie|wallpaper|video|videos|clip|clips|film|filme|animation|animationen)\s+(von|vom|of|from|mit|with|über|ueber)\s+/i, "");
  p = p.replace(/^(bild|bilder|foto|fotos|image|picture|zeichnung|grafik|logo|selfie|wallpaper|video|videos|clip|clips|film|filme|animation|animationen)\s*[:,]?\s*/i, "");
  return p.trim();
}

function detectImageRequest(text: string): string | null {
  const lower = text.toLowerCase();
  const hasNoun = /\b(bild|bilder|foto|fotos|image|picture|zeichnung|grafik|logo|selfie|wallpaper)\b/.test(lower);
  const hasVerb = /\b(erstelle|erstell|generiere|generier|mache|mach|zeichne|zeichnen|create|draw|generate|paint|design|entwirf|entwerfe)\b/.test(lower);
  const directPhrase = /(bild von|bild mit|foto von|foto mit|mal mir|male mir|zeichne mir|picture of|image of|draw me|create an image|generate an image|make an image)/.test(lower);
  if (directPhrase || (hasNoun && hasVerb)) {
    const p = extractImagePrompt(text);
    return p.length > 1 ? p : text;
  }
  return null;
}

function detectVideoRequest(text: string): string | null {
  const lower = text.toLowerCase();
  const hasNoun = /\b(video|videos|clip|clips|film|filme|animation|animationen)\b/.test(lower);
  const hasVerb = /\b(erstelle|erstell|generiere|generier|mache|mach|create|generate|make|animiere|animier|dreh|drehe)\b/.test(lower);
  const directPhrase = /(video generieren|videos generieren|erstell\w*\s+(mir\s+)?(ein|einen|nen)?\s*video|mach\w*\s+(mir\s+)?(ein|einen|nen)?\s*video|generier\w*\s+(mir\s+)?(ein|einen|nen)?\s*video|dreh\w*\s+(mir\s+)?(ein|einen|nen)?\s*video|make a video|create a video|generate a video|make me a video)/.test(lower);
  if (directPhrase || (hasNoun && hasVerb)) {
    const p = extractImagePrompt(text);
    return p.length > 1 ? p : text;
  }
  return null;
}

const BOTS = {
  luna: {
    id: "luna" as BotId,
    name: "Luna",
    desc: "Kreative KI-Assistentin",
    image: "/luna-avatar.png",
    color: "#a855f7",
    glow: "rgba(168,85,247,0.35)",
    gradFrom: "#7c3aed",
    gradTo: "#a855f7",
    emoji: "🌙",
  },
  hacker: {
    id: "hacker" as BotId,
    name: "HackerAI",
    desc: "Code & Technik Spezialist",
    image: "/hacker-avatar.png",
    color: "#06b6d4",
    glow: "rgba(6,182,212,0.35)",
    gradFrom: "#0891b2",
    gradTo: "#06b6d4",
    emoji: "💻",
  },
};

const GREETINGS: Record<BotId, string[]> = {
  luna: [
    "Hey, schön dass du da bist! 🌙 Ich bin Luna. Worauf hast du heute Lust — quatschen, was erstellen oder einfach loslegen?",
    "Naa, wieder da? 💜 Ich hab schon auf dich gewartet. Erzähl, was geht bei dir?",
    "Hi! 🌙 Ich bin Luna und ehrlich richtig gut drauf heute. Was kann ich für dich tun?",
    "Hey du! ✨ Egal ob Idee, Frage, Bild oder Video — ich bin dabei. Schieß einfach los!",
    "Schön dich zu sehen! 🌙 Sag mir, was dir auf dem Herzen liegt — ich hör dir zu.",
  ],
  hacker: [
    "Yo. 💻 HackerAI am Start. Code, Technik, Bug oder ein 3D-Video — leg los, ich krieg das hin.",
    "Hey! 💻 Schön dass du da bist. Woran arbeiten wir heute?",
    "System hochgefahren. ⚡ Erzähl, was brauchst du — Code, Erklärung, Bild oder Video?",
    "Na, bereit was zu bauen? 💻 Sag mir einfach, was du im Kopf hast.",
    "Online und einsatzbereit. ⚡ Was steht an?",
  ],
};

/* ─── Particle background ─── */
function ParticleField() {
  const particles = Array.from({ length: 25 }, (_, i) => ({
    id: i,
    size: Math.random() * 3 + 1,
    left: Math.random() * 100,
    top: Math.random() * 100,
    color: i % 3 === 0 ? "#a855f7" : i % 3 === 1 ? "#06b6d4" : "#ffffff",
    opacity: Math.random() * 0.5 + 0.1,
    dur: Math.random() * 8 + 4,
    delay: Math.random() * 5,
  }));
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full lh-float"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            top: `${p.top}%`,
            background: p.color,
            opacity: p.opacity,
            "--dur": `${p.dur}s`,
            "--delay": `${p.delay}s`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/* ─── Video Slideshow ─── */
function VideoSlideshow({ frames, prompt }: { frames: string[]; prompt: string }) {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => setCurrent((p) => (p + 1) % frames.length), 900);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [playing, frames.length]);

  return (
    <div className="mt-3 rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(168,85,247,0.3)", background: "#000" }}>
      <div className="relative" style={{ paddingBottom: "56.25%" }}>
        {frames.map((url, i) => (
          <img
            key={i}
            src={url}
            alt={`Frame ${i + 1}`}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
            style={{ opacity: i === current ? 1 : 0 }}
          />
        ))}
        {/* Overlay */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 40%)" }} />
        {/* Progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ background: "rgba(255,255,255,0.1)" }}>
          <div
            className="h-full"
            style={{
              background: "linear-gradient(90deg, #a855f7, #06b6d4)",
              width: `${((current + 1) / frames.length) * 100}%`,
              transition: "width 0.9s linear",
            }}
          />
        </div>
        {/* Frame dots */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
          {frames.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className="rounded-full transition-all"
              style={{
                width: i === current ? 20 : 6,
                height: 6,
                background: i === current ? "linear-gradient(90deg, #a855f7, #06b6d4)" : "rgba(255,255,255,0.4)",
              }}
            />
          ))}
        </div>
        {/* Label */}
        <div className="absolute top-3 left-3">
          <span className="text-[10px] font-bold px-2 py-1 rounded-full" style={{ background: "rgba(168,85,247,0.8)", color: "white" }}>
            🎬 KI Video
          </span>
        </div>
      </div>
      <div
        className="flex items-center justify-between px-4 py-2.5"
        style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(10px)" }}
      >
        <button
          onClick={() => setPlaying((p) => !p)}
          className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-all"
          style={{ background: playing ? "rgba(168,85,247,0.3)" : "rgba(255,255,255,0.1)", color: "white", border: "1px solid rgba(255,255,255,0.15)" }}
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <span className="text-xs" style={{ color: "rgba(255,255,255,0.5)" }}>
          {current + 1} / {frames.length} Szenen
        </span>
        <span className="text-xs truncate max-w-[120px]" style={{ color: "rgba(255,255,255,0.3)" }}>
          &quot;{prompt}&quot;
        </span>
      </div>
    </div>
  );
}

/* ─── Login Screen ─── */
function AuthScreen({ onLogin }: { onLogin: (token: string, role: string) => void }) {
  const { toast } = useToast();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json() as { token?: string; user?: { role: string }; error?: string };
      if (!res.ok) { toast({ title: "Fehler", description: data.error ?? "Anmeldung fehlgeschlagen.", variant: "destructive" }); return; }
      localStorage.setItem("ki-token", data.token!);
      toast({ title: "Willkommen zurück! 🌙" });
      onLogin(data.token!, data.user!.role);
    } catch {
      toast({ title: "Fehler", description: "Verbindungsfehler.", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast({ title: "Fehler", description: "Passwort muss min. 6 Zeichen lang sein.", variant: "destructive" }); return; }
    if (password !== confirmPassword) { toast({ title: "Fehler", description: "Passwörter stimmen nicht überein.", variant: "destructive" }); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json() as { token?: string; user?: { role: string }; error?: string };
      if (!res.ok) { toast({ title: "Fehler", description: data.error ?? "Registrierung fehlgeschlagen.", variant: "destructive" }); return; }
      localStorage.setItem("ki-token", data.token!);
      toast({ title: "Registrierung erfolgreich! ✨" });
      onLogin(data.token!, data.user!.role);
    } catch {
      toast({ title: "Fehler", description: "Verbindungsfehler.", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 14,
    padding: "12px 16px",
    fontSize: 14,
    color: "white",
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{
        background: "#040410",
        backgroundImage: "url('/moon-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center top",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Dark overlay so text stays readable */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(180deg, rgba(4,4,16,0.55) 0%, rgba(4,4,16,0.75) 60%, rgba(4,4,16,0.92) 100%)" }} />
      <ParticleField />
      {/* Purple glow at bottom */}
      <div className="absolute pointer-events-none" style={{ bottom: "0%", left: "50%", transform: "translateX(-50%)", width: 600, height: 300, background: "radial-gradient(ellipse, rgba(168,85,247,0.18) 0%, transparent 70%)", filter: "blur(30px)" }} />

      <div className="relative z-10 w-full max-w-sm mx-auto px-4 lh-slide-up">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-20 h-20 rounded-2xl mb-4 flex items-center justify-center relative overflow-hidden lh-glow-pulse"
            style={{ background: "linear-gradient(135deg, #120e22, #0e1828)", border: "1.5px solid rgba(168,85,247,0.5)" }}
          >
            <img src="/logo.png" alt="Luna.hack" className="w-full h-full object-cover" />
            <div className="absolute inset-x-0 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(168,85,247,0.9), transparent)", animation: "lh-scan 3s linear infinite" }} />
          </div>
          <h1 className="text-4xl font-black tracking-tight lh-shimmer-text">Luna.hack</h1>
          <p className="text-sm mt-1.5" style={{ color: "rgba(255,255,255,0.35)" }}>Das Premium-KI-Erlebnis</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl p-px" style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.5), rgba(6,182,212,0.3), rgba(168,85,247,0.2))" }}>
          <div className="rounded-[15px] overflow-hidden" style={{ background: "rgba(8,8,21,0.92)", backdropFilter: "blur(20px)" }}>
            {/* Tabs */}
            <div className="flex" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              {(["login", "register"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="flex-1 py-4 text-sm font-bold transition-all relative"
                  style={{ color: tab === t ? "#a855f7" : "rgba(255,255,255,0.35)", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}
                >
                  {t === "login" ? "Anmelden" : "Registrieren"}
                  {tab === t && (
                    <div className="absolute bottom-0 left-6 right-6 h-0.5 rounded-full" style={{ background: "linear-gradient(90deg, transparent, #a855f7, transparent)" }} />
                  )}
                </button>
              ))}
            </div>

            <form onSubmit={tab === "login" ? handleLogin : handleRegister} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.45)" }}>E-Mail</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@beispiel.de" required style={inputStyle} onFocus={(e) => (e.target.style.borderColor = "rgba(168,85,247,0.6)")} onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.12)")} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.45)" }}>Passwort</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required style={inputStyle} onFocus={(e) => (e.target.style.borderColor = "rgba(168,85,247,0.6)")} onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.12)")} />
              </div>
              {tab === "register" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.45)" }}>Passwort bestätigen</label>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={inputStyle} onFocus={(e) => (e.target.style.borderColor = "rgba(168,85,247,0.6)")} onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.12)")} />
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl text-sm font-bold text-white transition-all relative overflow-hidden mt-2"
                style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7, #06b6d4)", boxShadow: "0 4px 20px rgba(168,85,247,0.4)", border: "none", cursor: loading ? "wait" : "pointer", fontFamily: "inherit", opacity: loading ? 0.75 : 1 }}
              >
                {loading ? "Bitte warten..." : (tab === "login" ? "Anmelden →" : "Konto erstellen →")}
              </button>
            </form>
          </div>
        </div>
        <p className="text-center text-xs mt-4" style={{ color: "rgba(255,255,255,0.2)" }}>
          Erstellt von <span style={{ color: "rgba(168,85,247,0.7)" }}>Hamse</span> • Luna.hack v2.0
        </p>
      </div>
    </div>
  );
}

/* ─── Main Chat App ─── */
function MainApp({ onLogout, userRole }: { onLogout: () => void; userRole: string }) {
  const { toast } = useToast();
  const storageKeyRef = useRef(chatStorageKey());
  const storageKey = storageKeyRef.current;
  const [activeBot, setActiveBot] = useState<BotId>("luna");
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(storageKeyRef.current);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (m): m is Message =>
              m && typeof m.id === "string" && typeof m.text === "string" &&
              (m.sender === "user" || m.sender === "bot")
          );
        }
      }
    } catch { /* ignore */ }
    return [];
  });
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bot = BOTS[activeBot];
  const { speaking, speak } = useSpeech();
  const isOwner = userRole === "owner";
  const isEmpty = messages.length === 0;
  const greeting = useMemo(() => {
    const arr = GREETINGS[activeBot];
    return arr[Math.floor(Math.random() * arr.length)];
  }, [activeBot, isEmpty]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-100)));
    } catch { /* ignore quota */ }
  }, [messages, storageKey]);

  const syncReadyRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("ki-token");
    if (!token) { syncReadyRef.current = true; return; }
    const localAtMount = messages;
    fetch("/api/chat/history", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { messages?: Message[] } | null) => {
        if (data && Array.isArray(data.messages)) {
          if (data.messages.length > 0) {
            setMessages(data.messages);
          } else if (localAtMount.length > 0) {
            void fetch("/api/chat/history", {
              method: "PUT",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ messages: localAtMount.slice(-200) }),
            }).catch(() => { /* ignore */ });
          }
        }
      })
      .catch(() => { /* offline — keep local cache */ })
      .finally(() => { syncReadyRef.current = true; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!syncReadyRef.current) return;
    const token = localStorage.getItem("ki-token");
    if (!token) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void fetch("/api/chat/history", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: messages.slice(-200) }),
      }).catch(() => { /* ignore */ });
    }, 1000);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [messages]);

  const handleLogout = () => {
    localStorage.removeItem("ki-auth");
    localStorage.removeItem(storageKey);
    onLogout();
  };

  const runImageGeneration = useCallback((prompt: string) => {
    setIsTyping(true);
    const seed = Math.floor(Math.random() * 99999);
    const fullPrompt = `${prompt}, ${QUALITY}`;
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=1024&height=1024&nologo=true&model=flux&enhance=true&seed=${seed}`;
    const img = new window.Image();
    img.onload = () => {
      setMessages((m) => [...m, { id: (Date.now() + 1).toString(), sender: "bot", text: "Hier ist dein Bild! ✨", botId: activeBot, imageUrl, timestamp: Date.now() }]);
      setIsTyping(false);
    };
    img.onerror = () => {
      toast({ title: "Fehler", description: "Bild konnte nicht erstellt werden.", variant: "destructive" });
      setIsTyping(false);
    };
    img.src = imageUrl;
  }, [activeBot, toast]);

  const runVideoGeneration = useCallback((prompt: string) => {
    setIsTyping(true);
    toast({ title: "Video wird erstellt...", description: "Das dauert ein paar Sekunden ⏳" });
    const scenes = [
      `${prompt}, cinematic wide establishing shot, ${QUALITY}`,
      `${prompt}, close-up detail, dramatic lighting, ${QUALITY}`,
      `${prompt}, dynamic action, motion, ${QUALITY}`,
      `${prompt}, golden hour, warm tones, ${QUALITY}`,
      `${prompt}, aerial drone shot, epic scale, ${QUALITY}`,
      `${prompt}, emotional finale, depth of field, ${QUALITY}`,
    ];
    const seed = Math.floor(Math.random() * 9999);
    const frameUrls = scenes.map((s, i) =>
      `https://image.pollinations.ai/prompt/${encodeURIComponent(s)}?width=1024&height=576&nologo=true&model=flux&enhance=true&seed=${seed + i * 1337}`
    );
    const loadFrame = (url: string) =>
      new Promise<string | null>((resolve) => {
        const img = new window.Image();
        const timer = setTimeout(() => resolve(null), 45000);
        img.onload = () => { clearTimeout(timer); resolve(url); };
        img.onerror = () => { clearTimeout(timer); resolve(null); };
        img.src = url;
      });
    void Promise.all(frameUrls.map(loadFrame)).then((results) => {
      const ok = results.filter((u): u is string => u !== null);
      if (ok.length === 0) {
        toast({ title: "Fehler", description: "Video konnte nicht erstellt werden.", variant: "destructive" });
        setIsTyping(false);
        return;
      }
      setMessages((m) => [...m, { id: (Date.now() + 1).toString(), sender: "bot", text: `Dein KI-Video ist fertig! 🎬`, botId: activeBot, videoFrames: ok, timestamp: Date.now() }]);
      setIsTyping(false);
    });
  }, [activeBot, toast]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isTyping) return;
    const text = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    const userMsg: Message = { id: Date.now().toString(), sender: "user", text, timestamp: Date.now() };
    setMessages((m) => [...m, userMsg]);

    const videoPrompt = detectVideoRequest(text);
    if (videoPrompt) {
      runVideoGeneration(videoPrompt);
      return;
    }

    const imagePrompt = detectImageRequest(text);
    if (imagePrompt) {
      runImageGeneration(imagePrompt);
      return;
    }

    setIsTyping(true);
    try {
      const history = messages
        .filter((m) => m.sender === "user" || (m.sender === "bot" && !m.imageUrl && !m.videoFrames))
        .slice(-10)
        .map((m) => ({ role: m.sender === "user" ? "user" : "assistant" as const, content: m.text }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, bot: activeBot, history }),
      });
      const data = await res.json() as { reply?: string; error?: string };
      setMessages((m) => [...m, { id: (Date.now() + 1).toString(), sender: "bot", text: data.reply ?? data.error ?? "Keine Antwort erhalten.", botId: activeBot, timestamp: Date.now() }]);
    } catch {
      setMessages((m) => [...m, { id: (Date.now() + 1).toString(), sender: "bot", text: "Verbindungsfehler — bitte versuche es erneut.", botId: activeBot, timestamp: Date.now() }]);
    } finally {
      setIsTyping(false);
    }
  }, [input, isTyping, activeBot, messages, runImageGeneration, runVideoGeneration]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  const generateImage = () => {
    const prompt = window.prompt("Beschreibe das Bild das du möchtest:");
    if (!prompt) return;
    setMessages((m) => [...m, { id: Date.now().toString(), sender: "user", text: `🎨 Bild generieren: ${prompt}`, timestamp: Date.now() }]);
    runImageGeneration(prompt);
  };

  const generateVideo = () => {
    const prompt = window.prompt("Beschreibe das Video das du möchtest:");
    if (!prompt) return;
    setMessages((m) => [...m, { id: Date.now().toString(), sender: "user", text: `🎬 Video generieren: ${prompt}`, timestamp: Date.now() }]);
    runVideoGeneration(prompt);
  };

  const formatTime = (ts: number) => new Date(ts).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="p-5 flex items-center gap-3 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 lh-glow-pulse" style={{ border: "1px solid rgba(168,85,247,0.4)" }}>
          <img src="/logo.png" alt="Luna.hack" className="w-full h-full object-cover" />
        </div>
        <div>
          <div className="font-black text-base lh-shimmer-text">Luna.hack</div>
          <div className="text-[10px]" style={{ color: "rgba(255,255,255,0.3)" }}>v2.0 • Premium</div>
        </div>
        <button onClick={() => setSidebarOpen(false)} className="ml-auto md:hidden w-7 h-7 flex items-center justify-center rounded-lg" style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.6)", border: "none", cursor: "pointer" }}>✕</button>
      </div>

      {/* Bots */}
      <div className="flex-1 overflow-y-auto lh-scrollbar p-4 space-y-5">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest mb-3 px-1" style={{ color: "rgba(255,255,255,0.3)" }}>KI Assistenten</div>
          <div className="space-y-2">
            {Object.values(BOTS).map((b) => {
              const active = activeBot === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => { setActiveBot(b.id); setSidebarOpen(false); }}
                  className="w-full text-left rounded-2xl p-3.5 transition-all relative overflow-hidden"
                  style={{
                    background: active ? `${b.color}18` : "rgba(255,255,255,0.03)",
                    border: `1px solid ${active ? `${b.color}55` : "rgba(255,255,255,0.07)"}`,
                    boxShadow: active ? `0 0 24px ${b.glow}` : "none",
                    cursor: "pointer",
                  }}
                >
                  {active && <div className="absolute inset-0 opacity-25" style={{ background: `radial-gradient(ellipse at 0% 50%, ${b.color}30, transparent 70%)` }} />}
                  <div className="flex items-center gap-3 relative">
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-xl overflow-hidden" style={{ border: `2px solid ${active ? b.color : "rgba(255,255,255,0.1)"}`, boxShadow: active ? `0 0 14px ${b.glow}` : "none" }}>
                        <img src={b.image} alt={b.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2" style={{ background: "#22c55e", borderColor: "#080815" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm" style={{ color: active ? b.color : "rgba(255,255,255,0.85)" }}>{b.name}</div>
                      <div className="text-[11px] truncate" style={{ color: "rgba(255,255,255,0.4)" }}>{b.desc}</div>
                    </div>
                    {active && <div className="w-1.5 h-7 rounded-full shrink-0" style={{ background: `linear-gradient(to bottom, ${b.color}, transparent)` }} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tools */}
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest mb-3 px-1" style={{ color: "rgba(255,255,255,0.3)" }}>KI Tools</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: "🎨", label: "Bild KI", action: generateImage, color: "#a855f7" },
              { icon: "🎬", label: "Video KI", action: generateVideo, color: "#06b6d4" },
            ].map((tool) => (
              <button
                key={tool.label}
                onClick={() => { tool.action(); setSidebarOpen(false); }}
                className="rounded-xl p-3.5 text-left transition-all"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", cursor: "pointer" }}
              >
                <div className="text-2xl mb-1.5">{tool.icon}</div>
                <div className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.65)" }}>{tool.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* New Chat */}
        <button
          onClick={() => { setMessages([]); setSidebarOpen(false); }}
          className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", cursor: "pointer" }}
        >
          + Neuer Chat
        </button>
      </div>

      {/* Bottom */}
      <div className="p-4 space-y-2 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        {/* Owner badge */}
        {isOwner && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.15), rgba(6,182,212,0.1))", border: "1px solid rgba(168,85,247,0.3)" }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "white", boxShadow: "0 2px 10px rgba(168,85,247,0.5)" }}>
              H
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold" style={{ color: "white" }}>Hamse</div>
              <div className="text-[10px] font-semibold" style={{ color: "#a855f7" }}>👑 Owner</div>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all"
          style={{ color: "rgba(239,68,68,0.75)", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}
        >
          <span>↩</span> Abmelden
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#080815" }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 md:hidden" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }} onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div
        className={`fixed md:static inset-y-0 left-0 z-40 md:z-auto w-72 flex flex-col shrink-0 transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
        style={{ background: "rgba(10,8,22,0.97)", borderRight: "1px solid rgba(255,255,255,0.07)", backdropFilter: "blur(20px)" }}
      >
        {sidebarContent}
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col relative overflow-hidden min-w-0">
        {/* Background orbs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute" style={{ top: "-20%", left: "20%", width: 400, height: 400, background: `radial-gradient(circle, ${bot.glow.replace("0.35", "0.06")} 0%, transparent 70%)`, filter: "blur(60px)", transition: "background 0.5s" }} />
          <div className="absolute" style={{ bottom: "-20%", right: "20%", width: 350, height: 350, background: "radial-gradient(circle, rgba(6,182,212,0.04) 0%, transparent 70%)", filter: "blur(60px)" }} />
        </div>

        {/* Header */}
        <div
          className="flex items-center justify-between px-4 md:px-6 py-3.5 shrink-0 relative z-10"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(8,8,21,0.8)", backdropFilter: "blur(20px)" }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="w-9 h-9 flex items-center justify-center rounded-xl md:hidden shrink-0"
              style={{ background: "rgba(255,255,255,0.07)", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.7)", fontSize: 18 }}
            >
              ☰
            </button>
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0" style={{ border: `1.5px solid ${bot.color}60`, boxShadow: `0 0 14px ${bot.glow}` }}>
              <img src={bot.image} alt={bot.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="font-bold text-sm text-white flex items-center gap-2">
                {bot.name}
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ background: `${bot.color}22`, color: bot.color }}>● Online</span>
              </div>
              <div className="text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>{bot.desc}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={generateImage}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all hidden sm:flex"
              style={{ background: "rgba(168,85,247,0.1)", border: "1px solid rgba(168,85,247,0.2)", cursor: "pointer" }}
              title="Bild generieren"
            >
              🎨
            </button>
            <button
              onClick={generateVideo}
              className="w-9 h-9 rounded-xl items-center justify-center text-lg transition-all hidden sm:flex"
              style={{ background: "rgba(6,182,212,0.1)", border: "1px solid rgba(6,182,212,0.2)", cursor: "pointer", display: "flex" }}
              title="Video generieren"
            >
              🎬
            </button>
            <button
              onClick={() => setMessages([])}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm transition-all"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", cursor: "pointer", color: "rgba(255,255,255,0.5)" }}
              title="Chat leeren"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto lh-scrollbar px-4 md:px-6 py-5 space-y-5 relative z-10">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center space-y-6 py-16 px-2">
              <div className="w-20 h-20 rounded-2xl overflow-hidden lh-glow-pulse mx-auto" style={{ border: `2px solid ${bot.color}50` }}>
                <img src={bot.image} alt={bot.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex items-end gap-2.5 lh-msg-in w-full max-w-md">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0" style={{ border: `1.5px solid ${bot.color}50` }}>
                  <img src={bot.image} alt={bot.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] mb-1 px-1 font-semibold" style={{ color: bot.color }}>{bot.name}</div>
                  <div
                    className="rounded-2xl px-4 py-3 text-sm leading-relaxed break-words"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      color: "rgba(255,255,255,0.9)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "18px 18px 18px 4px",
                    }}
                  >
                    <p className="whitespace-pre-wrap">{greeting}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
                {["Was kannst du?", "Erkläre KI", "Erstell ein Bild", "Mach ein Video"].map((hint) => (
                  <button
                    key={hint}
                    onClick={() => setInput(hint)}
                    className="text-xs px-3 py-2 rounded-xl transition-all text-left"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)", cursor: "pointer" }}
                  >
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.sender === "user";
              const msgBot = msg.botId ? BOTS[msg.botId] : bot;
              return (
                <div key={msg.id} className={`flex items-end gap-2.5 lh-msg-in ${isUser ? "justify-end" : "justify-start"}`}>
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full overflow-hidden shrink-0" style={{ border: `1.5px solid ${msgBot.color}50` }}>
                      <img src={msgBot.image} alt={msgBot.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="max-w-[78%] min-w-0">
                    {!isUser && <div className="text-[11px] mb-1 px-1 font-semibold" style={{ color: msgBot.color }}>{msgBot.name}</div>}
                    <div
                      className="rounded-2xl px-4 py-3 text-sm leading-relaxed break-words"
                      style={isUser ? {
                        background: `linear-gradient(135deg, ${bot.gradFrom}, ${bot.gradTo})`,
                        color: "white",
                        borderRadius: "18px 18px 4px 18px",
                        boxShadow: `0 4px 20px ${bot.glow}`,
                      } : {
                        background: "rgba(255,255,255,0.06)",
                        color: "rgba(255,255,255,0.9)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "18px 18px 18px 4px",
                      }}
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      {msg.imageUrl && (
                        <div className="mt-3 rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.15)" }}>
                          <img src={msg.imageUrl} alt="Generiertes Bild" className="w-full h-auto" />
                        </div>
                      )}
                      {msg.videoFrames && msg.videoFrames.length > 0 && (
                        <VideoSlideshow frames={msg.videoFrames} prompt={msg.text.replace("Dein KI-Video ist fertig! 🎬", "").trim()} />
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 px-1" style={{ justifyContent: isUser ? "flex-end" : "flex-start" }}>
                      <span className="text-[10px]" style={{ color: "rgba(255,255,255,0.25)" }}>{formatTime(msg.timestamp)}</span>
                      {!isUser && !msg.imageUrl && !msg.videoFrames && (
                        <button
                          onClick={() => speak(msg.text, msg.id, msg.botId ?? activeBot)}
                          title={speaking === msg.id ? "Stoppen" : "Vorlesen"}
                          style={{
                            background: speaking === msg.id ? `${msgBot.color}30` : "rgba(255,255,255,0.07)",
                            border: `1px solid ${speaking === msg.id ? msgBot.color : "rgba(255,255,255,0.12)"}`,
                            borderRadius: "50%",
                            width: 22,
                            height: 22,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            transition: "all 0.2s",
                            flexShrink: 0,
                          }}
                        >
                          {speaking === msg.id ? (
                            <svg width="10" height="10" viewBox="0 0 10 10" fill={msgBot.color}>
                              <rect x="1" y="1" width="3" height="8" rx="1"/>
                              <rect x="6" y="1" width="3" height="8" rx="1"/>
                            </svg>
                          ) : (
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="rgba(255,255,255,0.5)">
                              <polygon points="2,1 9,5 2,9"/>
                            </svg>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  {isUser && (
                    <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold" style={{ background: `linear-gradient(135deg, ${bot.gradFrom}, ${bot.gradTo})`, color: "white", boxShadow: `0 2px 10px ${bot.glow}` }}>
                      H
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isTyping && (
            <div className="flex items-end gap-2.5">
              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0" style={{ border: `1.5px solid ${bot.color}50` }}>
                <img src={bot.image} alt={bot.name} className="w-full h-full object-cover" />
              </div>
              <div className="px-4 py-3.5 rounded-2xl flex items-center gap-1.5" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "18px 18px 18px 4px" }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="w-2 h-2 rounded-full lh-typing-dot" style={{ background: bot.color, animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div
          className="px-4 md:px-6 py-4 shrink-0 relative z-10"
          style={{ borderTop: "1px solid rgba(255,255,255,0.07)", background: "rgba(8,8,21,0.88)", backdropFilter: "blur(20px)" }}
        >
          <div
            className="flex items-end gap-2 rounded-2xl p-2 transition-all"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: `1px solid ${input.trim() ? `${bot.color}70` : "rgba(255,255,255,0.1)"}`,
              boxShadow: input.trim() ? `0 0 24px ${bot.glow}` : "none",
              transition: "all 0.2s",
            }}
          >
            {/* Inline tool buttons */}
            <div className="flex items-center gap-1 pb-0.5 shrink-0">
              <button onClick={generateImage} className="w-8 h-8 rounded-xl flex items-center justify-center text-base transition-all" style={{ background: "rgba(168,85,247,0.12)", border: "none", cursor: "pointer" }} title="Bild KI">🎨</button>
              <button onClick={generateVideo} className="w-8 h-8 rounded-xl flex items-center justify-center text-base transition-all" style={{ background: "rgba(6,182,212,0.12)", border: "none", cursor: "pointer" }} title="Video KI">🎬</button>
            </div>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder={`Frag ${bot.name} etwas...`}
              rows={1}
              className="flex-1 bg-transparent outline-none text-sm resize-none py-1.5 lh-scrollbar"
              style={{ color: "white", caretColor: bot.color, lineHeight: "1.6", fontFamily: "inherit", border: "none", maxHeight: 120 }}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base shrink-0 transition-all"
              style={{
                background: input.trim() && !isTyping ? `linear-gradient(135deg, ${bot.gradFrom}, ${bot.gradTo})` : "rgba(255,255,255,0.08)",
                color: input.trim() && !isTyping ? "white" : "rgba(255,255,255,0.25)",
                boxShadow: input.trim() && !isTyping ? `0 4px 14px ${bot.glow}` : "none",
                border: "none",
                cursor: input.trim() && !isTyping ? "pointer" : "default",
                transition: "all 0.2s",
              }}
            >
              →
            </button>
          </div>
          <p className="text-center text-[10px] mt-2" style={{ color: "rgba(255,255,255,0.2)" }}>
            KI kann Fehler machen • Luna.hack v2.0 by Hamse
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Root ─── */
export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState("user");

  useEffect(() => {
    document.documentElement.classList.add("dark");
    const token = localStorage.getItem("ki-token");
    if (token) {
      fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.ok ? r.json() : null)
        .then((data: { role?: string } | null) => {
          if (data) { setUserRole(data.role ?? "user"); setIsLoggedIn(true); }
          else { localStorage.removeItem("ki-token"); }
        })
        .catch(() => localStorage.removeItem("ki-token"));
    }
  }, []);

  const handleLogin = (token: string, role: string) => {
    localStorage.setItem("ki-token", token);
    setUserRole(role);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem(chatStorageKey());
    localStorage.removeItem("ki-token");
    setIsLoggedIn(false);
    setUserRole("user");
  };

  return (
    <>
      {isLoggedIn
        ? <MainApp onLogout={handleLogout} userRole={userRole} />
        : <AuthScreen onLogin={handleLogin} />}
      <Toaster />
    </>
  );
}
