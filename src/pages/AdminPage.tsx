import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldOff,
  Smartphone,
  X,
} from 'lucide-react';
import type {
  AdminCourtesyOrderResponse,
  AdminOrder,
  AdminOrderDetailResponse,
  AdminOrdersResponse,
} from '../types/admin';
import type { PixPaymentStatus } from '../types/app';

type AuthState = 'checking' | 'login' | 'ready';

const STATUS_LABELS: Record<PixPaymentStatus, string> = {
  aprovado: 'Aprovado',
  pendente: 'Pendente',
  expirado: 'Expirado',
  cancelado: 'Cancelado',
};

const STATUS_CLASSES: Record<PixPaymentStatus, string> = {
  aprovado: 'bg-success-container text-on-success-container',
  pendente: 'bg-warning-container text-on-warning-container',
  expirado: 'bg-light-error-container text-on-light-error-container',
  cancelado: 'bg-light-error-container text-on-light-error-container',
};

function isCourtesyOrder(order: { method: string }): boolean {
  return order.method.toLowerCase().includes('cortesia');
}

function orderStatus(order: AdminOrder): { label: string; className: string } {
  if (isCourtesyOrder(order)) {
    return { label: 'Cortesia', className: 'bg-success-container text-on-success-container' };
  }
  return {
    label: STATUS_LABELS[order.status] || order.status,
    className: STATUS_CLASSES[order.status] || 'bg-light-surface-container text-light-on-surface',
  };
}

function licenseStatus(status: string): { label: string; className: string } {
  if (status === 'active') {
    return { label: 'Ativa', className: 'bg-success-container text-on-success-container' };
  }
  if (status === 'revoked') {
    return {
      label: 'Revogada',
      className: 'bg-light-error-container text-on-light-error-container',
    };
  }
  return { label: status || '—', className: 'bg-light-surface-container text-light-on-surface' };
}

