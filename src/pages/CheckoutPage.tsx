import { useState } from 'react';
import { Loader2, Mail, QrCode } from 'lucide-react';
import { FocusedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { formatBRL, PRODUCT_PRICE_BRL, PRODUCT_VERSION } from '../data/catalog';

function formatCpf(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function CheckoutPage() {
  const { navigate, createOrder, openLegalDoc, activeOrder, paymentMode } = useStore();
  const [name, setName] = useState(activeOrder?.buyer.name || '');
  const [email, setEmail] = useState(activeOrder?.buyer.email || '');
  const [cpf, setCpf] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paymentUnavailable = paymentMode === 'loading' || paymentMode === 'unavailable';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 3) {
      setError('Informe o nome completo do comprador.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }
    if (cpf.trim() && cpf.replace(/\D/g, '').length !== 11) {
      setError('O CPF informado deve conter 11 dígitos ou permanecer em branco.');
      return;
    }
    if (!accepted) {
      setError('Aceite os Termos de licenciamento e a Política de reembolso para continuar.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const result = await createOrder({
      name: trimmedName,
      email: trimmedEmail,
      cpf: cpf.trim(),
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    navigate('pix');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <FocusedHeader
        backLabel="Voltar ao SONARYVO"
        onBack={() => navigate('landing')}
        rightText="Etapa 1 de 3 · Dados para Pix"
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-10 md:py-16">
        <div className="mb-8 pb-6 border-b border-light-outline-variant">
          <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface">
            Finalizar aquisição via Pix
          </h1>
          <p className="font-body text-[15px] leading-6 text-light-on-surface-variant mt-1">
            Preencha os dados para emissão da cobrança Pix pelo Mercado Pago e vinculação da sua
            licença.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Buyer form */}
          <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
              {error && (
                <div
                  role="alert"
                  className="p-3 bg-light-error-container text-light-on-error-container border border-light-error/20 rounded font-body text-[13px]"
                >
                  {error}
                </div>
              )}

              <label className="flex flex-col gap-1">
                <span className="font-label text-[14px] leading-5 font-medium text-light-on-surface">
                  Nome completo do comprador
                </span>
                <input
                  type="text"
                  name="nome"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Mariana Ferreira"
                  className="w-full px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-100"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[14px] leading-5 font-medium text-light-on-surface">
                  E-mail
                </span>
                <div className="relative flex items-center">
                  <Mail
                    size={16}
                    className="text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    name="email"
                    required
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@dominio.com.br"
                    aria-describedby="checkout-email-hint"
                    className="w-full pl-10 pr-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline rounded border border-light-outline-variant font-body text-[15px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-100"
                  />
                </div>
                <span
                  id="checkout-email-hint"
                  className="font-body text-[13px] leading-5 text-light-on-surface-variant"
                >
                  A chave de licença e o link de download serão enviados para este e-mail.
                </span>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[14px] leading-5 font-medium text-light-on-surface">
                  CPF{' '}
                  <span className="text-light-on-surface-variant font-normal">
                    (quando exigido pelo processamento)
                  </span>
                </span>
                <input
                  type="text"
                  name="cpf"
                  inputMode="numeric"
                  value={cpf}
                  onChange={(e) => setCpf(formatCpf(e.target.value))}
                  placeholder="000.000.000-00"
                  aria-describedby="checkout-cpf-hint"
                  className="w-full px-4 py-2.5 bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-outline rounded border border-light-outline-variant font-mono text-[14px] tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-100"
                />
                <span
                  id="checkout-cpf-hint"
                  className="font-body text-[13px] leading-5 text-light-on-surface-variant"
                >
                  Utilizado exclusivamente para validação antifraude do Mercado Pago na emissão do
                  Pix.
                </span>
              </label>

              {/* Selected payment method */}
              <div className="p-4 bg-light-surface-container-low border border-light-outline-variant rounded flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <QrCode size={18} className="text-light-primary shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-label text-[14px] font-medium text-light-on-surface">
                      Pix · Mercado Pago
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      Aprovação imediata e liberação automática da chave de licença.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[12px] text-light-on-surface tabular-nums shrink-0">
                  {formatBRL(PRODUCT_PRICE_BRL)}
                </span>
              </div>

              <div className="pt-2 border-t border-light-outline-variant">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded-sm border-light-outline accent-light-primary cursor-pointer"
                  />
                  <span className="font-body text-[13px] leading-5 text-light-on-surface-variant">
                    Li e aceito os{' '}
                    <button
                      type="button"
                      onClick={() => openLegalDoc('licenciamento')}
                      className="text-light-on-surface underline underline-offset-4 hover:text-light-primary cursor-pointer"
                    >
                      Termos de licenciamento
                    </button>{' '}
                    (1 aparelho ativo por chave) e a{' '}
                    <button
                      type="button"
                      onClick={() => openLegalDoc('reembolso')}
                      className="text-light-on-surface underline underline-offset-4 hover:text-light-primary cursor-pointer"
                    >
                      Política de reembolso
                    </button>
                    .
                  </span>
                </label>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={submitting || paymentUnavailable}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container disabled:opacity-70 transition-colors duration-100 cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                  <span>
                    {paymentMode === 'unavailable'
                      ? 'Pagamento indisponível'
                      : paymentMode === 'loading'
                        ? 'Verificando pagamento...'
                        : submitting
                          ? 'Gerando cobrança Pix...'
                          : 'Gerar Pix'}
                  </span>
                </button>
                <p className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant text-center">
                  {paymentMode === 'live' && 'Pagamento processado diretamente pelo Mercado Pago.'}
                  {paymentMode === 'demo' &&
                    'Modo demonstração ativo: esta cobrança não movimenta dinheiro real.'}
                  {paymentMode === 'unavailable' &&
                    'Pagamento Pix temporariamente indisponível. Tente novamente mais tarde.'}
                  {paymentMode === 'loading' && 'Verificando disponibilidade do pagamento...'}
                </p>
              </div>
            </form>
          </section>

          {/* Order summary */}
          <aside className="lg:col-span-5 bg-light-surface-container-low border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
            <div className="pb-2 border-b border-light-outline-variant">
              <span className="font-mono text-[12px] text-light-on-surface-variant">
                Resumo do pedido
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-title text-[18px] font-medium text-light-on-surface">
                  SONARYVO
                </p>
                <p className="font-body text-[13px] text-light-on-surface-variant">
                  Licença individual · APK Android {PRODUCT_VERSION}
                </p>
              </div>
              <span className="font-mono text-[14px] text-light-on-surface tabular-nums shrink-0">
                {formatBRL(PRODUCT_PRICE_BRL)}
              </span>
            </div>

            <div className="border-t border-light-outline-variant pt-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-[13px] text-light-on-surface-variant">
                  Processamento
                </span>
                <span className="font-mono text-[12px] text-light-on-surface">
                  Pix · Mercado Pago
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-body text-[13px] text-light-on-surface-variant">Entrega</span>
                <span className="font-mono text-[12px] text-light-on-surface">
                  Download digital (APK)
                </span>
              </div>
            </div>

            <div className="border-t border-light-outline-variant pt-4 flex items-baseline justify-between gap-2">
              <span className="font-label text-[14px] font-medium text-light-on-surface">
                Valor total
              </span>
              <span className="font-mono text-[24px] leading-[30px] font-medium text-light-on-surface tabular-nums">
                {formatBRL(PRODUCT_PRICE_BRL)}
              </span>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span className="font-body text-[13px] text-light-on-surface-variant">
            SONARYVO — Um produto ML Apps.
          </span>
          <span className="font-mono text-[12px] text-light-on-surface-variant">
            Ambiente de pagamento Pix · Mercado Pago
          </span>
        </div>
      </footer>
    </div>
  );
}
