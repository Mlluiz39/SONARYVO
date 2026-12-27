import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  clearAdminOtp,
  clearAdminSession,
  hasAdminSession,
  issueAdminOtp,
  setAdminSession,
  verifyAdminOtp,
} from './server/adminAuth';
import {
  createLicenseClient,
  type AdminInstallation,
  type AdminLicense,
  type CreatedLicense,
} from './server/licensing';
import { createMailerFromEnv } from './server/mailer';
import {
  appendOrderToSession,
  clearOrderSession,
  createOrderToken,
  isOrderAuthorized,
  readOrderSession,
  removeOrderFromSession,
  verifyOrderToken,
} from './server/session';
import {
  type PaymentMode,
  type StoredOrder,
  closeStorage,
  deleteOrder,
  getApprovedOrdersNeedingWork,
  getApprovedLiveOrders,
  getCancelledOrdersWithActiveLicense,
  getAllOrders,
  getOrder,
  getOrderByPaymentId,
  getOrdersByEmail,
  getOrdersByIds,
  getPendingLiveOrders,
  initStorage,
  upsertOrder,
} from './server/storage';
import type { OrderRecord, PixPaymentStatus } from './src/types/app';
import type {
  AdminCourtesyOrderResponse,
  AdminOrder,
  AdminOrderDetailResponse,
  AdminOrdersResponse,
  AdminSummary,
} from './src/types/admin';

dotenv.config();

const ROOT_DIR = process.cwd();
const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
const HOST = (process.env.HOST || '127.0.0.1').trim();

const PRODUCT_PRICE_BRL = 39.9;
const PRODUCT_VERSION = 'v0.5.2';
const APK_FILENAME = 'SONARYVO-0.5.2.apk';
const APK_PATH = path.resolve(
  ROOT_DIR,
  (process.env.APK_PATH || path.join('release', APK_FILENAME)).trim(),
);
const PRODUCT_APK_SIZE = (() => {
  try {
    return fs.statSync(APK_PATH).size;
  } catch {
    return 0;
  }
})();
const PRODUCT_SIZE =
  PRODUCT_APK_SIZE > 0
    ? `${(PRODUCT_APK_SIZE / 1_000_000).toFixed(1).replace('.', ',')} MB`
    : '18,3 MB';
const SUPPORT_EMAIL = (process.env.SUPPORT_EMAIL || 'mlluizdevtech@gmail.com').trim();

function readDays(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 90) return fallback;
  return Math.floor(parsed);
}

const ACCESS_LINK_TTL_DAYS = readDays('ACCESS_LINK_TTL_DAYS', 7);
const SESSION_TTL_DAYS = readDays('SESSION_TTL_DAYS', 30);
const ACCESS_LINK_TTL_MS = ACCESS_LINK_TTL_DAYS * 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
const RECONCILE_INTERVAL_MS = Math.max(
  1_000,
  Math.floor((Number(process.env.RECONCILE_INTERVAL_SECONDS) || 30) * 1000),
);
const REFUND_CHECK_INTERVAL_MS = Math.max(
  1_000,
  Math.floor((Number(process.env.REFUND_CHECK_INTERVAL_SECONDS) || 60) * 1000),
);

const MERCADO_PAGO_TOKEN = (process.env.MERCADO_PAGO_ACCESS_TOKEN || '').trim();
const MERCADO_PAGO_WEBHOOK_SECRET = (process.env.MERCADO_PAGO_WEBHOOK_SECRET || '').trim();
const MERCADO_PAGO_API_BASE = (
  process.env.MERCADO_PAGO_API_BASE || 'https://api.mercadopago.com'
)
  .trim()
  .replace(/\/+$/, '');

function resolvePaymentMode(): PaymentMode {
  const configured = (process.env.PAYMENT_MODE || '').trim().toLowerCase();
  if (configured) {
    if (configured === 'live' || configured === 'demo' || configured === 'unavailable') {
      return configured;
    }
    throw new Error(`PAYMENT_MODE inválido: "${configured}". Use live, demo ou unavailable.`);
  }
  if (MERCADO_PAGO_TOKEN) return 'live';
  return IS_PROD ? 'unavailable' : 'demo';
}

const PAYMENT_MODE = resolvePaymentMode();
const IS_LIVE = PAYMENT_MODE === 'live';

let TOKEN_SECRET = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();
if (!TOKEN_SECRET) {
  if (IS_PROD && IS_LIVE) {
    throw new Error('DOWNLOAD_TOKEN_SECRET é obrigatório em produção.');
  }
  TOKEN_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn(
    '[config] DOWNLOAD_TOKEN_SECRET ausente; usando segredo temporário (links caem ao reiniciar).',
  );
}

const APP_URL = (() => {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (IS_LIVE) {
    throw new Error('APP_URL é obrigatório para pagamentos reais.');
  }
  return `http://localhost:${PORT}`;
})();

const LICENSE_SERVER_URL = (
  process.env.LICENSE_SERVER_URL || 'https://sonaryvo-licenses.mlluizdevtech.workers.dev'
).trim();
const LICENSE_ADMIN_TOKEN = (process.env.LICENSE_ADMIN_TOKEN || '').trim();
const licenseClient = createLicenseClient(LICENSE_SERVER_URL, LICENSE_ADMIN_TOKEN);
const mailer = createMailerFromEnv();
const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL ||
  SUPPORT_EMAIL ||
  'mlluizdevtech@gmail.com'
)
  .trim()
  .toLowerCase();
const ADMIN_SESSION_SECRET = crypto
  .createHmac('sha256', TOKEN_SECRET)
  .update('sonaryvo-admin-session')
  .digest('hex');