function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDateTime(value?: number): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function csvCell(value: string | number | undefined): string {
  const text = value === undefined ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function exportOrdersCsv(orders: AdminOrder[]): void {
  const header = [
    'Pedido',
    'Data',
    'Comprador',
    'Email',
    'Valor',
    'Status',
    'Metodo',
    'Chave',
    'Status da licenca',
    'Aparelho vinculado',
    'Email enviado',
  ];
  const rows = orders.map((order) => [
    order.id,
    order.date,
    order.buyer.name,
    order.buyer.email,
    order.amount.toFixed(2).replace('.', ','),
    orderStatus(order).label,
    order.method,
    order.licenseKey || '',
    order.license ? order.license.status : '',
    order.license?.activeInstallId ? 'sim' : 'nao',
    order.emailSentAt ? formatDateTime(order.emailSentAt) : 'nao',
  ]);
  const csv =
    '\ufeff' +
    [header, ...rows].map((row) => row.map((cell) => csvCell(cell)).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sonaryvo-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function Notice({
  tone,
  children,
}: {
  tone: 'success' | 'error' | 'warning';
  children: React.ReactNode;
}) {
  const className =
    tone === 'success'
      ? 'bg-success-container text-on-success-container border-success/20'
      : tone === 'error'
        ? 'bg-light-error-container text-on-light-error-container border-light-error/20'
        : 'bg-warning-container text-on-warning-container border-warning/20';
  return (
    <div role="alert" className={`p-3 border rounded font-body text-[13px] leading-5 ${className}`}>
      {children}
    </div>
  );
}

function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-4">
      <div className="font-label text-[12px] font-medium uppercase tracking-[0.06em] text-light-on-surface-variant">
        {label}
      </div>
      <div className="font-headline text-[25px] leading-[32px] font-semibold text-light-on-surface mt-2 tabular-nums">
        {value}
      </div>
      <div className="font-body text-[12px] leading-[18px] text-light-on-surface-variant mt-1">
        {detail}
      </div>
    </div>
  );
}

function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cooldownLeft = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));

  async function requestCode() {
    setRequesting(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/auth/request', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Não foi possível enviar o código.');
      }
      setCodeSent(true);
      setMessage(
        payload.message ||
          'Código enviado para o e-mail administrativo. Ele expira em 10 minutos.',
      );
      setCooldownUntil(Date.now() + 60_000);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Não foi possível enviar o código.');
    } finally {
      setRequesting(false);
    }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setVerifying(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/auth/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Código inválido.');
      }
      onSuccess();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Código inválido.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col">
      <header className="bg-[#11131b] text-[#f8f6ff]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] leading-[16px] tracking-[0.08em] text-[#b8c4ff]">
              SONARYVO
            </div>
            <div className="font-headline text-[18px] leading-[24px] font-semibold">
              Painel administrativo
            </div>
          </div>
          <a
            href="/"
            className="font-label text-[13px] text-[#cad3ff] hover:text-white transition-colors"
          >
            Voltar para a loja
          </a>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded border border-light-outline-variant bg-light-surface-container-lowest p-6 md:p-8">
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-light-on-surface-variant">
            Acesso restrito
          </div>
          <h1 className="font-headline text-[28px] leading-[34px] font-semibold mt-2">
            Entrar no painel
          </h1>
          <p className="font-body text-[14px] leading-6 text-light-on-surface-variant mt-2">
            Enviaremos um código de 6 dígitos para o e-mail administrativo da loja. O código
            expira em 10 minutos e só pode ser usado uma vez.
          </p>

          {error && (
            <div className="mt-5">
              <Notice tone="error">{error}</Notice>
            </div>
          )}
          {message && (
            <div className="mt-5">
              <Notice tone="success">{message}</Notice>
            </div>
          )}

          {!codeSent ? (
            <button
              type="button"
              onClick={() => void requestCode()}
              disabled={requesting || cooldownLeft > 0}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {requesting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              <Mail size={15} aria-hidden="true" />
              <span>
                {requesting
                  ? 'Enviando...'
                  : cooldownLeft > 0
                    ? `Aguarde ${cooldownLeft}s`
                    : 'Enviar código de acesso'}
              </span>
            </button>
          ) : (
            <form onSubmit={verifyCode} className="mt-6 flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[14px] font-medium">Código de acesso</span>
                <input
                  autoFocus
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  className="w-full px-4 py-3 bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline rounded border border-light-outline-variant font-mono text-[22px] tracking-[0.25em] text-center focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={verifying || code.length !== 6}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {verifying && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                <span>{verifying ? 'Verificando...' : 'Entrar'}</span>
              </button>
              <button
                type="button"
                onClick={() => void requestCode()}
                disabled={requesting || cooldownLeft > 0}
                className="font-label text-[13px] text-light-primary disabled:text-light-outline cursor-pointer"
              >
                {requesting
                  ? 'Enviando novo código...'
                  : cooldownLeft > 0
                    ? `Pedir outro código em ${cooldownLeft}s`
                    : 'Pedir outro código'}
              </button>
            </form>
          )}
          <p className="font-body text-[12px] leading-5 text-light-on-surface-variant mt-5">
            Se você não recebeu o código, confira também a pasta de spam do e-mail administrativo.
          </p>
        </div>
      </main>
    </div>
  );
}

