import { SharedFooter } from '../components/Footer';
import { SharedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { INSTALL_STEPS, TROUBLESHOOTING_ROWS } from '../data/catalog';

export function InstallGuidePage() {
  const { navigate } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <SharedHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="pb-8 border-b border-light-outline-variant">
          <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
            Documentação técnica · Android APK
          </span>
          <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-2">
            Instruções de instalação
          </h1>
          <p className="font-body text-[18px] leading-7 text-light-on-surface-variant max-w-prose mt-2">
            O SONARYVO é distribuído diretamente como pacote APK assinado (arquitetura
            arm64-v8a), sem passar por lojas de aplicativos. Siga os quatro passos abaixo no seu
            dispositivo Android.
          </p>
        </div>

        {/* Numbered installation steps */}
        <section className="divide-y divide-light-outline-variant border-b border-light-outline-variant">
          {INSTALL_STEPS.map((item) => (
            <article key={item.step} className="grid grid-cols-1 md:grid-cols-12 gap-6 py-10">
              <div className="md:col-span-3">
                <span className="font-mono text-[14px] font-medium text-light-primary tabular-nums">
                  {item.step}
                </span>
              </div>
              <div className="md:col-span-9 flex flex-col gap-2">
                <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                  {item.title}
                </h2>
                <p className="font-body text-[15px] leading-6 text-light-on-surface-variant max-w-prose">
                  {'body' in item && item.body}
                  {'bodyPrefix' in item && item.bodyPrefix}
                  {'linkLabel' in item && item.linkLabel && (
                    <button
                      type="button"
                      onClick={() => navigate('portal')}
                      className="text-light-primary underline underline-offset-4 cursor-pointer"
                    >
                      {item.linkLabel}
                    </button>
                  )}
                  {'bodyMiddle' in item && item.bodyMiddle}
                  {'code' in item && item.code && (
                    <span className="font-mono text-[12px] text-light-on-surface">{item.code}</span>
                  )}
                  {'bodySuffix' in item && item.bodySuffix}
                </p>
              </div>
            </article>
          ))}
        </section>

        {/* Technical notes & troubleshooting */}
        <section className="pt-12">
          <h2 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface mb-4">
            Observações técnicas e diagnóstico
          </h2>
          <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                  >
                    Situação
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] font-medium text-light-on-surface-variant"
                  >
                    Procedimento recomendado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {TROUBLESHOOTING_ROWS.map((row) => (
                  <tr key={row.issue}>
                    <td className="px-4 py-3.5 font-body text-[15px] text-light-on-surface">
                      {row.issue}
                    </td>
                    <td className="px-4 py-3.5 font-body text-[13px] leading-5 text-light-on-surface-variant">
                      {row.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <SharedFooter />
    </div>
  );
}
