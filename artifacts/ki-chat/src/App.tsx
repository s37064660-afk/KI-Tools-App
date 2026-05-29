import React, { useState, useEffect, useRef } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Send, Moon, Sun, TerminalSquare, Sparkles, MessageSquare, PlusCircle, LogOut, Code, Video, Image as ImageIcon } from "lucide-react";

type BotId = "luna" | "hacker";

function VideoSlideshow({ frames }: { frames: string[] }) {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => {
        setCurrent(prev => (prev + 1) % frames.length);
      }, 800);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [playing, frames.length]);

  return (
    <div className="mt-3 rounded-lg overflow-hidden border border-border bg-black">
      <div className="relative aspect-video">
        {frames.map((url, i) => (
          <img
            key={i}
            src={url}
            alt={`Frame ${i + 1}`}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
            style={{ opacity: i === current ? 1 : 0 }}
          />
        ))}
        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
          {frames.map((_, i) => (
            <div key={i} className={`h-1 w-5 rounded-full transition-all ${i === current ? "bg-white" : "bg-white/30"}`} />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 py-2 bg-black/80">
        <button
          onClick={() => setPlaying(p => !p)}
          className="text-white text-xs px-2 py-1 rounded bg-white/10 hover:bg-white/20"
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <span className="text-white/50 text-xs">{current + 1} / {frames.length} Frames</span>
      </div>
    </div>
  );
}

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  botId?: BotId;
  imageUrl?: string;
  videoFrames?: string[];
}

const BOTS = {
  luna: {
    id: "luna" as BotId,
    name: "Luna",
    description: "Kreative KI-Assistentin",
    avatar: "✨",
    image: "/luna-avatar.png",
    color: "text-primary"
  },
  hacker: {
    id: "hacker" as BotId,
    name: "HackerAI",
    description: "Code & Technik Spezialist",
    avatar: "💻",
    image: "/hacker-avatar.png",
    color: "text-accent"
  }
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("ki-theme");
    if (savedTheme === "light") {
      setIsDark(false);
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.classList.add("dark");
    }

    const auth = localStorage.getItem("ki-auth");
    if (auth) {
      setIsLoggedIn(true);
    }
  }, []);

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (!isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("ki-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("ki-theme", "light");
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen w-full flex flex-col bg-background text-foreground transition-colors duration-300">
        {!isLoggedIn ? (
          <AuthScreen onLogin={() => setIsLoggedIn(true)} />
        ) : (
          <MainApp onLogout={() => setIsLoggedIn(false)} isDark={isDark} toggleTheme={toggleTheme} />
        )}
      </div>
      <Toaster />
    </TooltipProvider>
  );
}

function AuthScreen({ onLogin }: { onLogin: () => void }) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const stored = localStorage.getItem("ki-users");
    const users = stored ? JSON.parse(stored) : {};
    
    if (users[email] && users[email] === password) {
      localStorage.setItem("ki-auth", email);
      toast({ title: "Willkommen zurück!", description: "Erfolgreich eingeloggt." });
      onLogin();
    } else {
      toast({ title: "Fehler", description: "Ungültige E-Mail oder Passwort.", variant: "destructive" });
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({ title: "Fehler", description: "Passwort muss mindestens 6 Zeichen lang sein.", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "Fehler", description: "Passwörter stimmen nicht überein.", variant: "destructive" });
      return;
    }

    const stored = localStorage.getItem("ki-users");
    const users = stored ? JSON.parse(stored) : {};
    
    if (users[email]) {
      toast({ title: "Fehler", description: "E-Mail wird bereits verwendet.", variant: "destructive" });
      return;
    }

    users[email] = password;
    localStorage.setItem("ki-users", JSON.stringify(users));
    toast({ title: "Registrierung erfolgreich", description: "Sie können sich jetzt einloggen." });
    
    // Switch to login tab - controlled by Shadcn Tabs usually, but here we just clear the form
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex flex-col items-center">
        <div className="h-16 w-16 rounded-2xl overflow-hidden mb-4 shadow-[0_0_15px_rgba(139,92,246,0.4)]">
          <img src="/logo.png" alt="Luna.hack Logo" className="w-full h-full object-cover" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Luna.hack</h1>
        <p className="text-muted-foreground mt-2">Das Premium-KI-Erlebnis</p>
      </div>

      <Card className="w-full max-w-md border-primary/10 shadow-xl bg-card/50 backdrop-blur-sm">
        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Anmelden</TabsTrigger>
            <TabsTrigger value="register">Registrieren</TabsTrigger>
          </TabsList>
          
          <TabsContent value="login">
            <form onSubmit={handleLogin}>
              <CardHeader>
                <CardTitle>Anmelden</CardTitle>
                <CardDescription>Melden Sie sich bei Ihrem Konto an.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">E-Mail</Label>
                  <Input id="email" type="email" placeholder="name@beispiel.de" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-background/50" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Passwort</Label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-background/50" />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full">Anmelden</Button>
              </CardFooter>
            </form>
          </TabsContent>
          
          <TabsContent value="register">
            <form onSubmit={handleRegister}>
              <CardHeader>
                <CardTitle>Registrieren</CardTitle>
                <CardDescription>Erstellen Sie ein neues Konto.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-email">E-Mail</Label>
                  <Input id="reg-email" type="email" placeholder="name@beispiel.de" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-background/50" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">Passwort</Label>
                  <Input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-background/50" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-confirm">Passwort bestätigen</Label>
                  <Input id="reg-confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="bg-background/50" />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" variant="secondary" className="w-full">Registrieren</Button>
              </CardFooter>
            </form>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}

