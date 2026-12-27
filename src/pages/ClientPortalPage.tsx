import { useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2, LogOut, RefreshCw, ShieldOff } from 'lucide-react';
import { SharedFooter } from '../components/Footer';
import { SharedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import {
  formatBRL,
  PRODUCT_SIZE,
  PRODUCT_VERSION,
  SUPPORT_EMAIL,
} from '../data/catalog';
import type { PixPaymentStatus } from '../types/app';

const PORTAL_SECTIONS = [
  { id: 'pedido', label: 'Meu pedido' },
  { id: 'compras', label: 'Histórico de compras' },
  { id: 'suporte', label: 'Acesso e suporte' },
] as const;

const STATUS_BADGE_MAP: Record<PixPaymentStatus, { label: string; className: string }> = {
  aprovado: {
    label: 'Aprovado',
    className: 'bg-success-container text-on-success-container',
  },
  pendente: {
    label: 'Pendente',
    className: 'bg-warning-container text-on-warning-container',
  },
  expirado: {
    label: 'Expirado',
    className: 'bg-light-error-container text-on-light-error-container',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-light-error-container text-on-light-error-container',
  },
};

const COURTESY_BADGE = {
  label: 'Cortesia',
  className: 'bg-success-container text-on-success-container',
};

function isCourtesyOrder(order: { method: string }): boolean {
  return order.method.toLowerCase().includes('cortesia');
}

function RecoveryForm({ defaultEmail = '' }: { defaultEmail?: string }) {
  const { recoverOrders } = useStore();
  const [email, setEmail] = useState(defaultEmail);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setSending(true);
    const result = await recoverOrders(email.trim());
    setSending(false);
    if (result.ok) {
      setMessage(result.message);
    } else {
      setError(result.error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div
          role="alert"
          className="p-3 bg-light-error-container text-on-light-error-container border border-light-error/20 rounded font-body text-[13px]"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="p-3 bg-success-container text-on-success-container border border-success/20 rounded font-body text-[13px] leading-5"
        >
          {message}
        </div>
      )}
      <label className="flex flex-col gap-1">
        <span className="font-label text-[14px] font-medium text-light-on-surface">
          E-mail utilizado na compra
        </span>
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="nome@dominio.com.br"
          className="w-full px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={sending}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {sending && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
        <span>{sending ? 'Enviando links...' : 'Enviar links de acesso'}</span>
      </button>
      <p className="font-body text-[13px] leading-5 text-light-on-surface-variant">
        Se existir uma compra com este e-mail, enviaremos um link para abrir o pedido e baixar o APK.
      </p>
    </form>
  );
}