if (IS_LIVE) {
  if (!MERCADO_PAGO_TOKEN) {
    throw new Error('MERCADO_PAGO_ACCESS_TOKEN é obrigatório no modo live.');
  }
  if (IS_PROD && !APP_URL.startsWith('https://')) {
    throw new Error('APP_URL precisa usar https:// no modo live em produção.');
  }
  if (!licenseClient.configured) {
    throw new Error('LICENSE_ADMIN_TOKEN e LICENSE_SERVER_URL são obrigatórios no modo live.');
  }
  if (!mailer.configured) {
    throw new Error('SMTP_USER/SMTP_PASS são obrigatórios para enviar licenças no modo live.');
  }
  if (IS_PROD && process.env.MAIL_TRANSPORT === 'json') {
    throw new Error('MAIL_TRANSPORT=json não é permitido em produção.');
  }
  if (!MERCADO_PAGO_WEBHOOK_SECRET) {
    console.warn(
      '[config] MERCADO_PAGO_WEBHOOK_SECRET ausente; a entrega usará consulta ativa ao Mercado Pago.',
    );
  }
}

const DATA_DIR = path.resolve(ROOT_DIR, (process.env.DATA_DIR || 'data').trim());
initStorage(DATA_DIR);

const CPF_DIGITS = (raw: unknown): string =>
  typeof raw === 'string' ? raw.replace(/\D/g, '').slice(0, 11) : '';

function isValidCpf(digits: string): boolean {
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let index = 0; index < 9; index += 1) {
    sum += Number(digits[index]) * (10 - index);
  }
  let check = (sum * 10) % 11;
  if (check === 10) check = 0;
  if (check !== Number(digits[9])) return false;
  sum = 0;
  for (let index = 0; index < 10; index += 1) {
    sum += Number(digits[index]) * (11 - index);
  }
  check = (sum * 10) % 11;
  if (check === 10) check = 0;
  return check === Number(digits[10]);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function formatDateBR(timestamp = Date.now()): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(timestamp));
}

function generateOrderId(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SN-${year}-${suffix}`;
}

const DEMO_LICENSE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';

function generateDemoLicenseKey(): string {
  const segment = () =>
    Array.from(
      { length: 4 },
      () => DEMO_LICENSE_ALPHABET[crypto.randomInt(0, DEMO_LICENSE_ALPHABET.length)],
    ).join('');
  return `DEMO-${segment()}-${segment()}-${segment()}-${segment()}`;
}

function mapMpStatus(status: string | undefined): PixPaymentStatus {
  switch (status) {
    case 'approved':
      return 'aprovado';
    case 'cancelled':
    case 'rejected':
    case 'refunded':
    case 'charged_back':
      return 'cancelado';
    case 'expired':
      return 'expirado';
    default:
      return 'pendente';
  }
}

function toPublicOrder(order: StoredOrder): OrderRecord {
  return {
    id: order.id,
    date: order.date,
    method: order.method,
    amount: order.amount,
    status: order.status,
    licenseKey: order.status === 'aprovado' ? order.licenseKey || '' : '',
    version: order.version,
    fileSize: order.fileSize,
    buyer: {
      name: order.buyer.name,
      email: order.buyer.email,
      cpf: order.buyer.cpfLast4 ? `***.***.***-${order.buyer.cpfLast4}` : '',
    },
    pixCode: order.pixCode,
    ...(order.qrCodeBase64 ? { qrCodeBase64: order.qrCodeBase64 } : {}),
    expiresAt: order.expiresAt,
    mode: order.mode,
    emailSent: Boolean(order.emailSentAt),
  };
}

function buildDemoPixCode(orderId: string, amount: number): string {
  const cleanId = orderId.replace(/[^A-Z0-9]/g, '');
  return `00020126580014br.gov.bcb.pix0136mlapps-sonaryvo-demo-00005204000053039865405${amount.toFixed(
    2,
  )}5802BR5915ML APPS DIGITAL6009SAO PAULO62190515${cleanId}PIX6304A1B2`;
}

function createAccessToken(order: StoredOrder): string {
  return createOrderToken(
    TOKEN_SECRET,
    order.id,
    order.accessNonce,
    Date.now() + ACCESS_LINK_TTL_MS,
  );
}

function buildAccessUrl(order: StoredOrder, next: 'confirmation' | 'portal' | 'download'): string {
  const token = createAccessToken(order);
  const url = new URL(APP_URL);
  url.pathname = '/api/orders/' + encodeURIComponent(order.id) + '/access';
  url.search = '';
  url.hash = '';
  url.searchParams.set('token', token);
  url.searchParams.set('next', next);
  return url.toString();
}

function isCourtesyOrder(order: StoredOrder): boolean {
  return order.method.toLowerCase().includes('cortesia');
}

function toAdminOrder(order: StoredOrder, license: AdminLicense | null): AdminOrder {
  return {
    id: order.id,
    createdAt: order.createdAt,
    date: order.date,
    method: order.method,
    amount: order.amount,
    status: order.status,
    mode: order.mode,
    buyer: {
      name: order.buyer.name,
      email: order.buyer.email,
      ...(order.buyer.cpfLast4 ? { cpfLast4: order.buyer.cpfLast4 } : {}),
    },
    ...(order.mpPaymentId ? { mpPaymentId: order.mpPaymentId } : {}),
    ...(order.mpStatus ? { mpStatus: order.mpStatus } : {}),
    ...(order.licenseId ? { licenseId: order.licenseId } : {}),
    ...(order.licenseKey ? { licenseKey: order.licenseKey } : {}),
    ...(order.licenseCreatedAt ? { licenseCreatedAt: order.licenseCreatedAt } : {}),
    ...(order.licenseRevokedAt ? { licenseRevokedAt: order.licenseRevokedAt } : {}),
    ...(order.approvedAt ? { approvedAt: order.approvedAt } : {}),
    ...(order.emailSentAt ? { emailSentAt: order.emailSentAt } : {}),
    emailAttempts: order.emailAttempts,
    ...(order.emailLastError ? { emailLastError: order.emailLastError } : {}),
    license,
  };
}

function summarizeAdmin(orders: StoredOrder[], licenses: AdminLicense[]): AdminSummary {
  const paid = orders.filter((order) => order.status === 'aprovado' && order.amount > 0);
  const revenue = Math.round(paid.reduce((sum, order) => sum + order.amount, 0) * 100) / 100;
  return {
    orders: {
      total: orders.length,
      paid: paid.length,
      pending: orders.filter((order) => order.status === 'pendente').length,
      courtesy: orders.filter(isCourtesyOrder).length,
      revenue,
    },
    licenses: {
      total: licenses.length,
      active: licenses.filter((license) => license.status === 'active').length,
      revoked: licenses.filter((license) => license.status === 'revoked').length,
      activated: licenses.filter((license) => Boolean(license.activeInstallId)).length,
    },
  };
}

async function fetchAdminLicenses(): Promise<{ licenses: AdminLicense[]; error?: string }> {
  if (!licenseClient.configured) {
    return { licenses: [], error: 'Worker de licenças não configurado.' };
  }
  try {
    return { licenses: await licenseClient.listLicenses() };
  } catch (error) {
    return { licenses: [], error: errorMessage(error) };
  }
}

function accessTarget(orderId: string, next: string): string {
  const url = new URL(APP_URL);
  url.pathname = '/';
  url.search = '';
  url.hash = '';
  url.searchParams.set('pedido', orderId);
  url.hash = next === 'portal' ? 'area-do-cliente' : 'compra-confirmada';
  return url.toString();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sendAccessLinkError(
  res: Response,
  status: number,
  title: string,
  message: string,
): void {
  res
    .status(status)
    .type('html')
    .send(`<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)} | SONARYVO</title>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <p><a href="${escapeHtml(`${APP_URL}/#area-do-cliente`)}">Abrir a Área do cliente</a></p>
    </main>
  </body>
