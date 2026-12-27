import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import type { StoredOrder } from './storage';

const SESSION_COOKIE = 'sonaryvo_orders';
const MAX_ORDERS_IN_SESSION = 50;

export interface SessionOrder {
  id: string;
  nonce: string;
}

export interface OrderSession {
  expiresAt: number;
  orders: SessionOrder[];
}

export type OrderTokenCheck = 'ok' | 'expired' | 'invalid';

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

export function createOrderToken(
  secret: string,
  orderId: string,
  nonce: string,
  expiresAt: number,
): string {
  const signature = hmac(secret, `order:${orderId}:${nonce}:${expiresAt}`);
  return `v1.${expiresAt}.${signature}`;
}

export function verifyOrderToken(
  secret: string,
  orderId: string,
  nonce: string,
  token: string,
  now = Date.now(),
): OrderTokenCheck {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return 'invalid';
  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt)) return 'invalid';
  const expected = hmac(secret, `order:${orderId}:${nonce}:${expiresAt}`);
  if (!safeEqual(expected, parts[2])) return 'invalid';
  if (expiresAt <= now) return 'expired';
  return 'ok';
}

export function readOrderSession(req: Request, secret: string): OrderSession | null {
  const raw = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!raw) return null;

  const separator = raw.lastIndexOf('.');
  if (separator <= 0) return null;

  const payload = raw.slice(0, separator);
  const signature = raw.slice(separator + 1);
  if (!safeEqual(hmac(secret, `session:${payload}`), signature)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      v?: unknown;
      exp?: unknown;
      orders?: unknown;
    };
    if (
      parsed.v !== 1 ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      parsed.exp <= Date.now() ||
      !Array.isArray(parsed.orders)
    ) {
      return null;
    }
    const orders = parsed.orders
      .filter(
        (entry): entry is SessionOrder =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          typeof (entry as SessionOrder).id === 'string' &&
          typeof (entry as SessionOrder).nonce === 'string',
      )
      .slice(0, MAX_ORDERS_IN_SESSION);
    return { expiresAt: parsed.exp, orders };
  } catch {
    return null;
  }
}

function writeOrderSession(
  res: Response,
  session: OrderSession,
  secret: string,
  secure: boolean,
): void {
  const payload = Buffer.from(
    JSON.stringify({ v: 1, exp: session.expiresAt, orders: session.orders }),
    'utf8',
  ).toString('base64url');
  const value = `${payload}.${hmac(secret, `session:${payload}`)}`;
  res.cookie(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: Math.max(0, session.expiresAt - Date.now()),
  });
}

export function appendOrderToSession(
  req: Request,
  res: Response,
  orderId: string,
  nonce: string,
  secret: string,
  secure: boolean,
  sessionTtlMs: number,
): void {
  const current = readOrderSession(req, secret);
  const rest = (current?.orders || []).filter((entry) => entry.id !== orderId);
  const orders = [{ id: orderId, nonce }, ...rest].slice(0, MAX_ORDERS_IN_SESSION);
  writeOrderSession(
    res,
    { orders, expiresAt: Date.now() + sessionTtlMs },
    secret,
    secure,
  );
}

export function removeOrderFromSession(
  req: Request,
  res: Response,
  orderId: string,
  secret: string,
  secure: boolean,
): void {
  const current = readOrderSession(req, secret);
  if (!current) {
    clearOrderSession(res, secure);
    return;
  }
  const orders = current.orders.filter((entry) => entry.id !== orderId);
  if (orders.length === 0) {
    clearOrderSession(res, secure);
    return;
  }
  writeOrderSession(res, { orders, expiresAt: current.expiresAt }, secret, secure);
}

export function clearOrderSession(res: Response, secure: boolean): void {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
  });
}

export function isOrderAuthorized(
  req: Request,
  order: StoredOrder,
  secret: string,
): boolean {
  const session = readOrderSession(req, secret);
  if (!session) return false;
  const entry = session.orders.find((candidate) => candidate.id === order.id);
  return Boolean(entry && entry.nonce === order.accessNonce);
}