export function ClientPortalPage() {
  const {
    orders,
    activeOrder,
    loadingOrders,
    navigate,
    signOut,
    downloadRelease,
    refreshActiveOrder,
    openOrderPayment,
    selectOrder,
    revokeOrderAccess,
    showToast,
  } = useStore();
  const [activeSection, setActiveSection] = useState<string>('pedido');
  const [copiedKey, setCopiedKey] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (!activeOrder && orders.length > 0) {
      selectOrder(orders[0].id);
    }
  }, [activeOrder, orders, selectOrder]);

  useEffect(() => {
    if (!activeOrder) return;
    const needsRefresh =
      activeOrder.status === 'pendente' ||
      (activeOrder.status === 'aprovado' && activeOrder.licenseKey === '');
    if (!needsRefresh) return;
    const timer = window.setInterval(() => {
      void refreshActiveOrder();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeOrder, refreshActiveOrder]);

  useEffect(() => {
    setConfirmRevoke(false);
  }, [activeOrder?.id]);

  const handleJump = (sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyKey = async () => {
    if (!activeOrder?.licenseKey) return;
    try {
      await navigator.clipboard.writeText(activeOrder.licenseKey);
    } catch {
      // Fallback ignored in restricted frames
    }
    setCopiedKey(true);
    showToast('Chave de ativação copiada.');
    window.setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleRefresh = async () => {
    const updated = await refreshActiveOrder();
    showToast(updated ? 'Status do pedido atualizado.' : 'Não foi possível atualizar o status.');
  };

  const handleRevokeAccess = async () => {
    if (!activeOrder) return;
    setRevoking(true);
    const result = await revokeOrderAccess(activeOrder.id);
    setRevoking(false);
    setConfirmRevoke(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    showToast('Acessos revogados. Solicite novos links pelo e-mail da compra.');
  };

  if (loadingOrders) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <SharedHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <p className="font-body text-[15px] text-light-on-surface-variant">
            Carregando seus pedidos...
          </p>
        </main>
        <SharedFooter />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <SharedHeader />
        <main className="flex-1 max-w-md w-full mx-auto px-4 md:px-6 py-16">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8 flex flex-col gap-6">
            <div>
              <span className="font-mono text-[12px] text-light-on-surface-variant">
                Portal de distribuição
              </span>
              <h1 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface mt-1">
                Acessar seus pedidos
              </h1>
              <p className="font-body text-[14px] leading-6 text-light-on-surface-variant mt-1">
                Abra sua compra e baixe o APK por meio de um link enviado para o e-mail usado na
                compra.
              </p>
            </div>
            <RecoveryForm />
          </div>
        </main>
        <SharedFooter />
      </div>
    );
  }

  if (!activeOrder) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <SharedHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <p className="font-body text-[15px] text-light-on-surface-variant">
            Carregando o pedido selecionado...
          </p>
        </main>
        <SharedFooter />
      </div>
    );
  }

  const badge = isCourtesyOrder(activeOrder)
    ? COURTESY_BADGE
    : STATUS_BADGE_MAP[activeOrder.status];
  const licenseReady = activeOrder.status === 'aprovado' && activeOrder.licenseKey !== '';
  const canRetryPayment =
    activeOrder.status === 'expirado' || activeOrder.status === 'cancelado';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <SharedHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-light-outline-variant">
          <div>
            <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
              Portal de distribuição
            </span>
            <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-1">
              Área do cliente
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[12px] text-light-on-surface-variant truncate max-w-[240px]">
              {activeOrder.buyer.email}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-light-on-surface-variant hover:text-light-on-surface border border-light-outline-variant px-3 py-1.5 rounded cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut size={13} aria-hidden="true" />
              Sair deste navegador
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
          <aside className="lg:col-span-3">
            <nav
              aria-label="Seções da conta"
              className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 lg:sticky lg:top-24"
            >
              {PORTAL_SECTIONS.map((section) => {
                const isActive = activeSection === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleJump(section.id)}
                    className={`px-3 py-2 rounded text-left font-label text-[14px] font-medium whitespace-nowrap transition-colors duration-100 cursor-pointer ${
                      isActive
                        ? 'bg-light-surface-container text-light-on-surface'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    {section.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="lg:col-span-9 flex flex-col gap-12">
            <section id="pedido" className="scroll-mt-24 pb-10 border-b border-light-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                  Meu pedido
                </h2>
                <span
                  role="status"
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-sm border border-light-outline-variant font-mono text-[12px] ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Chave de ativação
                    </span>
                    {licenseReady ? (
                      <p className="font-mono text-[15px] font-medium text-light-on-surface tabular-nums mt-0.5">
                        {activeOrder.licenseKey}
                      </p>
                    ) : activeOrder.status === 'aprovado' ? (
                      <p className="inline-flex items-center gap-2 font-body text-[14px] text-light-on-surface-variant mt-0.5">
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        Preparando sua licença...
                      </p>
                    ) : (
                      <p className="font-body text-[14px] text-light-on-surface-variant mt-0.5">
                        {activeOrder.status === 'pendente'
                          ? 'Aguardando confirmação do pagamento.'
                          : 'Licença não emitida para este pedido.'}
                      </p>
                    )}
                  </div>
                  {licenseReady && (
                    <button
                      type="button"
                      onClick={() => void handleCopyKey()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-[12px] font-medium text-light-on-surface transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <Copy size={14} aria-hidden="true" />
                      )}
                      <span>{copiedKey ? 'Copiada' : 'Copiar chave'}</span>
                    </button>
                  )}
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Pedido
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">
                      {activeOrder.id}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Data
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">
                      {activeOrder.date}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Valor
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">
                      {formatBRL(activeOrder.amount)}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Aplicativo
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">
                      SONARYVO {PRODUCT_VERSION} · {PRODUCT_SIZE}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-5">
                {licenseReady && (
                  <button
                    type="button"
                    onClick={() => void downloadRelease()}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download size={16} aria-hidden="true" />
                    <span>Baixar APK</span>
                  </button>
                )}
                {activeOrder.status === 'pendente' && (
                  <button
                    type="button"
                    onClick={() => openOrderPayment(activeOrder.id)}
                    className="inline-flex items-center justify-center px-6 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Continuar pagamento
                  </button>
                )}
                {canRetryPayment && (
                  <button
                    type="button"
                    onClick={() => navigate('checkout')}
                    className="inline-flex items-center justify-center px-6 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Gerar novo Pix
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface rounded font-label text-[14px] font-medium border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  <span>Atualizar status</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('install-guide')}
                  className="inline-flex items-center justify-center px-4 py-2.5 font-label text-[14px] font-medium text-light-primary hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Instruções de instalação
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRevoke(true)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-light-surface-container-lowest text-light-error rounded font-label text-[14px] font-medium border border-light-error/30 hover:bg-light-error-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldOff size={15} aria-hidden="true" />
                  <span>Revogar acessos</span>
                </button>
              </div>

              {confirmRevoke && (
                <div
                  role="alertdialog"
                  aria-label="Confirmar revogação de acessos"
                  className="mt-4 p-4 bg-light-error-container/60 border border-light-error/30 rounded-md flex flex-col gap-3"
                >
                  <p className="font-body text-[14px] leading-6 text-light-on-surface">
                    Isso invalida os links deste pedido e as sessões em outros navegadores. A
                    licença do aplicativo continua ativa. Para voltar a acessar, você precisará
                    pedir novos links pelo e-mail da compra.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={revoking}
                      onClick={() => void handleRevokeAccess()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-light-error text-light-on-error rounded font-label text-[13px] font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {revoking && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                      <span>{revoking ? 'Revogando...' : 'Confirmar revogação'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRevoke(false)}
                      className="px-4 py-2 font-label text-[13px] font-medium text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <p className="font-body text-[13px] leading-5 text-light-on-surface-variant mt-4">
                O vínculo do aparelho é feito pelo próprio aplicativo. Ao ativar a mesma chave em
                outro Android, a sessão anterior é encerrada automaticamente na próxima checagem
                online.
              </p>
              {activeOrder.status === 'aprovado' && (
                <p className="font-body text-[13px] leading-5 text-light-on-surface-variant mt-2">
                  {activeOrder.mode === 'demo'
                    ? 'Este pedido foi criado em modo demonstração; a chave não ativa o aplicativo.'
                    : activeOrder.emailSent
                      ? `A licença e o link de download foram enviados para ${activeOrder.buyer.email}.`
                      : 'A licença e o link de download estão sendo enviados para o e-mail da compra.'}
                </p>
              )}
            </section>

            <section id="compras" className="scroll-mt-24 pb-10 border-b border-light-outline-variant">
              <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface mb-4">
                Histórico de compras
              </h2>
              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                      {['Pedido', 'Data', 'Valor', 'Status', ''].map((label) => (
                        <th
                          key={label || 'acoes'}
                          scope="col"
                          className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {orders.map((order) => {
                      const rowBadge = isCourtesyOrder(order)
                        ? COURTESY_BADGE
                        : STATUS_BADGE_MAP[order.status];
                      const selected = order.id === activeOrder.id;
                      return (
                        <tr key={order.id}>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface tabular-nums">
                            {order.id}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                            {order.date}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface tabular-nums">
                            {formatBRL(order.amount)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[12px] ${rowBadge.className}`}
                            >
                              {rowBadge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-3">
                              {!selected && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    selectOrder(order.id);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="font-label text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                                >
                                  Abrir
                                </button>
                              )}
                              {order.status === 'pendente' && (
                                <button
                                  type="button"
                                  onClick={() => openOrderPayment(order.id)}
                                  className="font-label text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                                >
                                  Pagar Pix
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="suporte" className="scroll-mt-24 flex flex-col gap-4">
              <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Acesso e suporte
              </h2>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                Está em outro navegador ou aparelho? Informe o e-mail da compra para receber os
                links dos seus pedidos. Para dúvidas sobre instalação, ativação ou reembolso, fale
                com o suporte em{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-light-primary underline underline-offset-4"
                >
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
              <p className="font-body text-[13px] leading-5 text-light-on-surface-variant">
                Os links de acesso e a sessão expiram automaticamente. O botão “Sair deste
                navegador” remove apenas este dispositivo; para invalidar links e outros
                navegadores, use “Revogar acessos” no pedido.
              </p>
              <div className="max-w-xl bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5">
                <RecoveryForm defaultEmail={activeOrder.buyer.email} />
              </div>
            </section>
          </div>
        </div>
      </main>

      <SharedFooter />
    </div>
  );
}
