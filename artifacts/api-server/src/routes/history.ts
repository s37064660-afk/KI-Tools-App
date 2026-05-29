import { Router } from "express";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { chatHistoryTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const JWT_SECRET = process.env.SESSION_SECRET ?? "luna-hack-secret";

function getUserId(req: { headers: { authorization?: string } }): number | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const payload = jwt.verify(authHeader.slice(7), JWT_SECRET) as { id: number };
    return typeof payload.id === "number" ? payload.id : null;
  } catch {
    return null;
  }
}

router.get("/chat/history", async (req, res) => {
  const userId = getUserId(req);
  if (userId === null) { res.status(401).json({ error: "Kein gültiger Token." }); return; }
  try {
    const [row] = await db.select().from(chatHistoryTable).where(eq(chatHistoryTable.userId, userId));
    res.json({ messages: row?.messages ?? [] });
  } catch (err) {
    req.log.error(err, "History laden fehler");
    res.status(500).json({ error: "Serverfehler." });
  }
});

router.put("/chat/history", async (req, res) => {
  const userId = getUserId(req);
  if (userId === null) { res.status(401).json({ error: "Kein gültiger Token." }); return; }
  const { messages } = req.body as { messages?: unknown };
  if (!Array.isArray(messages)) { res.status(400).json({ error: "Ungültige Daten." }); return; }
  const trimmed = messages.slice(-200);
  try {
    await db
      .insert(chatHistoryTable)
      .values({ userId, messages: trimmed, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: chatHistoryTable.userId,
        set: { messages: trimmed, updatedAt: new Date() },
      });
    res.json({ ok: true });
  } catch (err) {
    req.log.error(err, "History speichern fehler");
    res.status(500).json({ error: "Serverfehler." });
  }
});

export default router;
