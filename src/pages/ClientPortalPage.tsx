import { useState } from 'react';
import { ArrowRight, Check, Copy, Download, Smartphone } from 'lucide-react';
import { SharedFooter } from '../components/Footer';
import { SharedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import {
  formatBRL,
  PRODUCT_SIZE,
  PRODUCT_VERSION,
  RELEASE_HISTORY,
  SUPPORT_EMAIL,
} from '../data/catalog';
import type { PixPaymentStatus } from '../types/app';

const PORTAL_SECTIONS = [
  { id: 'licenca', label: 'Minha licença' },
  { id: 'aplicativos', label: 'Meus aplicativos' },
  { id: 'dispositivos', label: 'Dispositivos' },
  { id: 'versoes', label: 'Histórico de versões' },
  { id: 'compras', label: 'Histórico de compras' },
  { id: 'suporte', label: 'Suporte' },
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
    className: 'bg-light-error-container text-light-on-error-container',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-light-error-container text-light-on-error-container',
  },
};

export function ClientPortalPage() {
  const {
    activeOrder,
    orders,
    devices,
    isSignedIn,
    accountEmail,
    signOut,
    signIn,
    unlinkDevice,
    linkSampleDevice,
    downloadReleaseReceipt,
    openOrderPayment,
    navigate,
    showToast,
  } = useStore();

  const [activeSection, setActiveSection] = useState<string>('licenca');
  const [copiedKey, setCopiedKey] = useState(false);
  const [confirmUnlinkId, setConfirmUnlinkId] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState(accountEmail);

  const handleJump = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(activeOrder.licenseKey);
    } catch {
      // Fallback ignored in restricted frames
    }
    setCopiedKey(true);
    showToast('Chave de ativação copiada.');
    window.setTimeout(() => setCopiedKey(false), 2000);
  };

  if (!isSignedIn) {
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
                Acessar Área do cliente
              </h1>
              <p className="font-body text-[14px] text-light-on-surface-variant mt-1">
                Informe o e-mail utilizado na compra para visualizar sua licença e downloads.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                signIn(loginEmail);
              }}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-[14px] font-medium text-light-on-surface">
                  E-mail cadastrado
                </span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full px-4 py-3 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 cursor-pointer"
              >
                Entrar na conta
              </button>
            </form>
          </div>
        </main>
        <SharedFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <SharedHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-10 md:py-14">
        {/* Account identity */}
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
              {accountEmail}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="font-label text-[12px] font-medium text-light-on-surface-variant hover:text-light-on-surface border border-light-outline-variant px-3 py-1.5 rounded cursor-pointer whitespace-nowrap shrink-0"
            >
              Sair
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
          {/* Sidebar navigation */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Seções da conta"
              className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 lg:sticky lg:top-24"
            >
              {PORTAL_SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleJump(sec.id)}
                    className={`px-3 py-2 rounded text-left font-label text-[14px] font-medium whitespace-nowrap transition-colors duration-100 cursor-pointer ${
                      isActive
                        ? 'bg-light-surface-container text-light-on-surface'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main portal sections */}
          <div className="lg:col-span-9 flex flex-col gap-12">
            {/* Minha licença */}
            <section id="licenca" className="scroll-mt-24 pb-10 border-b border-light-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                  Minha licença
                </h2>
                <span
                  role="status"
                  className="inline-flex items-center px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container border border-success/20 font-mono text-[12px]"
                >
                  Ativa
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Chave de ativação
                    </span>
                    <p className="font-mono text-[14px] font-medium text-light-on-surface tabular-nums mt-0.5">
                      {activeOrder.licenseKey}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyKey}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-[12px] font-medium text-light-on-surface transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedKey ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <Copy size={14} aria-hidden="true" />
                    )}
                    <span>{copiedKey ? 'Copiada' : 'Copiar chave'}</span>
                  </button>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Regra de uso
                    </span>
                    <p className="font-body text-[15px] text-light-on-surface mt-0.5">
                      1 aparelho ativo por chave
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                      Verificação da licença
                    </span>
                    <p className="font-body text-[15px] text-light-on-surface mt-0.5">
                      Ativada e verificada periodicamente via Keystore
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Meus aplicativos */}
            <section
              id="aplicativos"
              className="scroll-mt-24 pb-10 border-b border-light-outline-variant"
            >
              <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface mb-4">
                Meus aplicativos
              </h2>
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-title text-[18px] leading-6 font-medium text-light-on-surface">
                      SONARYVO para Android
                    </h3>
                    <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                      {PRODUCT_VERSION}
                    </span>
                  </div>
                  <p className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                    arm64-v8a · Android 7.0+ · {PRODUCT_SIZE} · Build release assinado
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadReleaseReceipt(PRODUCT_VERSION)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download size={16} aria-hidden="true" />
                  <span>Baixar APK</span>
                </button>
              </div>
            </section>

            {/* Gerenciamento de dispositivos */}
            <section
              id="dispositivos"
              className="scroll-mt-24 pb-10 border-b border-light-outline-variant"
            >
              <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface mb-1">
                Gerenciamento de dispositivos
              </h2>
              <p className="font-body text-[13px] text-light-on-surface-variant mb-4">
                Ativar a chave em um novo aparelho encerra automaticamente a sessão anterior na
                próxima checagem online.
              </p>

              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
                {devices.length > 0 ? (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                        <th
                          scope="col"
                          className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                        >
                          Aparelho
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                        >
                          Sistema
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                        >
                          Última checagem
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant text-right"
                        >
                          Ação
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {devices.map((device) => (
                        <tr key={device.id}>
                          <td className="px-4 py-3.5 font-body text-[15px] text-light-on-surface">
                            {device.name}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant">
                            {device.os} · {device.abi}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                            {device.lastCheck}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            {confirmUnlinkId === device.id ? (
                              <div className="inline-flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    unlinkDevice(device.id);
                                    setConfirmUnlinkId(null);
                                  }}
                                  className="font-label text-[12px] font-medium text-light-error hover:underline cursor-pointer"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmUnlinkId(null)}
                                  className="font-label text-[12px] font-medium text-light-on-surface-variant hover:underline cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmUnlinkId(device.id)}
                                className="font-label text-[12px] font-medium text-light-error hover:underline cursor-pointer"
                              >
                                Desvincular
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <Smartphone
                        size={18}
                        className="text-light-on-surface-variant mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-body text-[14px] text-light-on-surface font-medium">
                          Nenhum aparelho vinculado
                        </p>
                        <p className="font-body text-[13px] text-light-on-surface-variant">
                          Sua chave está livre para ativação em um dispositivo Android compatível.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={linkSampleDevice}
                      className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container font-label text-[13px] font-medium text-light-on-surface whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Vincular aparelho teste
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Histórico de versões */}
            <section id="versoes" className="scroll-mt-24 pb-10 border-b border-light-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                  Histórico de versões
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('changelog')}
                  className="font-label text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                >
                  Ver changelog completo
                </button>
              </div>
              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Versão
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Publicação
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Tamanho
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant text-right"
                      >
                        Arquivo
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {RELEASE_HISTORY.map((rel) => (
                      <tr key={rel.version}>
                        <td className="px-4 py-3 font-mono text-[14px] text-light-on-surface tabular-nums">
                          {rel.version}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                          {rel.date}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                          {rel.size}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => downloadReleaseReceipt(rel.version, rel.apkFilename)}
                            className="font-label text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                          >
                            Baixar APK
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Histórico de compras */}
            <section id="compras" className="scroll-mt-24 pb-10 border-b border-light-outline-variant">
              <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface mb-4">
                Histórico de compras
              </h2>
              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Pedido
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Data
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Método
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Valor
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                      >
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {orders.map((order) => {
                      const badge = STATUS_BADGE_MAP[order.status];
                      return (
                        <tr key={order.id}>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface tabular-nums">
                            {order.id}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                            {order.date}
                          </td>
                          <td className="px-4 py-3.5 font-body text-[13px] text-light-on-surface-variant">
                            {order.method}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-light-on-surface tabular-nums">
                            {formatBRL(order.amount)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[12px] ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              {order.status === 'pendente' && (
                                <button
                                  type="button"
                                  onClick={() => openOrderPayment(order.id)}
                                  className="font-label text-[12px] font-medium text-light-primary hover:underline cursor-pointer whitespace-nowrap"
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

            {/* Suporte */}
            <section id="suporte" className="scroll-mt-24 flex flex-col gap-3">
              <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Suporte
              </h2>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                Para dúvidas sobre instalação do APK, redefinição de licença ou solicitação de
                reembolso, consulte o guia técnico ou escreva diretamente para{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-light-primary underline underline-offset-4"
                >
                  {SUPPORT_EMAIL}
                </a>{' '}
                informando o número do pedido.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('install-guide')}
                  className="inline-flex items-center gap-1.5 font-label text-[14px] font-medium text-light-primary hover:underline cursor-pointer"
                >
                  <span>Abrir instruções de instalação</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SharedFooter />
    </div>
  );
}
