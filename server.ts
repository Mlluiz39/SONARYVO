import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRODUCT_PRICE_BRL = 39.9;
const PRODUCT_VERSION = 'v0.4.0';
const PRODUCT_SIZE = '42,8 MB';
const PRODUCT_APK_FILENAME = 'sonaryvo-v0.4.0-arm64.apk';

const MERCADO_PAGO_ACCESS_TOKEN = (process.env.MERCADO_PAGO_ACCESS_TOKEN || '').trim();
const MERCADO_PAGO_WEBHOOK_SECRET = (process.env.MERCADO_PAGO_WEBHOOK_SECRET || '').trim();
const TOKEN_SECRET =
  (process.env.DOWNLOAD_TOKEN_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const IS_LIVE_MODE = MERCADO_PAGO_ACCESS_TOKEN.length > 0;

type PixPaymentStatus = 'pendente' | 'aprovado' | 'expirado' | 'cancelado';

interface StoredOrder {
  id: string;
  mpPaymentId?: string;
  date: string;
  method: string;
  amount: number;
  status: PixPaymentStatus;
  licenseKey: string;
  version: string;
  fileSize: string;
  buyer: {
    name: string;
    email: string;
    cpfLast4?: string;
  };
  pixCode: string;
  qrCodeBase64?: string;
  expiresAt: number;
  mode: 'live' | 'demo';
}

const orders = new Map<string, StoredOrder>();

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  const seg = () =>
    Array.from({ length: 4 }, () => chars[crypto.randomInt(0, chars.length)]).join('');
  return `SNRV-${seg()}-${seg()}-${seg()}-${seg()}`;
}

function generateOrderId(): string {
  const num = crypto.randomInt(10000, 99999);
  return `#SN-2026-${num}`;
}

function formatTodayBR(): string {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
}

function signOrderToken(orderId: string): string {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(orderId).digest('hex');
}

function verifyOrderToken(orderId: string, provided: string): boolean {
  if (!provided) return false;
  const expected = signOrderToken(orderId);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const custom = req.headers['x-order-token'];
  return typeof custom === 'string' ? custom.trim() : '';
}

