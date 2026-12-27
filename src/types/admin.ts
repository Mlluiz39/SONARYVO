import type { PixPaymentStatus } from './app';

export interface AdminLicense {
  id: string;
  email: string;
  note: string;
  status: string;
  activeInstallId?: string;
  createdAt?: number;
  updatedAt?: number;
  activatedAt?: number;
  lastSeenAt?: number;
}

export interface AdminInstallation {
  installId: string;
  deviceName?: string;
  appVersion?: string;
  active: boolean;
  createdAt?: number;
  lastSeenAt?: number;
}

export interface AdminOrder {
  id: string;
  createdAt: number;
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
  licenseId?: string;
  licenseKey?: string;
  licenseCreatedAt?: number;
  licenseRevokedAt?: number;
  approvedAt?: number;
  emailSentAt?: number;
  emailAttempts: number;
  emailLastError?: string;
  license: AdminLicense | null;
}

export interface AdminSummary {
  orders: {
    total: number;
    paid: number;
    pending: number;
    courtesy: number;
    revenue: number;
  };
  licenses: {
    total: number;
    active: number;
    revoked: number;
    activated: number;
  };
}

export interface AdminOrdersResponse {
  orders: AdminOrder[];
  summary: AdminSummary;
  licenseError?: string;
}

export interface AdminOrderDetailResponse {
  order: AdminOrder;
  installations: AdminInstallation[];
  licenseError?: string;
}

export interface AdminCourtesyOrderResponse {
  ok: true;
  order: AdminOrder;
  licenseKey: string;
}
