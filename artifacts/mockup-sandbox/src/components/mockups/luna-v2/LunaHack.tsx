import { useState, useEffect, useRef } from "react";

const BOTS = {
  luna: {
    id: "luna",
    name: "Luna",
    desc: "Kreative KI-Assistentin",
    image: "https://api.dicebear.com/9.x/avataaars/svg?seed=luna&backgroundColor=b6e3f4",
    color: "#a855f7",
    glow: "rgba(168,85,247,0.4)",
    grad: "from-purple-500 to-violet-600",
    accent: "purple",
  },
  hacker: {
    id: "hacker",
    name: "HackerAI",
    desc: "Code & Technik Spezialist",
    image: "https://api.dicebear.com/9.x/avataaars/svg?seed=hacker&backgroundColor=d1d4f9",
    color: "#06b6d4",
    glow: "rgba(6,182,212,0.4)",
    grad: "from-cyan-400 to-blue-500",
    accent: "cyan",
  },
};

const DEMO_MESSAGES = [
  { id: "1", sender: "bot", botId: "luna", text: "Hallo! Ich bin Luna 🌙 Wie kann ich dir heute helfen?" },
  { id: "2", sender: "user", text: "Erkläre mir wie KI funktioniert" },
  { id: "3", sender: "bot", botId: "luna", text: "KI (Künstliche Intelligenz) funktioniert durch maschinelles Lernen — Algorithmen trainieren auf riesigen Datenmengen und erkennen Muster. Neuronale Netze ahmen das menschliche Gehirn nach und können so Texte, Bilder und Sprache verstehen. 🧠✨" },
];

function Particle({ style }: { style: React.CSSProperties }) {
  return <div className="absolute rounded-full pointer-events-none" style={style} />;
}

