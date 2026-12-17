// ============================================================
// Browser sessions in httpOnly cookies.
//   lj_at — access token (JWT, 15 min), sent on every /api request
//   lj_rt — refresh token (JWT with a session id, 7 days), only sent to /api/auth
// Refresh rotates the session; re-using an old refresh token revokes every session of
// that user (it means the token was stolen). Bearer tokens still work for API scripts.
// ============================================================
import crypto from "crypto";
import jwt from "jsonwebtoken";
import prisma from "../config/database.js";
import env from "../config/env.ts";
import { STAFF_ROLE_SELECT, toStaffAccess } from "../services/staffAccess.ts";

export const ACCESS_COOKIE = "lj_at";
export const REFRESH_COOKIE = "lj_rt";
const ACCESS_TTL_S = 15 * 60;
const REFRESH_TTL_S = 7 * 24 * 3600;

// Front end and API sit on different sites in production (e.g. Vercel + Render), so the
// cookie must be SameSite=None + Secure there; on localhost they are the same site.
const base = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? "none" : "lax",
});

export function parseCookies(header = "") {
  const out = {};
  for (const part of String(header).split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    if (!k) continue;
    try { out[k] = decodeURIComponent(part.slice(i + 1).trim()); } catch { out[k] = part.slice(i + 1).trim(); }
  }
  return out;
}

// Was this token issued before the given moment? Uses the millisecond issue time when present
// (iat is whole seconds, so a change in the same second as sign-in would otherwise be missed).
export const issuedBefore = (payload, when) =>
  !!when && (payload.iatMs ? payload.iatMs < when.getTime() : payload.iat < Math.floor(when.getTime() / 1000));

export const signAccess = (user) =>
  jwt.sign({ userId: user.id, role: user.role, iatMs: Date.now() }, env.jwt.secret, { expiresIn: ACCESS_TTL_S });

function setCookies(res, access, refresh) {
  res.cookie(ACCESS_COOKIE, access, { ...base(), path: "/api", maxAge: ACCESS_TTL_S * 1000 });
  if (refresh) res.cookie(REFRESH_COOKIE, refresh, { ...base(), path: "/api/auth", maxAge: REFRESH_TTL_S * 1000 });
}

export function clearCookies(res) {
  res.clearCookie(ACCESS_COOKIE, { ...base(), path: "/api" });
  res.clearCookie(REFRESH_COOKIE, { ...base(), path: "/api/auth" });
}

/** Start a browser session (after login / register / password reset). Returns the access token. */
export async function startSession(req, res, user) {
  const id = crypto.randomBytes(24).toString("base64url");
  await prisma.refreshSession.create({
    data: { id, userId: user.id, expiresAt: new Date(Date.now() + REFRESH_TTL_S * 1000), userAgent: String(req.headers["user-agent"] || "").slice(0, 200) },
  });
  const refresh = jwt.sign({ userId: user.id, sid: id, type: "refresh", iatMs: Date.now() }, env.jwt.secret, { expiresIn: REFRESH_TTL_S });
  const access = signAccess(user);
  setCookies(res, access, refresh);
  return access;
}

const unauthorized = (m = "Please sign in again") => { const e = new Error(m); e.statusCode = 401; return e; };

/** Swap a valid refresh cookie for a new access + refresh pair. */
export async function rotateSession(req, res) {
  const token = parseCookies(req.headers.cookie)[REFRESH_COOKIE];
  if (!token) throw unauthorized();
  let payload;
  try { payload = jwt.verify(token, env.jwt.secret); } catch { clearCookies(res); throw unauthorized(); }
  if (payload.type !== "refresh" || !payload.sid) { clearCookies(res); throw unauthorized(); }
  const s = await prisma.refreshSession.findUnique({ where: { id: payload.sid } });
  if (!s || s.userId !== payload.userId) { clearCookies(res); throw unauthorized(); }
  if (s.revokedAt) {
    // an old token came back: someone else may hold it — end every session of this user
    await prisma.refreshSession.updateMany({ where: { userId: s.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    clearCookies(res);
    throw unauthorized("Your session was ended for safety. Please sign in again.");
  }
  if (s.expiresAt < new Date()) { clearCookies(res); throw unauthorized(); }
  const user = await prisma.user.findUnique({ where: { id: s.userId }, select: { id: true, name: true, email: true, role: true, isActive: true, passwordChangedAt: true, staffRole: STAFF_ROLE_SELECT } });
  if (!user || !user.isActive) { clearCookies(res); throw unauthorized(); }
  if (issuedBefore(payload, user.passwordChangedAt)) { clearCookies(res); throw unauthorized(); }

  const id = crypto.randomBytes(24).toString("base64url");
  await prisma.$transaction([
    prisma.refreshSession.update({ where: { id: s.id }, data: { revokedAt: new Date(), replacedBy: id } }),
    prisma.refreshSession.create({ data: { id, userId: user.id, expiresAt: new Date(Date.now() + REFRESH_TTL_S * 1000), userAgent: s.userAgent } }),
  ]);
  const refresh = jwt.sign({ userId: user.id, sid: id, type: "refresh", iatMs: Date.now() }, env.jwt.secret, { expiresIn: REFRESH_TTL_S });
  setCookies(res, signAccess(user), refresh);
  const { passwordChangedAt: _p, isActive: _a, staffRole, ...safe } = user;
  if (user.role === "ADMIN") safe.access = toStaffAccess(staffRole);
  return safe;
}

/** Sign out this browser. */
export async function endSession(req, res) {
  const token = parseCookies(req.headers.cookie)[REFRESH_COOKIE];
  if (token) {
    try {
      const p = jwt.verify(token, env.jwt.secret);
      if (p.sid) await prisma.refreshSession.updateMany({ where: { id: p.sid, revokedAt: null }, data: { revokedAt: new Date() } });
    } catch { /* already invalid */ }
  }
  clearCookies(res);
}

/** Sign out everywhere (password / email change, account reset). */
export const endAllSessions = (userId) =>
  prisma.refreshSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
