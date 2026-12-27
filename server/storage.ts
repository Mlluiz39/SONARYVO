import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { PixPaymentStatus } from '../src/types/app';

export type PaymentMode = 'live' | 'demo' | 'unavailable';

export interface StoredOrder {
  id: string;
  createdAt: number;
  updatedAt: number;
  date: string;
  method: string;
  amount: number;
  status: PixPaymentStatus;
  mode: 'live' | 'demo';
  buyer: {
    name: string;
    email: string;
    cpfLast4?: string;
  };
  mpPaymentId?: string;
  mpStatus?: string;
  pixCode: string;
  qrCodeBase64?: string;
  expiresAt: number;
  licenseId?: string;
  licenseKey?: string;
  licenseCreatedAt?: number;
  licenseRevokedAt?: number;
  approvedAt?: number;
  emailSentAt?: number;
  emailAttempts: number;
  emailNextAttemptAt?: number;
  emailLastError?: string;
  version: string;
  fileSize: string;
  accessNonce: string;
}

let database: DatabaseSync | null = null;

function db(): DatabaseSync {
  if (!database) {
    throw new Error('Storage não inicializado.');
  }
  return database;
}

function rowToOrder(row: Record<string, unknown>): StoredOrder {
  return {
    id: String(row.id),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    date: String(row.date),
    method: String(row.method),
    amount: Number(row.amount),
    status: String(row.status) as PixPaymentStatus,
    mode: String(row.mode) as 'live' | 'demo',
    buyer: {
      name: String(row.buyer_name),
      email: String(row.buyer_email),
      ...(row.buyer_cpf_last4 ? { cpfLast4: String(row.buyer_cpf_last4) } : {}),
    },
    ...(row.mp_payment_id ? { mpPaymentId: String(row.mp_payment_id) } : {}),
    ...(row.mp_status ? { mpStatus: String(row.mp_status) } : {}),
    pixCode: String(row.pix_code || ''),
    ...(row.qr_code_base64 ? { qrCodeBase64: String(row.qr_code_base64) } : {}),
    expiresAt: Number(row.expires_at || 0),
    ...(row.license_id ? { licenseId: String(row.license_id) } : {}),
    ...(row.license_key ? { licenseKey: String(row.license_key) } : {}),
    ...(row.license_created_at
      ? { licenseCreatedAt: Number(row.license_created_at) }
      : {}),
    ...(row.license_revoked_at
      ? { licenseRevokedAt: Number(row.license_revoked_at) }
      : {}),
    ...(row.approved_at ? { approvedAt: Number(row.approved_at) } : {}),
    ...(row.email_sent_at ? { emailSentAt: Number(row.email_sent_at) } : {}),
    emailAttempts: Number(row.email_attempts || 0),
    ...(row.email_next_attempt_at
      ? { emailNextAttemptAt: Number(row.email_next_attempt_at) }
      : {}),
    ...(row.email_last_error ? { emailLastError: String(row.email_last_error) } : {}),
    version: String(row.version),
    fileSize: String(row.file_size),
    accessNonce: String(row.access_nonce || ''),
  };
}