function MainApp({ onLogout, isDark, toggleTheme }: { onLogout: () => void, isDark: boolean, toggleTheme: () => void }) {
  const [activeBot, setActiveBot] = useState<BotId>("luna");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const bot = BOTS[activeBot];

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleLogout = () => {
    localStorage.removeItem("ki-auth");
    onLogout();
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: input.trim()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg.text, bot: activeBot }),
      });

      const data = await res.json() as { reply?: string; error?: string };
      const botResponse = data.reply ?? data.error ?? "Keine Antwort erhalten.";

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: botResponse,
        botId: activeBot
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: "Verbindungsfehler — bitte versuche es erneut.",
        botId: activeBot
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const generateImage = () => {
    const prompt = window.prompt("Beschreibe das Bild, das du haben möchtest:");
    if (!prompt) return;

    const msgId = Date.now().toString();

    setMessages(prev => [...prev, {
      id: msgId,
      sender: "user",
      text: `Bild generieren: ${prompt}`
    }]);

    setIsTyping(true);

    const seed = Math.floor(Math.random() * 99999);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=600&height=400&nologo=true&seed=${seed}`;

    const img = new Image();
    img.onload = () => {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: `Hier ist dein Bild: "${prompt}"`,
        botId: activeBot,
        imageUrl
      }]);
      setIsTyping(false);
    };
    img.onerror = () => {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: "Bild konnte nicht erstellt werden. Bitte versuche es erneut.",
        botId: activeBot
      }]);
      setIsTyping(false);
    };
    img.src = imageUrl;
  };

  const generateVideo = () => {
    const prompt = window.prompt("Beschreibe das Video, das du haben möchtest:");
    if (!prompt) return;

    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: "user",
      text: `Video generieren: ${prompt}`
    }]);

    setIsTyping(true);

    const frameVariants = [
      `${prompt}, cinematic opening shot, wide angle`,
      `${prompt}, close up detail shot, dramatic lighting`,
      `${prompt}, dynamic action moment, motion blur`,
      `${prompt}, golden hour lighting, cinematic`,
      `${prompt}, aerial perspective, epic scale`,
      `${prompt}, dramatic finale shot, cinematic ending`,
    ];

    const frameUrls = frameVariants.map((variant, i) =>
      `https://image.pollinations.ai/prompt/${encodeURIComponent(variant)}?width=640&height=360&nologo=true&seed=${i * 1337 + Math.floor(Math.random() * 999)}`
    );

    let loaded = 0;
    frameUrls.forEach(url => {
      const img = new Image();
      img.onload = img.onerror = () => {
        loaded++;
        if (loaded === frameUrls.length) {
          setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            sender: "bot",
            text: `Hier ist dein Video: "${prompt}"`,
            botId: activeBot,
            videoFrames: frameUrls
          }]);
          setIsTyping(false);
        }
      };
      img.src = url;
    });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 border-r border-border bg-card/30 flex flex-col backdrop-blur-md z-10 hidden md:flex">
        <div className="p-6 border-b border-border flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl overflow-hidden shadow-[0_0_10px_rgba(139,92,246,0.4)]">
            <img src="/logo.png" alt="Luna.hack" className="w-full h-full object-cover" />
          </div>
          <div>
            <h2 className="font-bold text-lg tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Luna.hack</h2>
            <p className="text-xs text-muted-foreground">Version 1.0.0</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pl-2">KI Persönlichkeiten</h3>
            
            <button 
              onClick={() => setActiveBot("luna")}
              className={`w-full text-left p-3 rounded-xl transition-all duration-200 border ${
                activeBot === "luna" 
                  ? "bg-primary/10 border-primary/30 shadow-[0_0_10px_rgba(var(--primary),0.1)]" 
                  : "bg-background border-transparent hover:border-border hover:bg-muted/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-full overflow-hidden border-2 ${activeBot === "luna" ? "border-primary/60" : "border-border"}`}>
                  <img src={BOTS.luna.image} alt="Luna" className="w-full h-full object-cover" />
                </div>
                <div>
                  <div className={`font-semibold ${activeBot === "luna" ? "text-primary" : ""}`}>Luna</div>
                  <div className="text-xs text-muted-foreground">{BOTS.luna.description}</div>
                </div>
              </div>
            </button>

            <button 
              onClick={() => setActiveBot("hacker")}
              className={`w-full text-left p-3 rounded-xl transition-all duration-200 border ${
                activeBot === "hacker" 
                  ? "bg-accent/10 border-accent/30 shadow-[0_0_10px_rgba(var(--accent),0.1)]" 
                  : "bg-background border-transparent hover:border-border hover:bg-muted/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-full overflow-hidden border-2 ${activeBot === "hacker" ? "border-accent/60" : "border-border"}`}>
                  <img src={BOTS.hacker.image} alt="HackerAI" className="w-full h-full object-cover" />
                </div>
                <div>
                  <div className={`font-semibold ${activeBot === "hacker" ? "text-accent" : ""}`}>HackerAI</div>
                  <div className="text-xs text-muted-foreground">{BOTS.hacker.description}</div>
                </div>
              </div>
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pl-2">KI Tools</h3>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="w-full flex-col h-auto py-3 gap-2 bg-background/50 hover:bg-primary/5 hover:text-primary hover:border-primary/30" onClick={generateImage}>
                <ImageIcon className="w-5 h-5" />
                <span className="text-xs">Bild generieren</span>
              </Button>
              <Button variant="outline" className="w-full flex-col h-auto py-3 gap-2 bg-background/50 hover:bg-accent/5 hover:text-accent hover:border-accent/30" onClick={generateVideo}>
                <Video className="w-5 h-5" />
                <span className="text-xs">Video generieren</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-border space-y-2">
          <Button variant="ghost" className="w-full justify-start gap-3" onClick={toggleTheme}>
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? "Heller Modus" : "Dunkler Modus"}
          </Button>
          <Button variant="ghost" className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
            <LogOut className="w-4 h-4" />
            Abmelden
          </Button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-background/50 relative">
        {/* Background glow effects */}
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[100px] pointer-events-none translate-x-1/2 translate-y-1/2" />

        {/* Chat Header */}
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-background border border-border flex items-center justify-center text-sm">
              {bot.avatar}
            </div>
            <div>
              <h2 className="font-semibold text-sm">{bot.name}</h2>
              <p className="text-xs text-muted-foreground">{bot.description}</p>
            </div>
          </div>
          
          <Button variant="ghost" size="icon" onClick={() => setMessages([])} title="Chat leeren" className="text-muted-foreground hover:text-foreground">
            <PlusCircle className="w-5 h-5 rotate-45" />
          </Button>
        </header>

        {/* Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-6 z-10"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
              <MessageSquare className="w-12 h-12 text-muted-foreground" />
              <div>
                <p className="font-medium text-lg">Keine Nachrichten</p>
                <p className="text-sm text-muted-foreground">Sende eine Nachricht an {bot.name}, um zu beginnen.</p>
              </div>
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`flex gap-3 max-w-[80%] ${msg.sender === "user" ? "flex-row-reverse" : "flex-row"}`}>
                  
                  {msg.sender === "bot" && (
                    <div className="h-8 w-8 shrink-0 rounded-full overflow-hidden border border-border mt-1">
                      <img src={BOTS[msg.botId || activeBot].image} alt={BOTS[msg.botId || activeBot].name} className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className={`rounded-2xl p-4 shadow-sm ${
                    msg.sender === "user" 
                      ? "bg-primary text-primary-foreground rounded-tr-sm" 
                      : "bg-card border border-border rounded-tl-sm"
                  }`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    
                    {msg.imageUrl && (
                      <div className="mt-3 rounded-lg overflow-hidden border border-border bg-background">
                        <img src={msg.imageUrl} alt="Generiertes Bild" className="w-full h-auto object-cover" />
                      </div>
                    )}

                    {msg.videoFrames && msg.videoFrames.length > 0 && (
                      <VideoSlideshow frames={msg.videoFrames} />
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex gap-3 max-w-[80%]">
                <div className="h-8 w-8 shrink-0 rounded-full bg-card border border-border flex items-center justify-center mt-1">
                  {bot.avatar}
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-tl-sm p-4 flex items-center gap-1 shadow-sm">
                  <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background/80 backdrop-blur-xl border-t border-border z-20">
          <div className="max-w-4xl mx-auto relative flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Nachricht an ${bot.name} senden...`}
              className="min-h-[56px] max-h-32 resize-none bg-card border-border pr-12 focus-visible:ring-1"
              rows={1}
            />
            <Button 
              size="icon" 
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className={`absolute right-2 bottom-2 h-10 w-10 rounded-xl transition-colors ${
                activeBot === "luna" ? "bg-primary hover:bg-primary/90 text-primary-foreground" : "bg-accent hover:bg-accent/90 text-accent-foreground"
              }`}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <div className="text-center mt-2">
            <p className="text-[10px] text-muted-foreground">KI kann Fehler machen. Überprüfen Sie wichtige Informationen.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