function AdminDashboard({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [data, setData] = useState<AdminOrdersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminOrderDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [courtesyOpen, setCourtesyOpen] = useState(false);
  const [courtesyName, setCourtesyName] = useState('');
  const [courtesyEmail, setCourtesyEmail] = useState('');
  const [courtesyNote, setCourtesyNote] = useState('');
  const [courtesyBusy, setCourtesyBusy] = useState(false);
  const [courtesyError, setCourtesyError] = useState<string | null>(null);
  const [courtesyResult, setCourtesyResult] = useState<AdminCourtesyOrderResponse | null>(null);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  async function loadOrders() {
    try {
      const response = await fetch('/api/admin/orders', { credentials: 'same-origin' });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      const payload = (await response.json().catch(() => ({}))) as AdminOrdersResponse & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || 'Não foi possível carregar os pedidos.');
      }
      setData(payload);
      setLoadError(null);
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'Não foi possível carregar os pedidos.');
    } finally {
      setLoading(false);
    }
  }

  async function loadDetail(orderId: string) {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        credentials: 'same-origin',
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      const payload = (await response.json().catch(() => ({}))) as AdminOrderDetailResponse & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || 'Não foi possível carregar o pedido.');
      }
      setDetail(payload);
    } catch (caught) {
      setDetailError(caught instanceof Error ? caught.message : 'Não foi possível carregar o pedido.');
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!data) return [];
    if (!query) return data.orders;
    return data.orders.filter((order) =>
      [order.id, order.buyer.name, order.buyer.email, order.licenseKey, order.license?.email, order.license?.note]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [data, search]);

  function openDetail(orderId: string) {
    setSelectedId(orderId);
    setDetail(null);
    setDetailError(null);
    setActionMessage(null);
    setActionError(null);
    void loadDetail(orderId);
  }

  function closeDetail() {
    setSelectedId(null);
    setDetail(null);
    setDetailError(null);
    setActionMessage(null);
    setActionError(null);
  }

  async function handleLogout() {
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
    } catch {
      // A sessão local será descartada mesmo se a rede falhar.
    }
    onUnauthorized();
  }

  async function runAction(path: string, successMessage: string, confirmation?: string) {
    if (confirmation && !window.confirm(confirmation)) return;
    setActionBusy(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const response = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Não foi possível concluir a ação.');
      }
      setActionMessage(successMessage);
      if (selectedId) await loadDetail(selectedId);
      await loadOrders();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Não foi possível concluir a ação.');
    } finally {
      setActionBusy(false);
    }
  }

  async function copyLicenseKey(key: string) {
    try {
      await navigator.clipboard.writeText(key);
      setCopyMessage('Chave copiada.');
    } catch {
      setCopyMessage('Não foi possível copiar automaticamente.');
    }
    window.setTimeout(() => setCopyMessage(null), 2500);
  }

  async function submitCourtesy(event: FormEvent) {
    event.preventDefault();
    setCourtesyBusy(true);
    setCourtesyError(null);
    setCourtesyResult(null);
    try {
      const response = await fetch('/api/admin/courtesy-orders', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: courtesyName.trim(),
          email: courtesyEmail.trim(),
          note: courtesyNote.trim(),
        }),
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      const payload = (await response.json().catch(() => ({}))) as AdminCourtesyOrderResponse & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || 'Não foi possível criar a cortesia.');
      }
      setCourtesyResult(payload);
      await loadOrders();
    } catch (caught) {
      setCourtesyError(caught instanceof Error ? caught.message : 'Não foi possível criar a cortesia.');
    } finally {
      setCourtesyBusy(false);
    }
  }

  const actionButton =
    'inline-flex items-center justify-center gap-2 px-3 py-2 rounded border font-label text-[13px] font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer';

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface">
      <header className="bg-[#11131b] text-[#f8f6ff]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[11px] leading-[16px] tracking-[0.08em] text-[#b8c4ff]">
              SONARYVO
            </div>
            <div className="font-headline text-[19px] leading-[25px] font-semibold">
              Painel administrativo
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCourtesyOpen(true);
                setCourtesyResult(null);
                setCourtesyError(null);
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#f8f6ff] text-[#11131b] font-label text-[13px] font-medium hover:bg-[#cad3ff] transition-colors cursor-pointer"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Nova cortesia</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (data) exportOrdersCsv(data.orders);
              }}
              disabled={!data || data.orders.length === 0}
              className="inline-flex items-center gap-2 px-3 py-2 rounded border border-white/20 text-[#f8f6ff] font-label text-[13px] font-medium hover:border-white/40 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Download size={15} aria-hidden="true" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 px-3 py-2 rounded border border-white/20 text-[#f8f6ff] font-label text-[13px] font-medium hover:border-white/40 transition-colors cursor-pointer"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
        {data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard
                label="Receita confirmada"
                value={formatBRL(data.summary.orders.revenue)}
                detail={`${data.summary.orders.paid} venda(s) paga(s)`}
              />
              <StatCard
                label="Pedidos"
                value={String(data.summary.orders.total)}
                detail={`${data.summary.orders.pending} pendentes · ${data.summary.orders.courtesy} cortesias`}
              />
              <StatCard
                label="Licenças ativas"
                value={String(data.summary.licenses.active)}
                detail={`${data.summary.licenses.activated} com aparelho · ${data.summary.licenses.total} no total`}
              />
              <StatCard
                label="Licenças revogadas"
                value={String(data.summary.licenses.revoked)}
                detail="No Worker de licenças"
              />
            </div>

            {data.licenseError && (
              <div className="mt-4">
                <Notice tone="warning">
                  Não foi possível consultar as licenças agora: {data.licenseError}
                </Notice>
              </div>
            )}
          </>
        )}

        {loadError && (
          <div className="mt-4">
            <Notice tone="error">{loadError}</Notice>
          </div>
        )}

        <section className="mt-6 rounded border border-light-outline-variant bg-light-surface-container-lowest">
          <div className="p-4 border-b border-light-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h1 className="font-headline text-[22px] leading-[28px] font-semibold">Pedidos</h1>
              <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
                Quem comprou, valor, licença, aparelho e status de entrega.
              </p>
            </div>
            <label className="relative block w-full md:w-80">
              <span className="sr-only">Buscar pedidos</span>
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar pedido, comprador ou chave"
                className="w-full pl-9 pr-3 py-2 bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline rounded border border-light-outline-variant font-body text-[14px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
          </div>

          {loading ? (
            <div className="p-10 flex justify-center text-light-on-surface-variant">
              <Loader2 size={22} className="animate-spin" aria-label="Carregando pedidos" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-10 text-center font-body text-[14px] text-light-on-surface-variant">
              {search.trim()
                ? 'Nenhum pedido encontrado para essa busca.'
                : 'Nenhum pedido registrado ainda.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    {['Pedido', 'Comprador', 'Valor', 'Status', 'Licença', 'Aparelho', 'Data', ''].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 font-label text-[11px] font-medium uppercase tracking-[0.06em] text-light-on-surface-variant"
                        >
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredOrders.map((order) => {
                    const status = orderStatus(order);
                    const licenseInfo = order.license ? licenseStatus(order.license.status) : null;
                    return (
                      <tr key={order.id} className="align-top">
                        <td className="px-4 py-3">
                          <div className="font-mono text-[12px] font-medium">{order.id}</div>
                          <div className="font-body text-[12px] text-light-on-surface-variant mt-1">
                            {order.method}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-body text-[14px] font-medium">{order.buyer.name}</div>
                          <div className="font-body text-[12px] text-light-on-surface-variant break-all">
                            {order.buyer.email}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] tabular-nums">
                          {formatBRL(order.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded font-label text-[11px] font-medium ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {order.licenseKey ? (
                            <>
                              <div className="font-mono text-[11px] break-all">{order.licenseKey}</div>
                              {licenseInfo && (
                                <span
                                  className={`inline-flex mt-1 px-2 py-0.5 rounded font-label text-[10px] font-medium ${licenseInfo.className}`}
                                >
                                  {licenseInfo.label}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="font-body text-[13px] text-light-on-surface-variant">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-body text-[12px] text-light-on-surface-variant">
                          {order.license ? (order.license.activeInstallId ? 'Vinculado' : 'Livre') : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] whitespace-nowrap text-light-on-surface-variant">
                          {order.date}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(order.id)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded border border-light-outline-variant font-label text-[12px] font-medium hover:border-light-primary hover:text-light-primary transition-colors cursor-pointer"
                          >
                            Detalhes
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {data && (
            <div className="px-4 py-3 border-t border-light-outline-variant font-body text-[12px] text-light-on-surface-variant">
              Mostrando {filteredOrders.length} de {data.orders.length} pedido(s).
            </div>
          )}
        </section>

        <p className="font-body text-[12px] text-light-on-surface-variant mt-4">
          Este painel não fica visível na loja pública. A sessão administrativa expira em 8 horas.
        </p>
      </main>

      {selectedId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#11131b]/50"
          onClick={closeDetail}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Detalhes do pedido ${selectedId}`}
            onClick={(event) => event.stopPropagation()}
            className="h-full w-full max-w-2xl overflow-y-auto bg-light-surface shadow-xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-light-outline-variant bg-light-surface px-5 py-4">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-light-on-surface-variant">
                  Detalhes do pedido
                </div>
                <div className="font-mono text-[16px] font-medium mt-1 break-all">{selectedId}</div>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="p-2 rounded border border-light-outline-variant hover:border-light-primary transition-colors cursor-pointer"
                aria-label="Fechar detalhes"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {detailLoading && !detail ? (
                <div className="py-10 flex justify-center text-light-on-surface-variant">
                  <Loader2 size={22} className="animate-spin" aria-label="Carregando detalhes" />
                </div>
              ) : detailError && !detail ? (
                <Notice tone="error">{detailError}</Notice>
              ) : detail ? (
                <>
                  {actionError && <Notice tone="error">{actionError}</Notice>}
                  {actionMessage && (
                    <Notice tone="success">
                      <span className="inline-flex items-center gap-1.5">
                        <Check size={14} aria-hidden="true" /> {actionMessage}
                      </span>
                    </Notice>
                  )}
                  {detail.licenseError && (
                    <Notice tone="warning">
                      Licença não consultada no Worker: {detail.licenseError}
                    </Notice>
                  )}

                  <section className="rounded border border-light-outline-variant p-4">
                    <h2 className="font-headline text-[17px] font-semibold">Comprador</h2>
                    <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 font-body text-[13px]">
                      <div>
                        <dt className="text-light-on-surface-variant">Nome</dt>
                        <dd className="font-medium mt-0.5">{detail.order.buyer.name}</dd>
                      </div>
                      <div>
                        <dt className="text-light-on-surface-variant">E-mail</dt>
                        <dd className="font-medium mt-0.5 break-all">{detail.order.buyer.email}</dd>
                      </div>
                      {detail.order.buyer.cpfLast4 && (
                        <div>
                          <dt className="text-light-on-surface-variant">CPF</dt>
                          <dd className="font-medium mt-0.5">***.***.***-{detail.order.buyer.cpfLast4}</dd>
                        </div>
                      )}
                    </dl>
                  </section>

                  <section className="rounded border border-light-outline-variant p-4">
                    <h2 className="font-headline text-[17px] font-semibold">Pedido</h2>
                    <dl className="mt-3 grid grid-cols-2 gap-3 font-body text-[13px]">
                      <div>
                        <dt className="text-light-on-surface-variant">Método</dt>
                        <dd className="font-medium mt-0.5">{detail.order.method}</dd>
                      </div>
                      <div>
                        <dt className="text-light-on-surface-variant">Valor</dt>
                        <dd className="font-mono mt-0.5">{formatBRL(detail.order.amount)}</dd>
                      </div>
                      <div>
                        <dt className="text-light-on-surface-variant">Status</dt>
                        <dd className="mt-0.5">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded font-label text-[11px] font-medium ${orderStatus(detail.order).className}`}
                          >
                            {orderStatus(detail.order).label}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-light-on-surface-variant">Data</dt>
                        <dd className="font-mono mt-0.5">{detail.order.date}</dd>
                      </div>
                      <div>
                        <dt className="text-light-on-surface-variant">E-mail de acesso</dt>
                        <dd className="mt-0.5">
                          {detail.order.emailSentAt
                            ? formatDateTime(detail.order.emailSentAt)
                            : 'Ainda não enviado'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-light-on-surface-variant">Pagamento MP</dt>
                        <dd className="font-mono mt-0.5 break-all">
                          {detail.order.mpPaymentId || '—'}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="rounded border border-light-outline-variant p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-headline text-[17px] font-semibold">Licença</h2>
                        <div className="font-body text-[12px] text-light-on-surface-variant mt-1">
                          {detail.order.license
                            ? licenseStatus(detail.order.license.status).label
                            : 'Não consultada'}
                        </div>
                      </div>
                      {detail.order.licenseKey && (
                        <button
                          type="button"
                          onClick={() => void copyLicenseKey(detail.order.licenseKey || '')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded border border-light-outline-variant font-label text-[12px] font-medium hover:border-light-primary hover:text-light-primary transition-colors cursor-pointer"
                        >
                          {copyMessage ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <Copy size={14} aria-hidden="true" />
                          )}
                          <span>{copyMessage || 'Copiar chave'}</span>
                        </button>
                      )}
                    </div>
                    <dl className="mt-3 grid grid-cols-1 gap-2 font-body text-[13px]">
                      <div>
                        <dt className="text-light-on-surface-variant">Chave</dt>
                        <dd className="font-mono mt-0.5 break-all">
                          {detail.order.licenseKey || '—'}
                        </dd>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <dt className="text-light-on-surface-variant">Aparelho ativo</dt>
                          <dd className="mt-0.5">
                            {detail.order.license?.activeInstallId ? 'Sim' : 'Não'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-light-on-surface-variant">Última verificação</dt>
                          <dd className="font-mono mt-0.5">
                            {formatDateTime(detail.order.license?.lastSeenAt)}
                          </dd>
                        </div>
                      </div>
                      {detail.order.license?.note && (
                        <div>
                          <dt className="text-light-on-surface-variant">Observação da licença</dt>
                          <dd className="mt-0.5">{detail.order.license.note}</dd>
                        </div>
                      )}
                    </dl>
                  </section>

                  <section className="rounded border border-light-outline-variant p-4">
                    <h2 className="font-headline text-[17px] font-semibold">Aparelhos</h2>
                    {detail.installations.length === 0 ? (
                      <p className="font-body text-[13px] text-light-on-surface-variant mt-2">
                        Nenhum aparelho vinculado a esta licença.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {detail.installations.map((installation) => (
                          <li
                            key={installation.installId}
                            className="flex items-start gap-3 rounded border border-light-outline-variant p-3 font-body text-[13px]"
                          >
                            <Smartphone
                              size={16}
                              className="mt-0.5 shrink-0 text-light-on-surface-variant"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="font-medium break-all">
                                {installation.deviceName || installation.installId}
                              </div>
                              <div className="text-light-on-surface-variant mt-0.5">
                                Versão {installation.appVersion || '—'} ·{' '}
                                {installation.active ? 'Ativo' : 'Inativo'} · última verificação{' '}
                                {formatDateTime(installation.lastSeenAt)}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="rounded border border-light-outline-variant p-4">
                    <h2 className="font-headline text-[17px] font-semibold">Ações</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() =>
                          void runAction(
                            `/api/admin/orders/${encodeURIComponent(detail.order.id)}/resend-email`,
                            'E-mail de acesso reenviado para o comprador.',
                          )
                        }
                        className={`${actionButton} border-light-outline-variant hover:border-light-primary hover:text-light-primary`}
                      >
                        {actionBusy ? (
                          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Mail size={14} aria-hidden="true" />
                        )}
                        <span>Reenviar e-mail</span>
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() =>
                          void runAction(
                            `/api/admin/orders/${encodeURIComponent(detail.order.id)}/revoke-access`,
                            'Acessos web e links antigos invalidados.',
                            'Revogar todos os links e sessões web deste pedido? A licença do aplicativo não será alterada.',
                          )
                        }
                        className={`${actionButton} border-light-outline-variant hover:border-light-error hover:text-light-error`}
                      >
                        <ShieldOff size={14} aria-hidden="true" />
                        <span>Revogar acessos web</span>
                      </button>
                      {detail.order.license && (
                        <>
                          {detail.order.license.status === 'revoked' ? (
                            <button
                              type="button"
                              disabled={actionBusy || detail.order.status !== 'aprovado'}
                              onClick={() =>
                                void runAction(
                                  `/api/admin/orders/${encodeURIComponent(detail.order.id)}/license/restore`,
                                  'Licença restaurada no Worker.',
                                  'Restaurar a licença deste pedido?',
                                )
                              }
                              className={`${actionButton} border-light-outline-variant hover:border-light-primary hover:text-light-primary`}
                            >
                              <RefreshCw size={14} aria-hidden="true" />
                              <span>Restaurar licença</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                void runAction(
                                  `/api/admin/orders/${encodeURIComponent(detail.order.id)}/license/revoke`,
                                  'Licença revogada no Worker.',
                                  'Revogar a licença do aplicativo deste pedido?',
                                )
                              }
                              className={`${actionButton} border-light-outline-variant hover:border-light-error hover:text-light-error`}
                            >
                              <ShieldOff size={14} aria-hidden="true" />
                              <span>Revogar licença</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={actionBusy || !detail.order.license.activeInstallId}
                            onClick={() =>
                              void runAction(
                                `/api/admin/orders/${encodeURIComponent(detail.order.id)}/license/reset`,
                                'Aparelho desvinculado da licença.',
                                'Resetar o aparelho ativo desta licença? O próximo aparelho que ativar a chave ficará vinculado.',
                              )
                            }
                            className={`${actionButton} border-light-outline-variant hover:border-light-primary hover:text-light-primary`}
                          >
                            <Smartphone size={14} aria-hidden="true" />
                            <span>Resetar aparelho</span>
                          </button>
                        </>
                      )}
                    </div>
                    <p className="font-body text-[12px] leading-5 text-light-on-surface-variant mt-3">
                      Revogar a licença bloqueia o aplicativo. Revogar acessos web invalida links e
                      cookies do comprador. Restaurar licença só é permitido para pedidos aprovados.
                    </p>
                  </section>
                </>
              ) : (
                <Notice tone="error">Não foi possível carregar os detalhes.</Notice>
              )}
            </div>
          </aside>
        </div>
      )}

      {courtesyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11131b]/50 p-4"
          onClick={() => setCourtesyOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Criar cortesia"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded bg-light-surface p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-headline text-[22px] leading-[28px] font-semibold">
                  Nova cortesia
                </h2>
                <p className="font-body text-[13px] leading-5 text-light-on-surface-variant mt-1">
                  Cria uma licença no Worker e um pedido de cortesia no painel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCourtesyOpen(false)}
                className="p-2 rounded border border-light-outline-variant hover:border-light-primary transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {courtesyResult ? (
              <div className="mt-5 space-y-4">
                <Notice tone="success">
                  Licença e pedido criados. O e-mail não é enviado automaticamente.
                </Notice>
                <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-4">
                  <div className="font-label text-[12px] text-light-on-surface-variant">
                    Pedido
                  </div>
                  <div className="font-mono text-[14px] mt-1">
                    {courtesyResult.order.id}
                  </div>
                  <div className="font-label text-[12px] text-light-on-surface-variant mt-3">
                    Chave de licença
                  </div>
                  <div className="font-mono text-[16px] font-medium mt-1 break-all">
                    {courtesyResult.licenseKey}
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyLicenseKey(courtesyResult.licenseKey)}
                    className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded border border-light-outline-variant font-label text-[12px] font-medium hover:border-light-primary hover:text-light-primary transition-colors cursor-pointer"
                  >
                    <Copy size={14} aria-hidden="true" />
                    <span>{copyMessage || 'Copiar chave'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCourtesyOpen(false);
                    openDetail(courtesyResult.order.id);
                  }}
                  className="w-full px-4 py-3 rounded bg-light-primary text-light-on-primary font-label text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  Abrir pedido e enviar e-mail
                </button>
              </div>
            ) : (
              <form onSubmit={submitCourtesy} className="mt-5 flex flex-col gap-4">
                {courtesyError && <Notice tone="error">{courtesyError}</Notice>}
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[14px] font-medium">Nome do destinatário</span>
                  <input
                    required
                    value={courtesyName}
                    onChange={(event) => setCourtesyName(event.target.value)}
                    className="w-full px-4 py-2.5 bg-light-surface-container-lowest rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[14px] font-medium">E-mail</span>
                  <input
                    required
                    type="email"
                    value={courtesyEmail}
                    onChange={(event) => setCourtesyEmail(event.target.value)}
                    className="w-full px-4 py-2.5 bg-light-surface-container-lowest rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-[14px] font-medium">Observação (opcional)</span>
                  <input
                    value={courtesyNote}
                    onChange={(event) => setCourtesyNote(event.target.value)}
                    placeholder="Ex.: namorada, influencer, suporte"
                    className="w-full px-4 py-2.5 bg-light-surface-container-lowest rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={courtesyBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded bg-light-primary text-light-on-primary font-label text-[14px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {courtesyBusy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                  <span>{courtesyBusy ? 'Criando...' : 'Criar licença de cortesia'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminPage() {
  const [auth, setAuth] = useState<AuthState>('checking');

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Painel administrativo — SONARYVO';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    let cancelled = false;
    fetch('/api/admin/me', { credentials: 'same-origin' })
      .then((response) => {
        if (!cancelled) setAuth(response.ok ? 'ready' : 'login');
      })
      .catch(() => {
        if (!cancelled) setAuth('login');
      });
    return () => {
      cancelled = true;
      document.title = previousTitle;
      robots.remove();
    };
  }, []);

  if (auth === 'checking') {
    return (
      <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center">
        <Loader2 size={24} className="animate-spin" aria-label="Verificando sessão administrativa" />
      </div>
    );
  }

  if (auth === 'login') {
    return <AdminLogin onSuccess={() => setAuth('ready')} />;
  }

  return (
    <AdminDashboard
      onUnauthorized={() => {
        setAuth('login');
      }}
    />
  );
}
