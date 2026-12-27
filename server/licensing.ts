export interface CreatedLicense {
  id: string;
  key: string;
}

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

export interface AdminLicenseDetails {
  license: AdminLicense;
  installations: AdminInstallation[];
}

export interface LicenseClient {
  configured: boolean;
  createLicense(email: string, note: string): Promise<CreatedLicense>;
  revokeLicense(licenseId: string): Promise<void>;
  restoreLicense(licenseId: string): Promise<void>;
  resetLicense(licenseId: string): Promise<void>;
  listLicenses(): Promise<AdminLicense[]>;
  getLicenseDetails(licenseId: string): Promise<AdminLicenseDetails>;
}

interface LicenseApiError extends Error {
  status?: number;
}

function toMilliseconds(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;
  return value < 1_000_000_000_000 ? value * 1000 : value;
}

function toOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function mapLicense(rawValue: unknown): AdminLicense {
  const raw = (rawValue || {}) as Record<string, unknown>;
  const activeInstallId = toOptionalString(raw.activeInstallId ?? raw.active_install_id);
  const createdAt = toMilliseconds(raw.createdAt ?? raw.created_at);
  const updatedAt = toMilliseconds(raw.updatedAt ?? raw.updated_at);
  const activatedAt = toMilliseconds(raw.activatedAt ?? raw.activated_at);
  const lastSeenAt = toMilliseconds(raw.lastSeenAt ?? raw.last_seen_at);
  return {
    id: String(raw.id ?? ''),
    email: String(raw.email ?? ''),
    note: String(raw.note ?? ''),
    status: String(raw.status ?? 'unknown'),
    ...(activeInstallId ? { activeInstallId } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(updatedAt ? { updatedAt } : {}),
    ...(activatedAt ? { activatedAt } : {}),
    ...(lastSeenAt ? { lastSeenAt } : {}),
  };
}

function mapInstallation(rawValue: unknown): AdminInstallation {
  const raw = (rawValue || {}) as Record<string, unknown>;
  const deviceName = toOptionalString(raw.device_name ?? raw.deviceName);
  const appVersion = toOptionalString(raw.app_version ?? raw.appVersion);
  const createdAt = toMilliseconds(raw.created_at ?? raw.createdAt);
  const lastSeenAt = toMilliseconds(raw.last_seen_at ?? raw.lastSeenAt);
  return {
    installId: String(raw.install_id ?? raw.installId ?? ''),
    ...(deviceName ? { deviceName } : {}),
    ...(appVersion ? { appVersion } : {}),
    active: raw.active === 1 || raw.active === true,
    ...(createdAt ? { createdAt } : {}),
    ...(lastSeenAt ? { lastSeenAt } : {}),
  };
}

export function createLicenseClient(baseUrl: string, adminToken: string): LicenseClient {
  const root = baseUrl.trim().replace(/\/+$/, '');
  const token = adminToken.trim();
  const configured = root.length > 0 && token.length > 0;

  async function request(
    route: string,
    method: 'GET' | 'POST',
    body?: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    if (!configured) {
      throw new Error('Servidor de licenças não configurado.');
    }

    let response: globalThis.Response;
    try {
      response = await fetch(`${root}${route}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      const failure = new Error(
        `Falha de comunicação com o servidor de licenças: ${
          error instanceof Error ? error.message : 'erro desconhecido'
        }`,
      ) as LicenseApiError;
      throw failure;
    }

    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const failure = new Error(
        `Servidor de licenças respondeu ${response.status}: ${
          typeof payload.error === 'string' ? payload.error : 'erro'
        }`,
      ) as LicenseApiError;
      failure.status = response.status;
      throw failure;
    }
    return payload;
  }

  return {
    configured,
    async createLicense(email: string, note: string): Promise<CreatedLicense> {
      const payload = await request('/v1/admin/licenses', 'POST', {
        email,
        note: note.slice(0, 400),
      });
      const license = payload.license as Record<string, unknown> | undefined;
      if (!license || typeof license.id !== 'string' || typeof license.key !== 'string') {
        throw new Error('Resposta inválida do servidor de licenças.');
      }
      return { id: license.id, key: license.key };
    },
    async revokeLicense(licenseId: string): Promise<void> {
      await request(`/v1/admin/licenses/${encodeURIComponent(licenseId)}/revoke`, 'POST', {});
    },
    async restoreLicense(licenseId: string): Promise<void> {
      await request(`/v1/admin/licenses/${encodeURIComponent(licenseId)}/restore`, 'POST', {});
    },
    async resetLicense(licenseId: string): Promise<void> {
      await request(`/v1/admin/licenses/${encodeURIComponent(licenseId)}/reset`, 'POST', {});
    },
    async listLicenses(): Promise<AdminLicense[]> {
      const payload = await request('/v1/admin/licenses', 'GET');
      return Array.isArray(payload.licenses) ? payload.licenses.map(mapLicense) : [];
    },
    async getLicenseDetails(licenseId: string): Promise<AdminLicenseDetails> {
      const payload = await request(
        `/v1/admin/licenses/${encodeURIComponent(licenseId)}`,
        'GET',
      );
      const license = mapLicense(payload.license);
      const installations = Array.isArray(payload.installations)
        ? payload.installations.map(mapInstallation)
        : [];
      return { license, installations };
    },
  };
}
