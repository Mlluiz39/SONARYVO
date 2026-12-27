import crypto from 'node:crypto';
import type { Request, Response } from 'express';

const SESSION_COOKIE = 'sonaryvo_orders';
const SESSION_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const MAX_ORDERS_IN_SESSION = 50;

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

export function createOrderToken(secret: string, orderId: string): string {
  return hmac(secret, `order:${orderId}`);
}

export function verifyOrderToken(secret: string, orderId: string, token: string): boolean {
  if (!token) return false;
  return safeEqual(createOrderToken(secret, orderId), token);
}

export function readOrderSession(req: Request, secret: string): string[] {
  const raw = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!raw) return [];

  const separator = raw.lastIndexOf('.');
  if (separator <= 0) return [];

  const payload = raw.slice(0, separator);
  const signature = raw.slice(separator + 1);
  if (!safeEqual(hmac(secret, `session:${payload}`), signature)) return [];

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((value): value is string => typeof value === 'string' && value.length > 0)
      .slice(0, MAX_ORDERS_IN_SESSION);
  } catch {
    return [];
  }
}

function writeOrderSession(res: Response, ids: string[], secret: string, secure: boolean): void {
  const payload = Buffer.from(JSON.stringify(ids), 'utf8').toString('base64url');
  const value = `${payload}.${hmac(secret, `session:${payload}`)}`;
  res.cookie(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export function appendOrderToSession(
  req: Request,
  res: Response,
  orderId: string,
  secret: string,
  secure: boolean,
): void {
  const current = readOrderSession(req, secret);
  const next = [orderId, ...current.filter((id) => id !== orderId)].slice(
    0,
    MAX_ORDERS_IN_SESSION,
  );
  writeOrderSession(res, next, secret, secure);
}

export function clearOrderSession(res: Response, secure: boolean): void {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
  });
}

function bearerToken(req: Request): string {
  const authorization = req.headers.authorization;
  if (typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
    return authorization.slice(7).trim();
  }
  const custom = req.headers['x-order-token'];
  return typeof custom === 'string' ? custom.trim() : '';
}

export function isOrderAuthorized(req: Request, orderId: string, secret: string): boolean {
  if (readOrderSession(req, secret).includes(orderId)) return true;
  const token = bearerToken(req);
  return token.length > 0 && verifyOrderToken(secret, orderId, token);
}
