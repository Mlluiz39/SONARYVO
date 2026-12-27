import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, RefreshCw } from 'lucide-react';
import { FocusedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { formatBRL } from '../data/catalog';
import type { PixPaymentStatus } from '../types/app';

const STATUS_OPTIONS: Array<{ value: PixPaymentStatus; label: string }> = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'expirado', label: 'Expirado' },
  { value: 'cancelado', label: 'Cancelado' },
];

function formatCountdown(secondsLeft: number): string {
  const safe = Math.max(0, secondsLeft);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PixPaymentPage() {
  const {
    activeOrder,
    loadingOrders,
    paymentMode,
    navigate,
    refreshActiveOrder,
    updateActiveOrderStatus,
    showToast,
  } = useStore();
  const [selectedState, setSelectedState] = useState<PixPaymentStatus>(
    activeOrder?.status || 'pendente',
  );
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.floor(((activeOrder?.expiresAt || Date.now()) - Date.now()) / 1000)),
  );

  useEffect(() => {
    if (activeOrder) setSelectedState(activeOrder.status);
  }, [activeOrder?.status]);

  useEffect(() => {
    if (!activeOrder || selectedState !== 'pendente') return;
    const interval = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor((activeOrder.expiresAt - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setSelectedState('expirado');
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [selectedState, activeOrder?.expiresAt]);

  // Automatic status polling while payment is pending
  useEffect(() => {
    if (!activeOrder || selectedState !== 'pendente') return;
    const poller = window.setInterval(async () => {
      const updated = await refreshActiveOrder();
      if (updated && updated.status === 'aprovado') {
        showToast('Pagamento Pix confirmado.');
        navigate('confirmation');
      }
    }, 5000);
    return () => window.clearInterval(poller);
  }, [selectedState, refreshActiveOrder, navigate, showToast]);

  const handleManualCheck = async () => {
    setChecking(true);
    const updated = await refreshActiveOrder();
    setChecking(false);

    if (updated?.status === 'aprovado') {
      showToast('Pagamento Pix confirmado.');
      navigate('confirmation');
      return;
    }
    if (updated?.status === 'expirado' || updated?.status === 'cancelado') {
      setSelectedState(updated.status);
      return;
    }
    showToast('Pagamento ainda aguardando confirmação.');
  };

  const handleSelectState = async (next: PixPaymentStatus) => {
    setSelectedState(next);
    await updateActiveOrderStatus(next);
    if (next === 'pendente') {
      setSecondsLeft(15 * 60);
    }
  };

  const handleCopyPix = async () => {
    try {
      await navigator.clipboard.writeText(activeOrder?.pixCode || '');
    } catch {
      // Fallback ignored in restricted clipboard environments
    }
    setCopied(true);
    showToast('Código Pix copia e cola copiado.');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const isDemoMode = paymentMode === 'demo';
  const qrImageSrc =
    activeOrder?.qrCodeBase64 && /^[A-Za-z0-9+/=]+$/.test(activeOrder.qrCodeBase64)
      ? `data:image/png;base64,${activeOrder.qrCodeBase64}`
      : null;

  if (loadingOrders) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <FocusedHeader showBrand rightText="Carregando pedido" />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <p className="font-body text-[15px] text-light-on-surface-variant">
            Carregando seu pedido...
          </p>
        </main>
      </div>
    );
  }

  if (!activeOrder) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <FocusedHeader showBrand rightText="Pedido não encontrado" />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 text-center">
            <h1 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
              Nenhum pedido selecionado
            </h1>
            <p className="font-body text-[14px] leading-6 text-light-on-surface-variant mt-2">
              Gere uma nova cobrança ou abra os links enviados para o seu e-mail.
            </p>
            <button
              type="button"
              onClick={() => navigate('checkout')}
              className="mt-5 inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium cursor-pointer"
            >
              Ir para o checkout
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <FocusedHeader
        backLabel="Alterar dados"
        onBack={() => navigate('checkout')}
        rightText={`Pedido ${activeOrder.id}`}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-10 md:py-16">
        {/* 4-state switcher shown only in demo mode */}
        {isDemoMode && (
          <div className="mb-8 p-4 bg-light-surface-container-low border border-light-outline-variant rounded-md flex flex-wrap items-center justify-between gap-4">
            <span className="font-mono text-[12px] text-light-on-surface-variant">
              Simulação de estados (modo demonstração):
            </span>
            <div
              className="flex flex-wrap items-center gap-1"
              role="tablist"
              aria-label="Estados do pagamento Pix"
            >
              {STATUS_OPTIONS.map((opt) => {
                const active = selectedState === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectState(opt.value)}
                    className={`px-3 py-1.5 rounded-sm font-mono text-[12px] border transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Pendente */}
        {selectedState === 'pendente' && (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant">
              <div>
                <span className="font-mono text-[12px] text-light-on-surface-variant">
                  Pagamento Pix · Mercado Pago
                </span>
                <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-1">
                  Escaneie ou copie o código Pix
                </h1>
              </div>
              <span
                role="status"
                className="inline-flex items-center px-3 py-1 rounded-sm bg-warning-container text-on-warning-container border border-warning/20 font-mono text-[12px]"
              >
                Pendente
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-8 items-start">
              {/* QR Code column */}
              <div className="md:col-span-5 flex flex-col items-center gap-4 p-6 bg-light-surface-container-low border border-light-outline-variant rounded">
                <div
                  className="w-52 h-52 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-3 flex items-center justify-center"
                  aria-label="QR Code Pix"
                >
                  {qrImageSrc ? (
                    <img
                      src={qrImageSrc}
                      alt="QR Code para pagamento Pix"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 120 120"
                      className="w-full h-full text-light-on-surface"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="8" y="8" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="4" />
                      <rect x="16" y="16" width="12" height="12" />
                      <rect x="84" y="8" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="4" />
                      <rect x="92" y="16" width="12" height="12" />
                      <rect x="8" y="84" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="4" />
                      <rect x="16" y="92" width="12" height="12" />
                      <rect x="46" y="12" width="8" height="8" />
                      <rect x="62" y="12" width="12" height="8" />
                      <rect x="46" y="28" width="16" height="8" />
                      <rect x="12" y="46" width="8" height="16" />
                      <rect x="28" y="54" width="16" height="8" />
                      <rect x="52" y="48" width="16" height="16" />
                      <rect x="76" y="48" width="8" height="24" />
                      <rect x="92" y="46" width="18" height="8" />
                      <rect x="48" y="76" width="12" height="8" />
                      <rect x="72" y="84" width="12" height="12" />
                      <rect x="92" y="76" width="16" height="12" />
                      <rect x="52" y="96" width="16" height="12" />
                      <rect x="92" y="98" width="16" height="10" />
                    </svg>
                  )}
                </div>
                <div className="text-center">
                  <p className="font-mono text-[12px] text-light-on-surface-variant">
                    Tempo de validade
                  </p>
                  <p className="font-mono text-[24px] leading-[30px] font-medium text-light-on-surface tabular-nums">
                    {formatCountdown(secondsLeft)}
                  </p>
                </div>
              </div>

              {/* Copy & paste column */}
              <div className="md:col-span-7 flex flex-col gap-6">
                <div className="grid grid-cols-2 gap-4 pb-4 border-b border-light-outline-variant">
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Número do pedido
                    </span>
                    <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-0.5">
                      {activeOrder.id}
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Valor total
                    </span>
                    <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-0.5">
                      {formatBRL(activeOrder.amount)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pix-code-input"
                    className="font-label text-[14px] font-medium text-light-on-surface"
                  >
                    Código Pix copia e cola
                  </label>
                  <textarea
                    id="pix-code-input"
                    readOnly
                    rows={3}
                    value={activeOrder.pixCode}
                    className="w-full p-4 bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded font-mono text-[12px] leading-[18px] resize-none focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copied ? 'Código copiado' : 'Copiar código'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={checking}
                    onClick={handleManualCheck}
                    className="inline-flex items-center gap-1.5 px-4 py-3 font-label text-[14px] font-medium text-light-on-surface border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container rounded transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      size={15}
                      className={checking ? 'animate-spin' : ''}
                      aria-hidden="true"
                    />
                    <span>Verificar pagamento</span>
                  </button>

                  {isDemoMode && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateActiveOrderStatus('aprovado');
                        navigate('confirmation');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-3 font-label text-[14px] font-medium text-light-primary hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Simular aprovação</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="font-body text-[13px] leading-5 text-light-on-surface-variant">
                  Após o pagamento no aplicativo do seu banco, a validação ocorre automaticamente
                  pelo Mercado Pago. Esta tela consulta o status a cada poucos segundos e você
                  também receberá a licença por e-mail.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Aprovado */}
        {selectedState === 'aprovado' && (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant">
              <div>
                <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                  Pedido {activeOrder.id}
                </span>
                <h2 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-1">
                  Pagamento aprovado
                </h2>
              </div>
              <span
                role="status"
                className="inline-flex items-center px-3 py-1 rounded-sm bg-success-container text-on-success-container border border-success/20 font-mono text-[12px]"
              >
                Aprovado
              </span>
            </div>
            <div className="pt-6 flex flex-col gap-5">
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                O Pix de {formatBRL(activeOrder.amount)} foi compensado pelo Mercado Pago e sua
                licença foi autorizada pelo servidor.
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => navigate('confirmation')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 cursor-pointer"
                >
                  Ir para download do APK
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Expirado */}
        {selectedState === 'expirado' && (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant">
              <div>
                <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                  Pedido {activeOrder.id}
                </span>
                <h2 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-1">
                  Código Pix expirado
                </h2>
              </div>
              <span
                role="status"
                className="inline-flex items-center px-3 py-1 rounded-sm bg-light-error-container text-light-on-error-container border border-light-error/20 font-mono text-[12px]"
              >
                Expirado
              </span>
            </div>
            <div className="pt-6 flex flex-col gap-5">
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                O prazo de 15 minutos para pagamento deste QR Code foi encerrado. Gere uma nova
                cobrança Pix para concluir a aquisição.
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => navigate('checkout')}
                  className="inline-flex items-center justify-center px-6 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 cursor-pointer"
                >
                  Gerar novo Pix
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Cancelado */}
        {selectedState === 'cancelado' && (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant">
              <div>
                <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                  Pedido {activeOrder.id}
                </span>
                <h2 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-1">
                  Pagamento cancelado
                </h2>
              </div>
              <span
                role="status"
                className="inline-flex items-center px-3 py-1 rounded-sm bg-light-error-container text-light-on-error-container border border-light-error/20 font-mono text-[12px]"
              >
                Cancelado
              </span>
            </div>
            <div className="pt-6 flex flex-col gap-5">
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                A solicitação de pagamento foi cancelada. Nenhuma cobrança foi efetuada.
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => navigate('landing')}
                  className="inline-flex items-center justify-center px-6 py-3 bg-light-surface-container-lowest text-light-on-surface rounded font-label text-[14px] font-medium border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-100 cursor-pointer"
                >
                  Voltar à página inicial
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