</html>`);
}

async function fetchMpPayment(
  paymentId: string,
): Promise<{ rawStatus: string; mappedStatus: PixPaymentStatus } | null> {
  if (!IS_LIVE || !/^\d+$/.test(paymentId)) return null;
  let response: globalThis.Response;
  try {
    response = await fetch(`${MERCADO_PAGO_API_BASE}/v1/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${MERCADO_PAGO_TOKEN}` },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error('[mercadopago] consulta falhou:', errorMessage(error));
    return null;
  }
  if (!response.ok) {
    console.error(`[mercadopago] consulta retornou HTTP ${response.status}`);
    return null;
  }
  const data = (await response.json()) as { status?: string };
  if (!data.status) return null;
  return { rawStatus: data.status, mappedStatus: mapMpStatus(data.status) };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'erro desconhecido';
}

const fulfillmentLocks = new Set<string>();
const emailLocks = new Set<string>();

async function ensureOrderFulfillment(orderId: string): Promise<StoredOrder | null> {
  if (fulfillmentLocks.has(orderId)) return getOrder(orderId);
  fulfillmentLocks.add(orderId);
  try {
    const order = getOrder(orderId);
    if (!order) return null;
    if (order.mode !== 'live') return order;

    let changed = false;
    if (order.status === 'aprovado' && !order.licenseKey) {
      try {
        const license = await licenseClient.createLicense(
          order.buyer.email,
          `Pedido ${order.id} - ${order.buyer.name}`,
        );
        order.licenseId = license.id;
        order.licenseKey = license.key;
        order.licenseCreatedAt = Date.now();
        changed = true;
      } catch (error) {
        console.error(`[license] falha ao criar licença do pedido ${order.id}:`, errorMessage(error));
      }
    }

    if (
      (order.status === 'cancelado' || order.status === 'expirado') &&
      order.licenseId &&
      !order.licenseRevokedAt
    ) {
      try {
        await licenseClient.revokeLicense(order.licenseId);
        order.licenseRevokedAt = Date.now();
        changed = true;
      } catch (error) {
        console.error(`[license] falha ao revogar licença do pedido ${order.id}:`, errorMessage(error));
      }
    }

    if (changed) {
      order.updatedAt = Date.now();
      upsertOrder(order);
    }
    return order;
  } finally {
    fulfillmentLocks.delete(orderId);
  }
}

async function processEmailDelivery(orderId: string): Promise<void> {
  if (emailLocks.has(orderId)) return;
  emailLocks.add(orderId);
  try {
    const order = getOrder(orderId);
    if (
      !order ||
      order.mode !== 'live' ||
      order.status !== 'aprovado' ||
      !order.licenseKey ||
      order.emailSentAt ||
      !mailer.configured
    ) {
      return;
    }
    if (order.method.toLowerCase().includes('cortesia')) return;
    const now = Date.now();
    if (order.emailNextAttemptAt && order.emailNextAttemptAt > now) return;

    try {
      await mailer.sendPurchase(order, buildAccessUrl(order, 'confirmation'));
      order.emailSentAt = Date.now();
      order.emailNextAttemptAt = undefined;
      order.emailLastError = undefined;
    } catch (error) {
      order.emailAttempts += 1;
      order.emailLastError = errorMessage(error).slice(0, 500);
      const backoffMs = Math.min(30 * 60_000, 60_000 * 2 ** Math.min(order.emailAttempts - 1, 5));
      order.emailNextAttemptAt = Date.now() + backoffMs;
      console.error(`[mail] falha ao enviar e-mail do pedido ${order.id}:`, order.emailLastError);
    }
    order.updatedAt = Date.now();
    upsertOrder(order);
  } finally {
    emailLocks.delete(orderId);
  }
}

async function refreshOrderPayment(order: StoredOrder): Promise<StoredOrder> {
  if (order.mode === 'live' && order.mpPaymentId) {
    const result = await fetchMpPayment(order.mpPaymentId);
    if (result) {
      let changed = false;
      if (order.mpStatus !== result.rawStatus) {
        order.mpStatus = result.rawStatus;
        changed = true;
      }
      if (order.status !== result.mappedStatus) {
        order.status = result.mappedStatus;
        changed = true;
      }
      if (result.mappedStatus === 'aprovado' && !order.approvedAt) {
        order.approvedAt = Date.now();
        changed = true;
      }
      if (changed) {
        order.updatedAt = Date.now();
        upsertOrder(order);
      }
    }
  }

  if (order.status === 'pendente' && Date.now() > order.expiresAt) {
    order.status = 'expirado';
    order.updatedAt = Date.now();
    upsertOrder(order);
  }

  await ensureOrderFulfillment(order.id);
  if (order.mode === 'live') {
    void processEmailDelivery(order.id);
  }
  return getOrder(order.id) || order;
}

let lastApprovedRefreshAt = 0;

async function reconcileOrders(): Promise<void> {
  if (!IS_LIVE) return;
  try {
    for (const order of getPendingLiveOrders()) {
      try {
        await refreshOrderPayment(order);
      } catch (error) {
        console.error(`[reconcile] falha no pedido ${order.id}:`, errorMessage(error));
      }
    }
    for (const order of getApprovedOrdersNeedingWork()) {
      try {
        await ensureOrderFulfillment(order.id);
        await processEmailDelivery(order.id);
      } catch (error) {
        console.error(`[reconcile] falha na entrega ${order.id}:`, errorMessage(error));
      }
    }
    for (const order of getCancelledOrdersWithActiveLicense()) {
      try {
        await ensureOrderFulfillment(order.id);
      } catch (error) {
        console.error(`[reconcile] falha na revogação ${order.id}:`, errorMessage(error));
      }
    }
    const now = Date.now();
    if (now - lastApprovedRefreshAt >= REFUND_CHECK_INTERVAL_MS) {
      lastApprovedRefreshAt = now;
      for (const order of getApprovedLiveOrders()) {
        try {
          await refreshOrderPayment(order);
        } catch (error) {
          console.error(`[reconcile] falha ao verificar reembolso ${order.id}:`, errorMessage(error));
        }
      }
    }
  } finally {
    // No-op: the guard below prevents overlapping runs.
  }
}

function asyncRoute(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!hasAdminSession(req, ADMIN_SESSION_SECRET)) {
    res.status(401).json({ error: 'Sessão administrativa inválida ou expirada.' });
    return;
  }
  next();
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(name: string, max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = `${name}:${req.ip || 'unknown'}`;
    const current = rateBuckets.get(key);
    if (!current || current.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (current.count >= max) {
      res.status(429).json({ error: 'Muitas tentativas. Aguarde e tente novamente.' });
      return;
    }
    current.count += 1;
    next();
  };
}

function verifyMpWebhookSignature(req: Request, dataId: string): boolean {
  if (!MERCADO_PAGO_WEBHOOK_SECRET) return true;
  const xSignature = req.headers['x-signature'];
  const xRequestId = req.headers['x-request-id'];
  if (typeof xSignature !== 'string' || typeof xRequestId !== 'string') return false;
  const parts = Object.fromEntries(
    xSignature.split(',').map((entry) => {
      const [key, value] = entry.split('=');
      return [key?.trim(), value?.trim()];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;
  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const computed = crypto
    .createHmac('sha256', MERCADO_PAGO_WEBHOOK_SECRET)
    .update(manifest)
    .digest('hex');
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(v1, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function startReconciler(): void {
  if (!IS_LIVE) return;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await reconcileOrders();
    } finally {
      running = false;
    }
  };
  void run();
  const timer = setInterval(() => {
    void run();
  }, RECONCILE_INTERVAL_MS);
  timer.unref();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (IS_PROD) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data: blob:",
          "connect-src 'self'",
          "frame-ancestors 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "object-src 'none'",
          ...(APP_URL.startsWith('https://') ? ["upgrade-insecure-requests"] : []),
        ].join('; '),
      );
    }
    next();
  });
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use((req, res, next) => {
    if (req.path === '/admin' || req.path.startsWith('/admin/')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'sonaryvo-store',
      mode: PAYMENT_MODE,
      now: Date.now(),
    });
  });

  app.get('/api/payments/config', (_req, res) => {
    res.json({
      mode: PAYMENT_MODE,
      provider: 'mercadopago',
      priceBrl: PRODUCT_PRICE_BRL,
      methods: ['pix'],
      version: PRODUCT_VERSION,
      supportEmail: SUPPORT_EMAIL,
      fileSize: PRODUCT_SIZE,
      apkFilename: APK_FILENAME,
      accessLinkTtlDays: ACCESS_LINK_TTL_DAYS,
      sessionTtlDays: SESSION_TTL_DAYS,
      emailConfigured: mailer.configured,
      licenseConfigured: licenseClient.configured,
    });
  });

  app.post(
    '/api/admin/auth/request',
    rateLimit('admin-auth-request', 5, 15 * 60_000),
    asyncRoute(async (_req, res) => {
      if (!mailer.configured) {
        res.status(503).json({
          error: 'Envio de e-mail não configurado. Não é possível enviar o código administrativo.',
        });
        return;
      }
      const issued = issueAdminOtp(ADMIN_SESSION_SECRET);
      if ('cooldownMs' in issued) {
        res.status(429).json({
          error: `Aguarde ${Math.ceil(issued.cooldownMs / 1000)} segundos para pedir outro código.`,
          retryAfterSeconds: Math.ceil(issued.cooldownMs / 1000),
        });
        return;
      }
      try {
        await mailer.sendAdminCode(ADMIN_EMAIL, issued.code, 10);
      } catch (error) {
        clearAdminOtp();
        console.error('[admin] falha ao enviar código:', errorMessage(error));
        res.status(502).json({
          error: 'Não foi possível enviar o código administrativo. Tente novamente.',
        });
        return;
      }
      res.json({
        ok: true,
        message: 'Código enviado para o e-mail administrativo. Ele expira em 10 minutos.',
      });
    }),
  );

  app.post(
    '/api/admin/auth/verify',
    rateLimit('admin-auth-verify', 30, 15 * 60_000),
    (req, res) => {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      const result = verifyAdminOtp(ADMIN_SESSION_SECRET, code);
      if (result === 'ok') {
        setAdminSession(res, ADMIN_SESSION_SECRET, IS_PROD);
        res.json({ ok: true });
        return;
      }
      if (result === 'locked') {
        res.status(429).json({ error: 'Muitas tentativas inválidas. Peça um novo código.' });
        return;
      }
      res.status(401).json({
        error:
          result === 'expired'
            ? 'Código expirado ou inexistente. Peça um novo código.'
            : 'Código inválido.',
      });
    },
  );

  app.post('/api/admin/auth/logout', (req, res) => {
    clearAdminSession(req, ADMIN_SESSION_SECRET, res, IS_PROD);
    res.json({ ok: true });
  });

  app.get('/api/admin/me', (req, res) => {
    if (!hasAdminSession(req, ADMIN_SESSION_SECRET)) {
      res.status(401).json({ error: 'Sessão administrativa inválida ou expirada.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get(
    '/api/admin/orders',
    requireAdmin,
    asyncRoute(async (_req, res) => {
      const licenseResult = await fetchAdminLicenses();
      const licensesById = new Map(
        licenseResult.licenses.map((license) => [license.id, license]),
      );
      const orders = getAllOrders(500);
      const payload: AdminOrdersResponse = {
        orders: orders.map((order) =>
          toAdminOrder(
            order,
            order.licenseId ? licensesById.get(order.licenseId) ?? null : null,
          ),
        ),
        summary: summarizeAdmin(orders, licenseResult.licenses),
        ...(licenseResult.error ? { licenseError: licenseResult.error } : {}),
      };
      res.json(payload);
    }),
  );

  app.get(
    '/api/admin/orders/:orderId',
    requireAdmin,
    asyncRoute(async (req, res) => {
      const orderId = decodeURIComponent(String(req.params.orderId || ''));
      const order = getOrder(orderId);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      let license: AdminLicense | null = null;
      let installations: AdminInstallation[] = [];
      let licenseError: string | undefined;
      if (order.licenseId) {
        if (!licenseClient.configured) {
          licenseError = 'Worker de licenças não configurado.';
        } else {
          try {
            const details = await licenseClient.getLicenseDetails(order.licenseId);
            license = details.license;
            installations = details.installations;
          } catch (error) {
            licenseError = errorMessage(error);
          }
        }
      }
      const payload: AdminOrderDetailResponse = {
        order: toAdminOrder(order, license),
        installations,
        ...(licenseError ? { licenseError } : {}),
      };
      res.json(payload);
    }),
  );

  app.post(
    '/api/admin/orders/:orderId/resend-email',
    requireAdmin,
    asyncRoute(async (req, res) => {
      const order = getOrder(decodeURIComponent(String(req.params.orderId || '')));
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (!mailer.configured) {
        res.status(503).json({ error: 'Envio de e-mail não configurado.' });
        return;
      }
      try {
        await mailer.sendRecovery(order.buyer.email, [
          { order, accessUrl: buildAccessUrl(order, 'portal') },
        ]);
      } catch (error) {
        console.error(`[admin] falha ao reenviar e-mail ${order.id}:`, errorMessage(error));
        res.status(502).json({ error: 'Não foi possível enviar o e-mail agora.' });
        return;
      }
      const now = Date.now();
      order.emailSentAt = now;
      order.emailNextAttemptAt = undefined;
      order.emailLastError = undefined;
      order.updatedAt = now;
      upsertOrder(order);
      res.json({ ok: true });
    }),
  );

  app.post(
    '/api/admin/orders/:orderId/revoke-access',
    requireAdmin,
    (req, res) => {
      const order = getOrder(decodeURIComponent(String(req.params.orderId || '')));
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      order.accessNonce = crypto.randomBytes(16).toString('hex');
      order.updatedAt = Date.now();
      upsertOrder(order);
      res.json({ ok: true });
    },
  );

  app.post(
    '/api/admin/orders/:orderId/license/revoke',
    requireAdmin,
    asyncRoute(async (req, res) => {
      const order = getOrder(decodeURIComponent(String(req.params.orderId || '')));
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (!order.licenseId) {
        res.status(409).json({ error: 'Este pedido não possui licença.' });
        return;
      }
      if (!licenseClient.configured) {
        res.status(503).json({ error: 'Worker de licenças não configurado.' });
        return;
      }
      try {
        await licenseClient.revokeLicense(order.licenseId);
      } catch (error) {
        console.error(`[admin] falha ao revogar licença ${order.licenseId}:`, errorMessage(error));
        res.status(502).json({ error: 'Não foi possível revogar a licença no Worker.' });
        return;
      }
      const now = Date.now();
      order.licenseRevokedAt = now;
      order.updatedAt = now;
      upsertOrder(order);
      res.json({ ok: true });
    }),
  );

  app.post(
    '/api/admin/orders/:orderId/license/restore',
    requireAdmin,
    asyncRoute(async (req, res) => {
      const order = getOrder(decodeURIComponent(String(req.params.orderId || '')));
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (!order.licenseId) {
        res.status(409).json({ error: 'Este pedido não possui licença.' });
        return;
      }
      if (order.status !== 'aprovado') {
        res.status(409).json({
          error: 'Só é possível restaurar licenças de pedidos aprovados. Pedidos estornados continuam revogados.',
        });
        return;
      }
      if (!licenseClient.configured) {
        res.status(503).json({ error: 'Worker de licenças não configurado.' });
        return;
      }
      try {
        await licenseClient.restoreLicense(order.licenseId);
      } catch (error) {
        console.error(`[admin] falha ao restaurar licença ${order.licenseId}:`, errorMessage(error));
        res.status(502).json({ error: 'Não foi possível restaurar a licença no Worker.' });
        return;
      }
      const now = Date.now();
      order.licenseRevokedAt = undefined;
      order.updatedAt = now;
      upsertOrder(order);
      res.json({ ok: true });
    }),
  );

  app.post(
    '/api/admin/orders/:orderId/license/reset',
    requireAdmin,
    asyncRoute(async (req, res) => {
      const order = getOrder(decodeURIComponent(String(req.params.orderId || '')));
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (!order.licenseId) {
        res.status(409).json({ error: 'Este pedido não possui licença.' });
        return;
      }
      if (!licenseClient.configured) {
        res.status(503).json({ error: 'Worker de licenças não configurado.' });
        return;
      }
      try {
        await licenseClient.resetLicense(order.licenseId);
      } catch (error) {
        console.error(`[admin] falha ao resetar aparelho ${order.licenseId}:`, errorMessage(error));
        res.status(502).json({ error: 'Não foi possível resetar o aparelho no Worker.' });
        return;
      }
      res.json({ ok: true });
    }),
  );

  app.post(
    '/api/admin/courtesy-orders',
    requireAdmin,
    asyncRoute(async (req, res) => {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
      if (name.length < 2 || name.length > 120) {
        res.status(400).json({ error: 'Informe o nome do destinatário da cortesia.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Informe um e-mail válido para a cortesia.' });
        return;
      }
      if (note.length > 200) {
        res.status(400).json({ error: 'A observação pode ter no máximo 200 caracteres.' });
        return;
      }
      if (!licenseClient.configured) {
        res.status(503).json({ error: 'Worker de licenças não configurado.' });
        return;
      }
      const noteText = `Cortesia - ${note || name}`.slice(0, 400);
      let created: CreatedLicense;
      try {
        created = await licenseClient.createLicense(email, noteText);
      } catch (error) {
        console.error('[admin] falha ao criar licença de cortesia:', errorMessage(error));
        res.status(502).json({ error: 'Não foi possível criar a licença no Worker.' });
        return;
      }
      let orderId = generateOrderId();
      while (getOrder(orderId)) {
        orderId = generateOrderId();
      }
      const now = Date.now();
      const order: StoredOrder = {
        id: orderId,
        createdAt: now,
        updatedAt: now,
        date: formatDateBR(now),
        method: 'Cortesia',
        amount: 0,
        status: 'aprovado',
        mode: 'live',
        buyer: { name, email },
        pixCode: '',
        expiresAt: now + 365 * 24 * 60 * 60 * 1000,
        licenseId: created.id,
        licenseKey: created.key,
        licenseCreatedAt: now,
        approvedAt: now,
        emailAttempts: 0,
        version: PRODUCT_VERSION,
        fileSize: PRODUCT_SIZE,
        accessNonce: crypto.randomBytes(16).toString('hex'),
      };
      try {
        upsertOrder(order);
      } catch (error) {
        try {
          await licenseClient.revokeLicense(created.id);
        } catch (revokeError) {
          console.error(
            `[admin] falha ao desfazer licença ${created.id}:`,
            errorMessage(revokeError),
          );
        }
        throw error;
      }
      const payload: AdminCourtesyOrderResponse = {
        ok: true,
        order: toAdminOrder(order, {
          id: created.id,
          email,
          note: noteText,
          status: 'active',
        }),
        licenseKey: created.key,
      };
      res.status(201).json(payload);
    }),
  );

  app.post(
    '/api/payments/pix',
    rateLimit('pix', 30, 15 * 60_000),
    asyncRoute(async (req, res) => {
      if (PAYMENT_MODE === 'unavailable') {
        res.status(503).json({
          error: 'Pagamento Pix indisponível no momento. Tente novamente mais tarde.',
        });
        return;
      }

      const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const rawEmail =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const cpfDigits = CPF_DIGITS(req.body?.cpf);

      if (rawName.length < 3 || rawName.length > 120) {
        res.status(400).json({ error: 'Informe o nome completo do comprador.' });
        return;
      }
      if (!isValidEmail(rawEmail)) {
        res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
        return;
      }
      if (cpfDigits.length > 0 && !isValidCpf(cpfDigits)) {
        res.status(400).json({ error: 'O CPF informado é inválido.' });
        return;
      }

      const now = Date.now();
      const orderId = generateOrderId();
      const expiresAt = now + 15 * 60_000;
      const isDemo = !IS_LIVE;
      const order: StoredOrder = {
        id: orderId,
        createdAt: now,
        updatedAt: now,
        date: formatDateBR(now),
        method: isDemo ? 'Pix · Mercado Pago (Demonstração)' : 'Pix · Mercado Pago',
        amount: PRODUCT_PRICE_BRL,
        status: 'pendente',
        mode: isDemo ? 'demo' : 'live',
        buyer: {
          name: rawName,
          email: rawEmail,
          ...(cpfDigits.length === 11 ? { cpfLast4: cpfDigits.slice(-4) } : {}),
        },
        pixCode: '',
        expiresAt,
        emailAttempts: 0,
        version: PRODUCT_VERSION,
        fileSize: PRODUCT_SIZE,
        accessNonce: crypto.randomBytes(16).toString('hex'),
        ...(isDemo ? { licenseKey: generateDemoLicenseKey(), licenseCreatedAt: now } : {}),
      };

      upsertOrder(order);

      if (isDemo) {
        order.pixCode = buildDemoPixCode(order.id, PRODUCT_PRICE_BRL);
        order.updatedAt = Date.now();
        upsertOrder(order);
        appendOrderToSession(
          req,
          res,
          order.id,
          order.accessNonce,
          TOKEN_SECRET,
          IS_PROD,
          SESSION_TTL_MS,
        );
        res.status(201).json({ order: toPublicOrder(order) });
        return;
      }

      try {
        const nameParts = rawName.split(/\s+/);
        const firstName = nameParts[0] || rawName;
        const lastName = nameParts.slice(1).join(' ') || undefined;
        const notificationUrl =
          APP_URL.startsWith('https://') ? `${APP_URL}/api/webhooks/mercadopago` : undefined;
        const payload: Record<string, unknown> = {
          transaction_amount: PRODUCT_PRICE_BRL,
          description: `SONARYVO — Licença individual (${PRODUCT_VERSION})`,
          payment_method_id: 'pix',
          external_reference: order.id,
          date_of_expiration: new Date(order.expiresAt).toISOString(),
          payer: {
            email: rawEmail,
            first_name: firstName,
            ...(lastName ? { last_name: lastName } : {}),
            ...(cpfDigits.length === 11
              ? { identification: { type: 'CPF', number: cpfDigits } }
              : {}),
          },
          ...(notificationUrl ? { notification_url: notificationUrl } : {}),
        };

        const mpRes = await fetch(`${MERCADO_PAGO_API_BASE}/v1/payments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${MERCADO_PAGO_TOKEN}`,
            'X-Idempotency-Key': crypto.randomUUID(),
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20_000),
        });
        const mpData = (await mpRes.json().catch(() => ({}))) as {
          id?: number | string;
          status?: string;
          message?: string;
          error?: string;
          point_of_interaction?: {
            transaction_data?: {
              qr_code?: string;
              qr_code_base64?: string;
            };
          };
        };

        const qrCode = mpData.point_of_interaction?.transaction_data?.qr_code;
        if (!mpRes.ok || !mpData.id || !qrCode) {
          console.error(
            `[mercadopago] criação falhou HTTP ${mpRes.status}:`,
            (mpData.message || mpData.error || 'resposta inválida').slice(0, 300),
          );
          deleteOrder(order.id);
          res.status(502).json({
            error:
              'Não foi possível gerar a cobrança Pix no Mercado Pago. Verifique os dados e tente novamente.',
          });
          return;
        }

        order.mpPaymentId = String(mpData.id);
        order.mpStatus = mpData.status;
        order.status = mapMpStatus(mpData.status);
        order.pixCode = qrCode;
        order.qrCodeBase64 = mpData.point_of_interaction?.transaction_data?.qr_code_base64;
        if (order.status === 'aprovado' && !order.approvedAt) {
          order.approvedAt = Date.now();
        }
        order.updatedAt = Date.now();
        upsertOrder(order);
        appendOrderToSession(
          req,
          res,
          order.id,
          order.accessNonce,
          TOKEN_SECRET,
          IS_PROD,
          SESSION_TTL_MS,
        );

        if (order.status === 'aprovado') {
          await ensureOrderFulfillment(order.id);
          void processEmailDelivery(order.id);
        }
        res.status(201).json({ order: toPublicOrder(getOrder(order.id) || order) });
      } catch (error) {
        console.error('[mercadopago] falha de comunicação:', errorMessage(error));
        deleteOrder(order.id);
        res.status(502).json({
          error: 'Falha de comunicação com o Mercado Pago. Tente novamente em instantes.',
        });
      }
    }),
  );

  app.get(
    '/api/orders',
    asyncRoute(async (req, res) => {
      const session = readOrderSession(req, TOKEN_SECRET);
      const entries = session?.orders ?? [];
      const validEntries = entries.filter((entry) => {
        const order = getOrder(entry.id);
        return Boolean(order && order.accessNonce === entry.nonce);
      });
      const orders = getOrdersByIds(validEntries.map((entry) => entry.id));
      res.json({ orders: orders.map(toPublicOrder) });
    }),
  );

  app.post(
    '/api/orders/recover',
    rateLimit('recover', 8, 15 * 60_000),
    asyncRoute(async (req, res) => {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
        return;
      }
      if (!mailer.configured) {
        res.status(503).json({
          error: 'A recuperação por e-mail está temporariamente indisponível.',
        });
        return;
      }

      const orders = getOrdersByEmail(email, 20);
      if (orders.length > 0) {
        try {
          await mailer.sendRecovery(
            email,
            orders.map((order) => ({
              order,
              accessUrl: buildAccessUrl(order, 'portal'),
            })),
          );
        } catch (error) {
          console.error('[mail] falha ao enviar recuperação:', errorMessage(error));
          res.status(502).json({
            error: 'Não foi possível enviar o e-mail agora. Tente novamente em instantes.',
          });
          return;
        }
      }
      res.json({
        ok: true,
        message: 'Se houver pedidos para este e-mail, os links de acesso foram enviados.',
      });
    }),
  );

  app.post('/api/orders/signout', (req, res) => {
    clearOrderSession(res, IS_PROD);
    res.json({ ok: true });
  });

  app.post('/api/orders/:orderId/revoke-access', (req, res) => {
    const orderId = decodeURIComponent(String(req.params.orderId || ''));
    const order = getOrder(orderId);
    if (!order || !isOrderAuthorized(req, order, TOKEN_SECRET)) {
      res.status(401).json({ error: 'Acesso não autorizado a este pedido.' });
      return;
    }
    order.accessNonce = crypto.randomBytes(16).toString('hex');
    order.updatedAt = Date.now();
    upsertOrder(order);
    removeOrderFromSession(req, res, orderId, TOKEN_SECRET, IS_PROD);
    res.json({ ok: true });
  });

  app.get('/api/orders/:orderId/access', (req, res) => {
    const orderId = decodeURIComponent(String(req.params.orderId || ''));
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const order = getOrder(orderId);
    if (!order) {
      sendAccessLinkError(res, 404, 'Pedido não encontrado', 'Este pedido não existe mais.');
      return;
    }
    const result = verifyOrderToken(
      TOKEN_SECRET,
      order.id,
      order.accessNonce,
      token,
    );
    if (result === 'expired') {
      sendAccessLinkError(
        res,
        410,
        'Link de acesso expirado',
        'Por segurança, os links de acesso têm validade limitada. Peça novos links na Área do cliente usando o e-mail da compra.',
      );
      return;
    }
    if (result !== 'ok') {
      sendAccessLinkError(
        res,
        401,
        'Link de acesso inválido',
        'Este link foi substituído ou revogado. Peça novos links na Área do cliente usando o e-mail da compra.',
      );
      return;
    }
    appendOrderToSession(
      req,
      res,
      order.id,
      order.accessNonce,
      TOKEN_SECRET,
      IS_PROD,
      SESSION_TTL_MS,
    );
    const nextParam = typeof req.query.next === 'string' ? req.query.next : 'confirmation';
    if (nextParam === 'download') {
      res.redirect(302, `/api/downloads/${encodeURIComponent(order.id)}`);
      return;
    }
    const next = nextParam === 'portal' ? 'portal' : 'confirmation';
    res.redirect(302, accessTarget(orderId, next));
  });

  app.get(
    '/api/payments/:orderId',
    asyncRoute(async (req, res) => {
      const orderId = decodeURIComponent(String(req.params.orderId || ''));
      const order = getOrder(orderId);
      if (!order || !isOrderAuthorized(req, order, TOKEN_SECRET)) {
        res.status(401).json({ error: 'Acesso não autorizado a este pedido.' });
        return;
      }
      const refreshed = await refreshOrderPayment(order);
      res.json({ order: toPublicOrder(refreshed) });
    }),
  );

  app.post(
    '/api/payments/:orderId/status',
    rateLimit('demo-status', 30, 15 * 60_000),
    asyncRoute(async (req, res) => {
      if (PAYMENT_MODE !== 'demo') {
        res.status(403).json({
          error: 'Alteração manual de status indisponível com pagamento real ativo.',
        });
        return;
      }
      const orderId = decodeURIComponent(String(req.params.orderId || ''));
      const order = getOrder(orderId);
      if (!order || !isOrderAuthorized(req, order, TOKEN_SECRET)) {
        res.status(401).json({ error: 'Acesso não autorizado a este pedido.' });
        return;
      }
      const nextStatus = req.body?.status;
      if (
        nextStatus !== 'pendente' &&
        nextStatus !== 'aprovado' &&
        nextStatus !== 'expirado' &&
        nextStatus !== 'cancelado'
      ) {
        res.status(400).json({ error: 'Status inválido.' });
        return;
      }
      order.status = nextStatus;
      if (nextStatus === 'pendente') {
        order.expiresAt = Date.now() + 15 * 60_000;
      }
      if (nextStatus === 'aprovado' && !order.approvedAt) {
        order.approvedAt = Date.now();
      }
      order.updatedAt = Date.now();
      upsertOrder(order);
      res.json({ order: toPublicOrder(order) });
    }),
  );

  app.post(
    '/api/webhooks/mercadopago',
    asyncRoute(async (req, res) => {
      const dataId =
        typeof req.query['data.id'] === 'string'
          ? req.query['data.id']
          : typeof req.body?.data?.id === 'string' || typeof req.body?.data?.id === 'number'
            ? String(req.body.data.id)
            : '';
      if (!dataId || !/^\d+$/.test(dataId)) {
        res.status(200).json({ received: true });
        return;
      }
      if (!verifyMpWebhookSignature(req, dataId)) {
        res.status(401).json({ error: 'Assinatura do webhook inválida.' });
        return;
      }
      const order = getOrderByPaymentId(dataId);
      if (!order) {
        res.status(200).json({ received: true });
        return;
      }
      try {
        const result = await fetchMpPayment(dataId);
        if (result) {
          if (order.mpStatus !== result.rawStatus || order.status !== result.mappedStatus) {
            order.mpStatus = result.rawStatus;
            order.status = result.mappedStatus;
            if (result.mappedStatus === 'aprovado' && !order.approvedAt) {
              order.approvedAt = Date.now();
            }
            order.updatedAt = Date.now();
            upsertOrder(order);
          }
          await ensureOrderFulfillment(order.id);
          if (order.mode === 'live') {
            void processEmailDelivery(order.id);
          }
        }
      } catch (error) {
        console.error(`[webhook] falha ao processar pagamento ${dataId}:`, errorMessage(error));
      }
      res.status(200).json({ received: true });
    }),
  );

  app.get('/api/downloads/:orderId', (req, res) => {
    const orderId = decodeURIComponent(String(req.params.orderId || ''));
    const order = getOrder(orderId);
    if (!order || !isOrderAuthorized(req, order, TOKEN_SECRET)) {
      res.status(401).json({ error: 'Acesso não autorizado a este pedido.' });
      return;
    }
    if (order.status !== 'aprovado') {
      res.status(403).json({ error: 'Download liberado apenas após aprovação do pagamento.' });
      return;
    }
    let stat: fs.Stats;
    try {
      stat = fs.statSync(APK_PATH);
    } catch {
      res.status(503).json({ error: 'APK indisponível no servidor no momento.' });
      return;
    }
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('Content-Disposition', `attachment; filename="${APK_FILENAME}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    const stream = fs.createReadStream(APK_PATH);
    stream.on('error', (error) => {
      console.error('[download] falha ao ler APK:', errorMessage(error));
      if (!res.headersSent) {
        res.status(500).json({ error: 'Não foi possível ler o APK.' });
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(ROOT_DIR, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      console.warn('[config] dist/ não encontrado; rode "npm run build" antes de iniciar.');
    }
  }

  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    console.error(`[http] ${req.method} ${req.path}:`, errorMessage(error));
    if (res.headersSent) return;
    if (req.path.startsWith('/api')) {
      res.status(500).json({ error: 'Erro interno do servidor.' });
      return;
    }
    res.status(500).send('Erro interno do servidor.');
  });

  const server = app.listen(PORT, HOST, () => {
    console.log(
      `SONARYVO store em http://${HOST}:${PORT} (pagamento: ${PAYMENT_MODE}, e-mail: ${
        mailer.configured ? 'configurado' : 'desconectado'
      }, licenças: ${licenseClient.configured ? 'configuradas' : 'desconectadas'}, links: ${
        ACCESS_LINK_TTL_DAYS
      }d, sessão: ${SESSION_TTL_DAYS}d)`,
    );
  });
  server.on('error', (error) => {
    console.error('[http] falha ao subir servidor:', errorMessage(error));
  });
  startReconciler();
}

const shutdown = () => {
  closeStorage();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer().catch((error) => {
  console.error('Falha ao iniciar o servidor:', errorMessage(error));
  process.exit(1);
});
