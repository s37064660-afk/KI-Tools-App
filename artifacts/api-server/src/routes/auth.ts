import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { usersTable, loginAttemptsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const OWNER_EMAIL = "s37064660@gmail.com";
const MAX_ATTEMPTS = 5;
const BAN_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const JWT_SECRET = process.env.SESSION_SECRET ?? "luna-hack-secret";

function signToken(user: { id: number; email: string; role: string }) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "30d" });
}

function getClientIp(req: Parameters<typeof router.post>[1] extends (req: infer R, ...args: unknown[]) => unknown ? R : never): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  return (req as { ip?: string }).ip ?? "unknown";
}

async function checkAndTrackAttempt(identifier: string, success: boolean): Promise<{ banned: boolean; bannedUntil?: Date }> {
  const [existing] = await db.select().from(loginAttemptsTable).where(eq(loginAttemptsTable.identifier, identifier));

  if (existing?.bannedUntil && existing.bannedUntil > new Date()) {
    return { banned: true, bannedUntil: existing.bannedUntil };
  }

  if (success) {
    if (existing) {
      await db.update(loginAttemptsTable)
        .set({ attempts: 0, bannedUntil: null, lastAttempt: new Date() })
        .where(eq(loginAttemptsTable.identifier, identifier));
    }
    return { banned: false };
  }

  const newAttempts = (existing?.attempts ?? 0) + 1;
  const shouldBan = newAttempts >= MAX_ATTEMPTS;
  const bannedUntil = shouldBan ? new Date(Date.now() + BAN_DURATION_MS) : null;

  if (existing) {
    await db.update(loginAttemptsTable)
      .set({ attempts: newAttempts, bannedUntil, lastAttempt: new Date() })
      .where(eq(loginAttemptsTable.identifier, identifier));
  } else {
    await db.insert(loginAttemptsTable).values({ identifier, attempts: newAttempts, bannedUntil, lastAttempt: new Date() });
  }

  if (shouldBan) return { banned: true, bannedUntil: bannedUntil! };
  return { banned: false };
}

router.post("/auth/register", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password || password.length < 6) {
    res.status(400).json({ error: "Ungültige Eingabe." });
    return;
  }

  try {
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
    if (existing) { res.status(409).json({ error: "E-Mail wird bereits verwendet." }); return; }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = email.toLowerCase() === OWNER_EMAIL.toLowerCase() ? "owner" : "user";

    const [user] = await db.insert(usersTable).values({
      email: email.toLowerCase(),
      passwordHash,
      role,
    }).returning();

    const token = signToken(user);
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    req.log.error(err, "Register fehler");
    res.status(500).json({ error: "Serverfehler." });
  }
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) { res.status(400).json({ error: "E-Mail und Passwort erforderlich." }); return; }

  const ip = getClientIp(req as never);

  try {
    const [ipBan] = await db.select().from(loginAttemptsTable).where(eq(loginAttemptsTable.identifier, ip));
    if (ipBan?.bannedUntil && ipBan.bannedUntil > new Date()) {
      const until = ipBan.bannedUntil.toLocaleDateString("de-DE");
      res.status(403).json({ error: `Du bist gesperrt bis ${until}. Zu viele fehlgeschlagene Versuche.` });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      const result = await checkAndTrackAttempt(ip, false);
      if (result.banned) {
        const until = result.bannedUntil!.toLocaleDateString("de-DE");
        res.status(403).json({ error: `Zu viele fehlgeschlagene Versuche. Du bist bis ${until} gesperrt.` });
      } else {
        res.status(401).json({ error: "Ungültige E-Mail oder Passwort." });
      }
      return;
    }

    if (user.bannedUntil && user.bannedUntil > new Date()) {
      const until = user.bannedUntil.toLocaleDateString("de-DE");
      res.status(403).json({ error: `Dieses Konto ist gesperrt bis ${until}.` });
      return;
    }

    await checkAndTrackAttempt(ip, true);
    const token = signToken(user);
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    req.log.error(err, "Login fehler");
    res.status(500).json({ error: "Serverfehler." });
  }
});

router.get("/auth/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) { res.status(401).json({ error: "Kein Token." }); return; }
  try {
    const payload = jwt.verify(authHeader.slice(7), JWT_SECRET) as { id: number; email: string; role: string };
    res.json({ id: payload.id, email: payload.email, role: payload.role });
  } catch {
    res.status(401).json({ error: "Ungültiger Token." });
  }
});

export default router;
