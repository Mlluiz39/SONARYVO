import crypto from 'node:crypto';
import type { Request, Response } from 'express';

const ADMIN_COOKIE = 'sonaryvo_admin';
const OTP_TTL_MS = 10 * 60_000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_COOLDOWN_MS = 60_000;
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60_000;

let pendingOtp: { hash: string; expiresAt: number; attempts: number } | null = null;
let lastOtpSentAt = 0;
const activeAdminSessions = new Map<string, number>();

function hmac(secret: string, value: string): string {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const cookies: Record<string, string> = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const raw = part.slice(index + 1).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(raw);
    } catch {
      cookies[name] = raw;
    }
  }
  return cookies;
}

export type AdminOtpIssue = { code: string } | { cooldownMs: number };
export type AdminOtpResult = 'ok' | 'invalid' | 'expired' | 'locked';

export function issueAdminOtp(secret: string, now = Date.now()): AdminOtpIssue {
  const cooldownRemaining = OTP_COOLDOWN_MS - (now - lastOtpSentAt);
  if (cooldownRemaining > 0) {
    return { cooldownMs: cooldownRemaining };
  }
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  pendingOtp = {
    hash: hmac(secret, `admin-otp:${code}`),
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
  };
  lastOtpSentAt = now;
  return { code };
}

export function clearAdminOtp(): void {
  pendingOtp = null;
  lastOtpSentAt = 0;
}

export function verifyAdminOtp(secret: string, rawCode: string, now = Date.now()): AdminOtpResult {
  if (!pendingOtp) return 'expired';
  if (pendingOtp.expiresAt <= now) {
    pendingOtp = null;
    return 'expired';
  }
  if (pendingOtp.attempts >= OTP_MAX_ATTEMPTS) {
    pendingOtp = null;
    return 'locked';
  }
  const code = rawCode.replace(/\D/g, '').slice(0, 6);
  const expected = hmac(secret, `admin-otp:${code}`);
  if (code.length !== 6 || !safeEqual(expected, pendingOtp.hash)) {
    pendingOtp.attempts += 1;
    if (pendingOtp.attempts >= OTP_MAX_ATTEMPTS) {
      pendingOtp = null;
      return 'locked';
    }
    return 'invalid';
  }
  pendingOtp = null;
  return 'ok';
}

export function setAdminSession(res: Response, secret: string, secure: boolean): void {
  const now = Date.now();
  for (const [sessionId, expiresAt] of activeAdminSessions) {
    if (expiresAt <= now) activeAdminSessions.delete(sessionId);
  }
  const expiresAt = now + ADMIN_SESSION_TTL_MS;
  const sessionId = crypto.randomBytes(18).toString('base64url');
  activeAdminSessions.set(sessionId, expiresAt);
  const token = `v1.${expiresAt}.${sessionId}.${hmac(secret, `admin-session:${expiresAt}:${sessionId}`)}`;
  res.cookie(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/api/admin',
    maxAge: ADMIN_SESSION_TTL_MS,
  });
}

export function clearAdminSession(
  req: Request,
  secret: string,
  res: Response,
  secure: boolean,
): void {
  const raw = parseCookies(req.headers.cookie)[ADMIN_COOKIE];
  if (raw) {
    const parts = raw.split('.');
    if (parts.length === 4 && parts[0] === 'v1') {
      const expiresAt = Number(parts[1]);
      if (
        Number.isFinite(expiresAt) &&
        safeEqual(hmac(secret, `admin-session:${expiresAt}:${parts[2]}`), parts[3])
      ) {
        activeAdminSessions.delete(parts[2]);
      }
    }
  }
  res.clearCookie(ADMIN_COOKIE, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/api/admin',
  });
}

export function hasAdminSession(req: Request, secret: string): boolean {
  const raw = parseCookies(req.headers.cookie)[ADMIN_COOKIE];
  if (!raw) return false;
  const parts = raw.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return false;
  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
  if ((activeAdminSessions.get(parts[2]) ?? 0) <= Date.now()) {
    activeAdminSessions.delete(parts[2]);
    return false;
  }
  return safeEqual(hmac(secret, `admin-session:${expiresAt}:${parts[2]}`), parts[3]);
}
