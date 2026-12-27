export type AppRoute =
  | 'landing'
  | 'checkout'
  | 'pix'
  | 'confirmation'
  | 'portal'
  | 'changelog'
  | 'install-guide';

export type PixPaymentStatus = 'pendente' | 'aprovado' | 'expirado' | 'cancelado';

export type LegalDocKey =
  | 'termos-uso'
  | 'privacidade'
  | 'reembolso'
  | 'licenciamento';

export interface BuyerInfo {
  name: string;
  email: string;
  cpf: string;
}

export interface OrderRecord {
  id: string;
  date: string;
  method: string;
  amount: number;
  status: PixPaymentStatus;
  licenseKey: string;
  version: string;
  fileSize: string;
  buyer: BuyerInfo;
  pixCode: string;
  qrCodeBase64?: string;
  expiresAt: number;
  mode?: 'live' | 'demo';
  emailSent?: boolean;
}

export interface LinkedDevice {
  id: string;
  name: string;
  os: string;
  abi: string;
  lastCheck: string;
}

export interface ReleaseEntry {
  version: string;
  date: string;
  isoDate: string;
  size: string;
  apkFilename: string;
  compatibility: string;
  sha256: string;
  isCurrent?: boolean;
  added?: string[];
  improved?: string[];
  fixed?: string[];
}

export interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  format: string;
  bitrate: string;
  durationSec: number;
  folder: string;
  coverUrl: string;
}
