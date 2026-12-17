import crypto from "crypto";
import { chatRepository as repo } from "../repositories/chatRepository.ts";
import env from "../config/env.ts";

const verifySignature = (rawBody, signature) => {
  // Fail closed: without a configured secret no request can be trusted.
  if (!env.tawk.webhookSecret) return false;

  const digest = crypto
    .createHmac("sha1", env.tawk.webhookSecret)
    .update(rawBody)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature || ""),
      Buffer.from(digest),
    );
  } catch {
    return false;
  }
};

export const handleTawkWebhook = async (req, res, _next) => {
  try {
    const signature = req.headers["x-tawk-signature"];
    const rawBody = req.rawBody;

    if (!verifySignature(rawBody, signature)) {
      console.warn("🚫 Tawk webhook: invalid signature");
      return res
        .status(401)
        .json({ success: false, message: "Invalid signature" });
    }

    const payload = req.body;
    const event = payload.event;

    console.log(`📨 Tawk webhook: ${event}`);

    // ------------------------------------------------------------
    // CHAT TRANSCRIPT CREATED
    // ------------------------------------------------------------
    if (event === "chat:transcript_created") {
      const chat = payload.chat;
      const visitor = chat?.visitor || {};

      if (!chat?.id) {
        return res.json({ success: true, message: "No chat id — ignored" });
      }

      let userId = null;
      if (visitor.email) {
        userId = await repo.userIdByEmail(visitor.email.toLowerCase());
      }

      const session = await repo.upsertSession(
        chat.id,
        {
          userId,
          visitorName: visitor.name || null,
          visitorEmail: visitor.email || null,
          visitorCity: visitor.city || null,
          visitorCountry: visitor.country || null,
          domain: payload.domain || null,
          referrer: payload.referrer || null,
          startedAt: payload.time ? new Date(payload.time) : null,
        },
        {
          userId,
          visitorName: visitor.name || null,
          visitorEmail: visitor.email || null,
        },
      );

      const messages = chat.messages || [];

      // the transcript replaces whatever was stored for this chat
      await repo.replaceMessages(
        session.id,
        messages.map((m) => ({
          senderType: m.sender?.t === "a" ? "agent" : m.sender?.t === "v" ? "visitor" : "system",
          senderName: m.sender?.n || null,
          message: m.msg || m.text || "",
          sentAt: m.time ? new Date(m.time) : null,
          attachments: m.attchs || null,
        })),
      );

      console.log(
        `✅ Saved chat ${chat.id} — ${messages.length} messages (user: ${userId || "anonymous"})`,
      );

      return res.json({ success: true });
    }

    // ------------------------------------------------------------
    // CHAT STARTED
    // ------------------------------------------------------------
    if (event === "chat:start") {
      const visitor = payload.visitor || {};
      let userId = null;
      if (visitor.email) {
        userId = await repo.userIdByEmail(visitor.email.toLowerCase());
      }

      await repo.upsertSession(
        payload.chatId,
        {
          userId,
          visitorName: visitor.name || null,
          visitorEmail: visitor.email || null,
          visitorCity: visitor.city || null,
          visitorCountry: visitor.country || null,
          domain: payload.domain || null,
          referrer: payload.referrer || null,
          startedAt: payload.time ? new Date(payload.time) : null,
        },
        { userId },
      );

      return res.json({ success: true });
    }

    // ------------------------------------------------------------
    // CHAT ENDED
    // ------------------------------------------------------------
    if (event === "chat:end") {
      await repo.endSession(payload.chatId, payload.time ? new Date(payload.time) : new Date());
      return res.json({ success: true });
    }

    res.json({ success: true, message: `Unhandled event: ${event}` });
  } catch (error) {
    console.error("❌ Tawk webhook error:", error);
    res.status(200).json({ success: false, message: error.message });
  }
};