function ParticleField() {
  const particles = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    style: {
      width: `${Math.random() * 3 + 1}px`,
      height: `${Math.random() * 3 + 1}px`,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      background: i % 3 === 0 ? "#a855f7" : i % 3 === 1 ? "#06b6d4" : "#ffffff",
      opacity: Math.random() * 0.6 + 0.1,
      animation: `float ${Math.random() * 8 + 4}s ease-in-out infinite`,
      animationDelay: `${Math.random() * 4}s`,
    } as React.CSSProperties,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <Particle key={p.id} style={p.style} />
      ))}
    </div>
  );
}

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("demo@luna.hack");
  const [pass, setPass] = useState("123456");

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: "linear-gradient(135deg, #050510 0%, #0d0d1f 40%, #0a0818 100%)" }}
    >
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-20px) scale(1.2); opacity: 0.7; }
        }
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(168,85,247,0.3), 0 0 60px rgba(168,85,247,0.1); }
          50% { box-shadow: 0 0 40px rgba(168,85,247,0.6), 0 0 100px rgba(168,85,247,0.2); }
        }
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(400px); }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes borderGlow {
          0%, 100% { border-color: rgba(168,85,247,0.4); }
          50% { border-color: rgba(6,182,212,0.6); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes typing-dot {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-6px); opacity: 1; }
        }
      `}</style>

      <ParticleField />

      {/* Background orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 70%)", filter: "blur(40px)" }} />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />

      <div className="relative z-10 w-full max-w-sm mx-auto px-4" style={{ animation: "slideUp 0.6s ease forwards" }}>
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-20 h-20 rounded-2xl mb-4 flex items-center justify-center relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, #1a1030, #0f1a2e)", border: "1.5px solid rgba(168,85,247,0.5)", animation: "glow-pulse 3s ease-in-out infinite" }}
          >
            <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.15), rgba(6,182,212,0.1))" }} />
            <span className="text-4xl relative z-10">🌙</span>
            {/* Scan line */}
            <div className="absolute inset-x-0 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(168,85,247,0.8), transparent)", animation: "scan 3s linear infinite" }} />
          </div>
          <h1
            className="text-4xl font-black tracking-tight"
            style={{ background: "linear-gradient(135deg, #a855f7 0%, #06b6d4 50%, #a855f7 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundSize: "200% auto", animation: "shimmer 4s linear infinite" }}
          >
            Luna.hack
          </h1>
          <p className="text-sm mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>Das Premium-KI-Erlebnis</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-1 relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.3), rgba(6,182,212,0.2), rgba(168,85,247,0.1))" }}
        >
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: "rgba(10,8,20,0.9)", backdropFilter: "blur(20px)" }}
          >
            {/* Tabs */}
            <div className="flex border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
              {(["login", "register"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="flex-1 py-3.5 text-sm font-semibold transition-all relative"
                  style={{ color: tab === t ? "#a855f7" : "rgba(255,255,255,0.4)" }}
                >
                  {t === "login" ? "Anmelden" : "Registrieren"}
                  {tab === t && (
                    <div className="absolute bottom-0 left-4 right-4 h-px" style={{ background: "linear-gradient(90deg, transparent, #a855f7, transparent)" }} />
                  )}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.5)" }}>E-Mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white", animation: "borderGlow 4s ease-in-out infinite" }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.5)" }}>Passwort</label>
                <input
                  type="password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
                />
              </div>

              <button
                onClick={onLogin}
                className="w-full py-3.5 rounded-xl text-sm font-bold text-white transition-all relative overflow-hidden mt-2"
                style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7, #06b6d4)", boxShadow: "0 4px 20px rgba(168,85,247,0.4)" }}
              >
                <div className="absolute inset-0 opacity-0 hover:opacity-20 transition-opacity" style={{ background: "white" }} />
                {tab === "login" ? "Jetzt anmelden →" : "Konto erstellen →"}
              </button>
            </div>
          </div>
        </div>

        <div className="text-center mt-4">
          <p className="text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>
            Erstellt von <span style={{ color: "rgba(168,85,247,0.8)" }}>Hamse</span> • Luna.hack v2.0
          </p>
        </div>
      </div>
    </div>
  );
}

function TypingIndicator({ bot }: { bot: typeof BOTS.luna }) {
  return (
    <div className="flex items-end gap-2">
      <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border" style={{ borderColor: `${bot.color}60` }}>
        <img src={bot.image} className="w-full h-full object-cover" alt={bot.name} />
      </div>
      <div className="flex items-center gap-1 px-4 py-3 rounded-2xl rounded-bl-sm" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full"
            style={{ background: bot.color, animation: "typing-dot 1.2s ease-in-out infinite", animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

function ChatApp() {
  const [activeBot, setActiveBot] = useState<"luna" | "hacker">("luna");
  const [messages, setMessages] = useState(DEMO_MESSAGES);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bot = BOTS[activeBot];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  const send = () => {
    if (!input.trim()) return;
    const text = input;
    setInput("");
    setMessages((m) => [...m, { id: Date.now().toString(), sender: "user", text }]);
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((m) => [...m, { id: (Date.now() + 1).toString(), sender: "bot", botId: activeBot, text: `Als ${bot.name} antworte ich: Das ist eine interessante Frage! Hier ist meine Antwort auf "${text}" 🚀` }]);
    }, 1800);
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#080815" }}>
      {/* Sidebar */}
      <div
        className="w-72 flex flex-col shrink-0 relative"
        style={{ background: "rgba(12,10,28,0.95)", borderRight: "1px solid rgba(255,255,255,0.07)", backdropFilter: "blur(20px)" }}
      >
        {/* Logo header */}
        <div className="p-5 flex items-center gap-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, #1a1030, #0f1a2e)", border: "1px solid rgba(168,85,247,0.4)", boxShadow: "0 0 12px rgba(168,85,247,0.2)" }}
          >
            🌙
          </div>
          <div>
            <div
              className="font-black text-base tracking-tight"
              style={{ background: "linear-gradient(135deg, #a855f7, #06b6d4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}
            >
              Luna.hack
            </div>
            <div className="text-[10px]" style={{ color: "rgba(255,255,255,0.3)" }}>v2.0 • Premium</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Bot cards */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest mb-3 px-1" style={{ color: "rgba(255,255,255,0.3)" }}>KI Assistenten</div>
            <div className="space-y-2">
              {Object.values(BOTS).map((b) => {
                const active = activeBot === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => setActiveBot(b.id as "luna" | "hacker")}
                    className="w-full text-left rounded-2xl p-3.5 transition-all relative overflow-hidden group"
                    style={{
                      background: active ? `rgba(${b.id === "luna" ? "168,85,247" : "6,182,212"},0.12)` : "rgba(255,255,255,0.03)",
                      border: `1px solid ${active ? `${b.color}50` : "rgba(255,255,255,0.06)"}`,
                      boxShadow: active ? `0 0 20px ${b.glow}` : "none",
                    }}
                  >
                    {active && <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(ellipse at 0% 50%, ${b.color}20, transparent 70%)` }} />}
                    <div className="flex items-center gap-3 relative">
                      <div className="relative">
                        <div
                          className="w-11 h-11 rounded-xl overflow-hidden"
                          style={{ border: `2px solid ${active ? b.color : "rgba(255,255,255,0.1)"}`, boxShadow: active ? `0 0 12px ${b.glow}` : "none" }}
                        >
                          <img src={b.image} alt={b.name} className="w-full h-full object-cover" />
                        </div>
                        <div
                          className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
                          style={{ background: "#22c55e", borderColor: "#080815" }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm" style={{ color: active ? b.color : "rgba(255,255,255,0.85)" }}>{b.name}</div>
                        <div className="text-[11px] truncate" style={{ color: "rgba(255,255,255,0.4)" }}>{b.desc}</div>
                      </div>
                      {active && (
                        <div className="w-1.5 h-6 rounded-full" style={{ background: `linear-gradient(to bottom, ${b.color}, transparent)` }} />
                      )}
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
                { icon: "🎨", label: "Bild KI", color: "#a855f7" },
                { icon: "🎬", label: "Video KI", color: "#06b6d4" },
                { icon: "💻", label: "Code KI", color: "#22c55e" },
                { icon: "🌐", label: "Web suche", color: "#f59e0b" },
              ].map((tool) => (
                <button
                  key={tool.label}
                  className="rounded-xl p-3 text-left transition-all"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                >
                  <div className="text-xl mb-1">{tool.icon}</div>
                  <div className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.6)" }}>{tool.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="p-4 space-y-1.5" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <button className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all" style={{ color: "rgba(255,255,255,0.5)" }}>
            <span>🌙</span> Design ändern
          </button>
          <button className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm" style={{ color: "rgba(239,68,68,0.7)" }}>
            <span>↩</span> Abmelden
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/3 w-72 h-72 rounded-full" style={{ background: `radial-gradient(circle, ${BOTS[activeBot].glow.replace("0.4", "0.06")} 0%, transparent 70%)`, filter: "blur(60px)", transform: "translateY(-50%)" }} />
          <div className="absolute bottom-0 right-1/3 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(6,182,212,0.05) 0%, transparent 70%)", filter: "blur(60px)", transform: "translateY(50%)" }} />
        </div>

        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0 relative z-10"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(8,8,21,0.7)", backdropFilter: "blur(20px)" }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden" style={{ border: `1.5px solid ${bot.color}60`, boxShadow: `0 0 12px ${bot.glow}` }}>
              <img src={bot.image} alt={bot.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="font-bold text-sm text-white flex items-center gap-2">
                {bot.name}
                <span className="text-[10px] px-2 py-0.5 rounded-full font-normal" style={{ background: `${bot.color}20`, color: bot.color }}>Online</span>
              </div>
              <div className="text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>{bot.desc}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="w-8 h-8 rounded-xl flex items-center justify-center text-sm transition-all"
              style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
            >
              🗑
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-5 relative z-10">
          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            const msgBot = msg.botId ? BOTS[msg.botId as "luna" | "hacker"] : bot;
            return (
              <div key={msg.id} className={`flex items-end gap-2.5 ${isUser ? "justify-end" : "justify-start"}`} style={{ animation: "slideUp 0.3s ease forwards" }}>
                {!isUser && (
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0" style={{ border: `1.5px solid ${msgBot.color}50` }}>
                    <img src={msgBot.image} alt={msgBot.name} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="max-w-[70%]">
                  {!isUser && (
                    <div className="text-[11px] mb-1 px-1 font-medium" style={{ color: msgBot.color }}>{msgBot.name}</div>
                  )}
                  <div
                    className="rounded-2xl px-4 py-3 text-sm leading-relaxed"
                    style={isUser ? {
                      background: `linear-gradient(135deg, ${bot.color}, ${bot.color}cc)`,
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
                    {msg.text}
                  </div>
                </div>
                {isUser && (
                  <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-sm font-bold" style={{ background: "linear-gradient(135deg, #a855f7, #06b6d4)", color: "white" }}>H</div>
                )}
              </div>
            );
          })}
          {isTyping && <TypingIndicator bot={bot} />}
        </div>

        {/* Input */}
        <div
          className="px-4 py-4 shrink-0 relative z-10"
          style={{ borderTop: "1px solid rgba(255,255,255,0.07)", background: "rgba(8,8,21,0.85)", backdropFilter: "blur(20px)" }}
        >
          <div
            className="flex items-end gap-2 rounded-2xl p-2 transition-all"
            style={{ background: "rgba(255,255,255,0.05)", border: `1px solid ${input ? bot.color + "60" : "rgba(255,255,255,0.1)"}`, boxShadow: input ? `0 0 20px ${bot.glow}` : "none" }}
          >
            <div className="flex items-center gap-1 pb-0.5">
              {["🎨", "🎬"].map((icon) => (
                <button key={icon} className="w-8 h-8 rounded-xl flex items-center justify-center text-base transition-all" style={{ background: "rgba(255,255,255,0.06)" }}>
                  {icon}
                </button>
              ))}
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={`Frag ${bot.name} etwas...`}
              rows={1}
              className="flex-1 bg-transparent outline-none text-sm resize-none py-1.5"
              style={{ color: "white", caretColor: bot.color, lineHeight: "1.6" }}
            />
            <button
              onClick={send}
              disabled={!input.trim()}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold transition-all shrink-0"
              style={{
                background: input.trim() ? `linear-gradient(135deg, ${bot.color}, ${bot.color}cc)` : "rgba(255,255,255,0.08)",
                color: input.trim() ? "white" : "rgba(255,255,255,0.3)",
                boxShadow: input.trim() ? `0 4px 12px ${bot.glow}` : "none",
              }}
            >
              →
            </button>
          </div>
          <div className="text-center mt-2">
            <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.2)" }}>Luna.hack v2.0 • erstellt von Hamse</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LunaHack() {
  const [loggedIn, setLoggedIn] = useState(false);
  return loggedIn ? <ChatApp /> : <LoginScreen onLogin={() => setLoggedIn(true)} />;
}
