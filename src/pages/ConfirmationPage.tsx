import { useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2 } from 'lucide-react';
import { FocusedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { PRODUCT_ARCH, SUPPORT_EMAIL } from '../data/catalog';

export function ConfirmationPage() {
  const {
    activeOrder,
    loadingOrders,
    navigate,
    downloadRelease,
    refreshActiveOrder,
    showToast,
  } = useStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (
      !activeOrder ||
      activeOrder.status !== 'aprovado' ||
      activeOrder.licenseKey !== ''
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      void refreshActiveOrder();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeOrder, refreshActiveOrder]);

  const handleCopyKey = async () => {
    if (!activeOrder?.licenseKey) return;
    try {
      await navigator.clipboard.writeText(activeOrder.licenseKey);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setCopied(true);
    showToast('Chave de licença copiada.');
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (loadingOrders) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <FocusedHeader showBrand rightText="Carregando compra" maxWidthClass="max-w-4xl" />
        <main className="flex-1 flex items-center justify-center px-4">
          <p className="font-body text-[15px] text-light-on-surface-variant">
            Carregando sua compra...
          </p>
        </main>
      </div>
    );
  }

  if (!activeOrder) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <FocusedHeader showBrand rightText="Compra não encontrada" maxWidthClass="max-w-4xl" />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-6 py-16">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8 text-center">
            <h1 className="font-headline text-[26px] leading-[32px] font-semibold text-light-on-surface">
              Não encontramos esta compra neste navegador
            </h1>
            <p className="font-body text-[15px] leading-6 text-light-on-surface-variant mt-2">
              Use o link enviado para o seu e-mail ou recupere seus pedidos pela Área do cliente.
            </p>
            <div className="flex flex-wrap justify-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => navigate('portal')}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium cursor-pointer"
              >
                Recuperar meus pedidos
              </button>
              <button
                type="button"
                onClick={() => navigate('landing')}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-[14px] font-medium cursor-pointer"
              >
                Voltar ao início
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (activeOrder.status !== 'aprovado') {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
        <FocusedHeader showBrand rightText="Pagamento em aberto" maxWidthClass="max-w-4xl" />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-6 py-12 md:py-16">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8 flex flex-col gap-5">
            <div>
              <span className="font-mono text-[12px] text-light-on-surface-variant">
                Pedido {activeOrder.id}
              </span>
              <h1 className="font-headline text-[28px] leading-[34px] font-semibold text-light-on-surface mt-1">
                Pagamento ainda não confirmado
              </h1>
            </div>
            <p className="font-body text-[16px] leading-7 text-light-on-surface-variant">
              O status atual deste pedido é{' '}
              <strong className="text-light-on-surface">{activeOrder.status}</strong>. Abra a tela
              de pagamento para continuar ou gerar uma nova cobrança Pix.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('pix')}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium cursor-pointer"
              >
                Abrir pagamento
              </button>
              <button
                type="button"
                onClick={() => navigate('portal')}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded font-label text-[14px] font-medium cursor-pointer"
              >
                Área do cliente
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const licenseReady = activeOrder.licenseKey !== '';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <FocusedHeader showBrand rightText="Etapa 3 de 3 · Liberado" maxWidthClass="max-w-4xl" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8 flex flex-col gap-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-light-outline-variant">
            <div>
              <span
                role="status"
                className="inline-flex items-center px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container border border-success/20 font-mono text-[12px] mb-3"
              >
                Pagamento autorizado
              </span>
              <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface">
                Compra confirmada.
              </h1>
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant mt-1">
                O SONARYVO está disponível para download.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                Número do pedido
              </span>
              <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-1">
                {activeOrder.id}
              </p>
            </div>

            <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                Versão do aplicativo
              </span>
              <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-1">
                {activeOrder.version} ({PRODUCT_ARCH})
              </p>
            </div>

            <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                Tamanho do arquivo
              </span>
              <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-1">
                {activeOrder.fileSize}
              </p>
            </div>

            <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                  Informações da licença
                </span>
                {licenseReady ? (
                  <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-1 break-all">
                    {activeOrder.licenseKey}
                  </p>
                ) : (
                  <p className="inline-flex items-center gap-2 font-body text-[13px] text-light-on-surface-variant mt-1">
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    Preparando sua licença...
                  </p>
                )}
                <p className="font-body text-[13px] text-light-on-surface-variant mt-0.5">
                  Individual · 1 aparelho ativo
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyKey}
                disabled={!licenseReady}
                aria-label="Copiar chave de licença"
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4 pt-4 border-t border-light-outline-variant">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => void downloadRelease()}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download size={16} aria-hidden="true" />
                <span>Baixar APK</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('install-guide')}
                className="inline-flex items-center justify-center px-6 py-3.5 bg-light-surface-container-lowest text-light-on-surface rounded font-label text-[14px] font-medium border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Instruções de instalação
              </button>

              <button
                type="button"
                onClick={() => navigate('portal')}
                className="inline-flex items-center justify-center px-4 py-3.5 font-label text-[14px] font-medium text-light-primary hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Acessar minha conta
              </button>
            </div>

            <p className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
              {activeOrder.mode === 'demo'
                ? 'Modo demonstração: nenhum e-mail real foi enviado.'
                : activeOrder.emailSent
                  ? `Licença e link de download enviados para ${activeOrder.buyer.email}.`
                  : 'A licença e o link de download serão enviados para o e-mail informado na compra.'}
            </p>
            <p className="font-body text-[13px] leading-5 text-light-on-surface-variant">
              Se não encontrar o e-mail, verifique a pasta de spam ou use a Área do cliente para
              reenviar os links. Precisa de ajuda? Escreva para{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-light-primary underline underline-offset-4"
              >
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span className="font-body text-[13px] text-light-on-surface-variant">
            SONARYVO — Um produto ML Apps.
          </span>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-body text-[13px] text-light-on-surface-variant hover:text-light-on-surface"
          >
            Suporte técnico
          </a>
        </div>
      </footer>
    </div>
  );
}
