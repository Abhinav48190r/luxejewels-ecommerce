// Encrypts PANs taken at checkout (AES-256-GCM). Stored as "v1:<iv>:<tag>:<ciphertext>" in base64.
// The key is PAN_ENCRYPTION_KEY. In development without one, a key is derived from JWT_SECRET so
// checkout still works; production refuses to store a PAN without a real key.
import crypto from "crypto";
import env from "../config/env.ts";
import { unavailable } from "./errors.ts";

let warned = false;
function key(): Buffer {
  if (env.panKey) return /^[0-9a-f]{64}$/i.test(env.panKey) ? Buffer.from(env.panKey, "hex") : Buffer.from(env.panKey, "base64");
  if (env.isProduction) throw unavailable("PAN can't be stored securely on this server yet. Please contact us to place this order.");
  if (!warned) { console.warn("⚠️  PAN_ENCRYPTION_KEY not set: using a development key derived from JWT_SECRET"); warned = true; }
  return crypto.createHash("sha256").update(`pan:${env.jwt.secret}`).digest();
}

export function encryptPan(pan: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(pan, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}

/** For tax filings and audits (a script with the key); the app itself never shows a full PAN. */
export function decryptPan(stored: string): string {
  const [v, iv, tag, data] = stored.split(":");
  if (v !== "v1" || !iv || !tag || !data) throw new Error("Unknown PAN format");
  const d = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8");
}