export function initStorage(dataDir: string): void {
  fs.mkdirSync(dataDir, { recursive: true });
  database = new DatabaseSync(path.join(dataDir, 'sonaryvo.sqlite3'));
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      date TEXT NOT NULL,
      method TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      mode TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      buyer_cpf_last4 TEXT,
      mp_payment_id TEXT,
      mp_status TEXT,
      pix_code TEXT NOT NULL,
      qr_code_base64 TEXT,
      expires_at INTEGER NOT NULL,
      license_id TEXT,
      license_key TEXT,
      license_created_at INTEGER,
      license_revoked_at INTEGER,
      approved_at INTEGER,
      email_sent_at INTEGER,
      email_attempts INTEGER NOT NULL DEFAULT 0,
      email_next_attempt_at INTEGER,
      email_last_error TEXT,
      version TEXT NOT NULL,
      file_size TEXT NOT NULL,
      access_nonce TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_orders_email ON orders (buyer_email);
    CREATE INDEX IF NOT EXISTS idx_orders_mp ON orders (mp_payment_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
  `);
  const columns = database.prepare('PRAGMA table_info(orders)').all() as Array<{
    name?: string;
  }>;
  if (!columns.some((column) => column.name === 'access_nonce')) {
    database.exec("ALTER TABLE orders ADD COLUMN access_nonce TEXT NOT NULL DEFAULT ''");
  }
  const missingNonce = database
    .prepare("SELECT id FROM orders WHERE access_nonce IS NULL OR access_nonce = ''")
    .all() as Array<{ id: string }>;
  const updateNonce = database.prepare('UPDATE orders SET access_nonce = ? WHERE id = ?');
  for (const row of missingNonce) {
    updateNonce.run(crypto.randomBytes(16).toString('hex'), row.id);
  }
}

export function closeStorage(): void {
  database?.close();
  database = null;
}

export function upsertOrder(order: StoredOrder): void {
  db()
    .prepare(
      `INSERT INTO orders (
        id, created_at, updated_at, date, method, amount, status, mode,
        buyer_name, buyer_email, buyer_cpf_last4, mp_payment_id, mp_status,
        pix_code, qr_code_base64, expires_at, license_id, license_key,
        license_created_at, license_revoked_at, approved_at, email_sent_at,
        email_attempts, email_next_attempt_at, email_last_error, version, file_size,
        access_nonce
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?
      )
      ON CONFLICT(id) DO UPDATE SET
        created_at = excluded.created_at,
        updated_at = excluded.updated_at,
        date = excluded.date,
        method = excluded.method,
        amount = excluded.amount,
        status = excluded.status,
        mode = excluded.mode,
        buyer_name = excluded.buyer_name,
        buyer_email = excluded.buyer_email,
        buyer_cpf_last4 = excluded.buyer_cpf_last4,
        mp_payment_id = excluded.mp_payment_id,
        mp_status = excluded.mp_status,
        pix_code = excluded.pix_code,
        qr_code_base64 = excluded.qr_code_base64,
        expires_at = excluded.expires_at,
        license_id = excluded.license_id,
        license_key = excluded.license_key,
        license_created_at = excluded.license_created_at,
        license_revoked_at = excluded.license_revoked_at,
        approved_at = excluded.approved_at,
        email_sent_at = excluded.email_sent_at,
        email_attempts = excluded.email_attempts,
        email_next_attempt_at = excluded.email_next_attempt_at,
        email_last_error = excluded.email_last_error,
        version = excluded.version,
        file_size = excluded.file_size,
        access_nonce = excluded.access_nonce`,
    )
    .run(
      order.id,
      order.createdAt,
      order.updatedAt,
      order.date,
      order.method,
      order.amount,
      order.status,
      order.mode,
      order.buyer.name,
      order.buyer.email,
      order.buyer.cpfLast4 ?? null,
      order.mpPaymentId ?? null,
      order.mpStatus ?? null,
      order.pixCode,
      order.qrCodeBase64 ?? null,
      order.expiresAt,
      order.licenseId ?? null,
      order.licenseKey ?? null,
      order.licenseCreatedAt ?? null,
      order.licenseRevokedAt ?? null,
      order.approvedAt ?? null,
      order.emailSentAt ?? null,
      order.emailAttempts,
      order.emailNextAttemptAt ?? null,
      order.emailLastError ?? null,
      order.version,
      order.fileSize,
      order.accessNonce,
    );
}

export function getOrder(id: string): StoredOrder | null {
  const row = db().prepare('SELECT * FROM orders WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToOrder(row) : null;
}

export function getAllOrders(limit = 500): StoredOrder[] {
  const rows = db()
    .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT ?')
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map(rowToOrder);
}

export function deleteOrder(id: string): void {
  db().prepare('DELETE FROM orders WHERE id = ?').run(id);
}

export function getOrdersByIds(ids: string[]): StoredOrder[] {
  const unique = [...new Set(ids)].slice(0, 50);
  if (unique.length === 0) return [];
  const placeholders = unique.map(() => '?').join(', ');
  const rows = db()
    .prepare(`SELECT * FROM orders WHERE id IN (${placeholders}) ORDER BY created_at DESC`)
    .all(...unique) as Record<string, unknown>[];
  return rows.map(rowToOrder);
}

export function getOrdersByEmail(email: string, limit = 20): StoredOrder[] {
  const rows = db()
    .prepare(
      'SELECT * FROM orders WHERE lower(buyer_email) = lower(?) ORDER BY created_at DESC LIMIT ?',
    )
    .all(email, limit) as Record<string, unknown>[];
  return rows.map(rowToOrder);
}

export function getOrderByPaymentId(paymentId: string): StoredOrder | null {
  const row = db()
    .prepare('SELECT * FROM orders WHERE mp_payment_id = ? LIMIT 1')
    .get(paymentId) as Record<string, unknown> | undefined;
  return row ? rowToOrder(row) : null;
}

export function getPendingLiveOrders(limit = 50): StoredOrder[] {
  const rows = db()
    .prepare(
      "SELECT * FROM orders WHERE mode = 'live' AND status = 'pendente' ORDER BY created_at ASC LIMIT ?",
    )
    .all(limit) as Record<string, unknown>[];
  return rows.map(rowToOrder);
}

export function getApprovedLiveOrders(limit = 50): StoredOrder[] {
  const rows = db()
    .prepare(
      "SELECT * FROM orders WHERE mode = 'live' AND status = 'aprovado' ORDER BY updated_at DESC LIMIT ?",
    )
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map(rowToOrder);
}

export function getApprovedOrdersNeedingWork(limit = 50): StoredOrder[] {
  const now = Date.now();
  const rows = db()
    .prepare(
      `SELECT * FROM orders
       WHERE status = 'aprovado'
         AND lower(method) NOT LIKE '%cortesia%'
         AND (
           license_key IS NULL
           OR (
             email_sent_at IS NULL
             AND email_attempts < 12
             AND (email_next_attempt_at IS NULL OR email_next_attempt_at <= ?)
           )
         )
       ORDER BY approved_at ASC
       LIMIT ?`,
    )
    .all(now, limit) as Record<string, unknown>[];
  return rows.map(rowToOrder);
}

export function getCancelledOrdersWithActiveLicense(limit = 50): StoredOrder[] {
  const rows = db()
    .prepare(
      `SELECT * FROM orders
       WHERE status IN ('cancelado', 'expirado')
         AND license_id IS NOT NULL
         AND license_revoked_at IS NULL
       ORDER BY updated_at ASC
       LIMIT ?`,
    )
    .all(limit) as Record<string, unknown>[];
  return rows.map(rowToOrder);
}