function mapMpStatus(mpStatus: string | undefined): PixPaymentStatus {
  switch (mpStatus) {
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

function sanitizeCpf(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(0, 11);
}

function isValidCpf(digits: string): boolean {
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let check = (sum * 10) % 11;
  if (check === 10) check = 0;
  if (check !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  check = (sum * 10) % 11;
  if (check === 10) check = 0;
  return check === Number(digits[10]);
}

function toPublicOrder(order: StoredOrder) {
  return {
    id: order.id,
    date: order.date,
    method: order.method,
    amount: order.amount,
    status: order.status,
    licenseKey: order.status === 'aprovado' ? order.licenseKey : 'Aguardando confirmação do pagamento',
    version: order.version,
    fileSize: order.fileSize,
    buyer: {
      name: order.buyer.name,
      email: order.buyer.email,
      cpf: order.buyer.cpfLast4 ? `***.***.***-${order.buyer.cpfLast4}` : '',
    },
    pixCode: order.pixCode,
    qrCodeBase64: order.qrCodeBase64,
    expiresAt: order.expiresAt,
    mode: order.mode,
  };
}

function buildDemoPixCode(orderId: string, amount: number): string {
  const cleanId = orderId.replace(/[^A-Z0-9]/g, '');
  const amt = amount.toFixed(2);
  return `00020126580014br.gov.bcb.pix0136mlapps-sonaryvo-pix-placeholder-00005204000053039865405${amt}5802BR5915ML APPS DIGITAL6009SAO PAULO62190515${cleanId}PIX6304A1B2`;
}

async function fetchMpPaymentStatus(mpPaymentId: string): Promise<PixPaymentStatus | null> {
  if (!IS_LIVE_MODE || !/^\d+$/.test(mpPaymentId)) return null;
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${mpPaymentId}`, {
    headers: {
      Authorization: `Bearer ${MERCADO_PAGO_ACCESS_TOKEN}`,
    },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { status?: string };
  return mapMpStatus(data.status);
}

function verifyMpWebhookSignature(req: Request, dataId: string): boolean {
  if (!MERCADO_PAGO_WEBHOOK_SECRET) return true;
  const xSignature = req.headers['x-signature'];
  const xRequestId = req.headers['x-request-id'];
  if (typeof xSignature !== 'string' || typeof xRequestId !== 'string') return false;

  const parts = Object.fromEntries(
    xSignature.split(',').map((entry) => {
      const [k, v] = entry.split('=');
      return [k?.trim(), v?.trim()];
    })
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
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Public payment config (no secrets exposed)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.json({
      mode: IS_LIVE_MODE ? 'live' : 'demo',
      provider: 'mercadopago',
      priceBrl: PRODUCT_PRICE_BRL,
      methods: ['pix'],
      version: PRODUCT_VERSION,
    });
  });

  // Create Pix payment charge (server-authoritative price & license key)
  app.post('/api/payments/pix', async (req: Request, res: Response) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const cpfDigits = sanitizeCpf(req.body?.cpf);

    if (rawName.length < 3 || rawName.length > 120) {
      res.status(400).json({ error: 'Informe o nome completo do comprador.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) || rawEmail.length > 160) {
      res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
      return;
    }
    if (cpfDigits.length > 0 && !isValidCpf(cpfDigits)) {
      res.status(400).json({ error: 'O CPF informado é inválido.' });
      return;
    }

    const orderId = generateOrderId();
    const licenseKey = generateLicenseKey();
    const expiresAt = Date.now() + 15 * 60 * 1000;

    if (IS_LIVE_MODE) {
      try {
        const nameParts = rawName.split(/\s+/);
        const firstName = nameParts[0] || rawName;
        const lastName = nameParts.slice(1).join(' ') || undefined;
        const appUrl = (process.env.APP_URL || '').trim();
        const notificationUrl =
          appUrl && /^https:\/\//.test(appUrl)
            ? `${appUrl.replace(/\/$/, '')}/api/webhooks/mercadopago`
            : undefined;

        const payload: Record<string, unknown> = {
          transaction_amount: PRODUCT_PRICE_BRL,
          description: `SONARYVO — Licença individual (${PRODUCT_VERSION})`,
          payment_method_id: 'pix',
          external_reference: orderId,
          date_of_expiration: new Date(expiresAt).toISOString(),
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

        const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${MERCADO_PAGO_ACCESS_TOKEN}`,
            'X-Idempotency-Key': crypto.randomUUID(),
          },
          body: JSON.stringify(payload),
        });

        const mpData = (await mpRes.json()) as {
          id?: number | string;
          status?: string;
          point_of_interaction?: {
            transaction_data?: {
              qr_code?: string;
              qr_code_base64?: string;
            };
          };
        };

        if (!mpRes.ok || !mpData.id || !mpData.point_of_interaction?.transaction_data?.qr_code) {
          res.status(502).json({
            error: 'Não foi possível gerar a cobrança Pix no Mercado Pago. Verifique os dados e tente novamente.',
          });
          return;
        }

        const order: StoredOrder = {
          id: orderId,
          mpPaymentId: String(mpData.id),
          date: formatTodayBR(),
          method: 'Pix · Mercado Pago',
          amount: PRODUCT_PRICE_BRL,
          status: mapMpStatus(mpData.status),
          licenseKey,
          version: PRODUCT_VERSION,
          fileSize: PRODUCT_SIZE,
          buyer: {
            name: rawName,
            email: rawEmail,
            cpfLast4: cpfDigits.length === 11 ? cpfDigits.slice(-4) : undefined,
          },
          pixCode: mpData.point_of_interaction.transaction_data.qr_code,
          qrCodeBase64: mpData.point_of_interaction.transaction_data.qr_code_base64,
          expiresAt,
          mode: 'live',
        };

        orders.set(order.id, order);
        res.status(201).json({
          order: toPublicOrder(order),
          orderToken: signOrderToken(order.id),
        });
        return;
      } catch {
        res.status(502).json({
          error: 'Falha de comunicação com o Mercado Pago. Tente novamente em instantes.',
        });
        return;
      }
    }

    // Demo mode (when MERCADO_PAGO_ACCESS_TOKEN is not yet configured)
    const demoOrder: StoredOrder = {
      id: orderId,
      date: formatTodayBR(),
      method: 'Pix · Mercado Pago (Demonstração)',
      amount: PRODUCT_PRICE_BRL,
      status: 'pendente',
      licenseKey,
      version: PRODUCT_VERSION,
      fileSize: PRODUCT_SIZE,
      buyer: {
        name: rawName,
        email: rawEmail,
        cpfLast4: cpfDigits.length === 11 ? cpfDigits.slice(-4) : undefined,
      },
      pixCode: buildDemoPixCode(orderId, PRODUCT_PRICE_BRL),
      expiresAt,
      mode: 'demo',
    };

    orders.set(demoOrder.id, demoOrder);
    res.status(201).json({
      order: toPublicOrder(demoOrder),
      orderToken: signOrderToken(demoOrder.id),
    });
  });

  // Poll payment status (ownership token required)
  app.get('/api/payments/:orderId', async (req: Request, res: Response) => {
    const orderId = decodeURIComponent(String(req.params.orderId || ''));
    const token = extractBearerToken(req);

    if (!verifyOrderToken(orderId, token)) {
      res.status(401).json({ error: 'Acesso não autorizado a este pedido.' });
      return;
    }

    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }

    if (order.status === 'pendente' && Date.now() > order.expiresAt) {
      order.status = 'expirado';
    }

    if (order.mode === 'live' && order.mpPaymentId && order.status === 'pendente') {
      try {
        const refreshed = await fetchMpPaymentStatus(order.mpPaymentId);
        if (refreshed) {
          order.status = refreshed;
        }
      } catch {
        // Keep last known status if transient network failure occurs
      }
    }

    res.json({ order: toPublicOrder(order) });
  });

  // Demo-only status switcher (blocked in live Mercado Pago mode)
  app.post('/api/payments/:orderId/status', (req: Request, res: Response) => {
    if (IS_LIVE_MODE) {
      res.status(403).json({
        error: 'Alteração manual de status indisponível com pagamento real ativo.',
      });
      return;
    }

    const orderId = decodeURIComponent(String(req.params.orderId || ''));
    const token = extractBearerToken(req);
    if (!verifyOrderToken(orderId, token)) {
      res.status(401).json({ error: 'Acesso não autorizado a este pedido.' });
      return;
    }

    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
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
      order.expiresAt = Date.now() + 15 * 60 * 1000;
    }

    res.json({ order: toPublicOrder(order) });
  });

  // Mercado Pago webhook endpoint
  app.post('/api/webhooks/mercadopago', async (req: Request, res: Response) => {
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

    try {
      const mpStatus = await fetchMpPaymentStatus(dataId);
      if (mpStatus) {
        for (const order of orders.values()) {
          if (order.mpPaymentId === dataId) {
            order.status = mpStatus;
            break;
          }
        }
      }
    } catch {
      // Acknowledge receipt so Mercado Pago doesn't storm retries on transient read errors
    }

    res.status(200).json({ received: true });
  });

  // Protected download endpoint (checks approved payment + bearer token)
  app.get('/api/downloads/:orderId', (req: Request, res: Response) => {
    const orderId = decodeURIComponent(String(req.params.orderId || ''));
    const token = extractBearerToken(req);

    if (!verifyOrderToken(orderId, token)) {
      res.status(401).json({ error: 'Token de download inválido.' });
      return;
    }

    const order = orders.get(orderId);
    if (!order || order.status !== 'aprovado') {
      res.status(403).json({ error: 'Download liberado apenas após aprovação do pagamento.' });
      return;
    }

    const content = [
      'SONARYVO — ML Apps Software Independente',
      '============================================',
      `Arquivo de referência: ${PRODUCT_APK_FILENAME}`,
      `Versão: ${order.version} (ABI arm64-v8a)`,
      `Pedido: ${order.id}`,
      `Titular: ${order.buyer.name} <${order.buyer.email}>`,
      `Chave de licença: ${order.licenseKey}`,
      `Emitido em: ${new Date().toISOString()}`,
      '',
      'Nota: este manifesto valida a liberação do pedido pelo servidor.',
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${PRODUCT_APK_FILENAME.replace('.apk', '')}-manifesto.txt"`
    );
    res.send(content);
  });

  // Mount Vite middleware in dev or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SONARYVO server running on port ${PORT} (payments: ${IS_LIVE_MODE ? 'live' : 'demo'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
