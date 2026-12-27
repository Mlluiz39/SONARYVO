export interface CreatedLicense {
  id: string;
  key: string;
}

export interface LicenseClient {
  configured: boolean;
  createLicense(email: string, note: string): Promise<CreatedLicense>;
  revokeLicense(licenseId: string): Promise<void>;
}

interface LicenseApiError extends Error {
  status?: number;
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
  };
}
