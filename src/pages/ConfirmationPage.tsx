import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { FocusedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { PRODUCT_ARCH, SUPPORT_EMAIL } from '../data/catalog';

export function ConfirmationPage() {
  const { activeOrder, navigate, downloadReleaseReceipt, showToast } = useStore();
  const [copied, setCopied] = useState(false);

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(activeOrder.licenseKey);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setCopied(true);
    showToast('Chave de licença copiada.');
    window.setTimeout(() => setCopied(false), 2000);
  };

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

          {/* Objective order and license grid */}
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
                <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-1 break-all">
                  {activeOrder.licenseKey}
                </p>
                <p className="font-body text-[13px] text-light-on-surface-variant mt-0.5">
                  Individual · 1 aparelho ativo
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyKey}
                aria-label="Copiar chave de licença"
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container shrink-0 cursor-pointer"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Download actions */}
          <div className="flex flex-col gap-4 pt-4 border-t border-light-outline-variant">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => downloadReleaseReceipt(activeOrder.version)}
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
              Autorização de download vinculada ao token assinado do servidor após confirmação do
              pagamento Pix.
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
