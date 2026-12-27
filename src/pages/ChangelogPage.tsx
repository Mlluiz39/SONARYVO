import { SharedFooter } from '../components/Footer';
import { SharedHeader } from '../components/Header';
import { RELEASE_HISTORY } from '../data/catalog';

export function ChangelogPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <SharedHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="pb-8 border-b border-light-outline-variant">
          <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
            Changelog técnico
          </span>
          <h1 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface mt-2">
            Histórico de atualizações
          </h1>
          <p className="font-body text-[18px] leading-7 text-light-on-surface-variant max-w-prose mt-2">
            Registro de versões públicas do SONARYVO para Android, alterações funcionais e
            requisitos de compatibilidade.
          </p>
        </div>

        <div className="divide-y divide-light-outline-variant">
          {RELEASE_HISTORY.map((release) => (
            <article
              key={release.version}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 py-12"
            >
              <div className="md:col-span-4 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="font-mono text-[24px] leading-[30px] font-medium text-light-on-surface tabular-nums">
                    {release.version}
                  </h2>
                  {release.isCurrent && (
                    <span className="px-2 py-0.5 rounded-sm bg-light-surface-container text-light-primary border border-light-outline-variant font-mono text-[12px]">
                      Atual
                    </span>
                  )}
                </div>
                <time
                  dateTime={release.isoDate}
                  className="font-mono text-[12px] text-light-on-surface-variant tabular-nums"
                >
                  {release.date}
                </time>
                <p className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant mt-2">
                  {release.compatibility}
                </p>
              </div>

              <div className="md:col-span-8 flex flex-col gap-6">
                {release.added && release.added.length > 0 && (
                  <div>
                    <h3 className="font-label text-[14px] font-medium text-light-on-surface mb-2">
                      Novas funcionalidades
                    </h3>
                    <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-[15px] leading-6 text-light-on-surface-variant">
                      {release.added.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {release.improved && release.improved.length > 0 && (
                  <div>
                    <h3 className="font-label text-[14px] font-medium text-light-on-surface mb-2">
                      Melhorias
                    </h3>
                    <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-[15px] leading-6 text-light-on-surface-variant">
                      {release.improved.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {release.fixed && release.fixed.length > 0 && (
                  <div>
                    <h3 className="font-label text-[14px] font-medium text-light-on-surface mb-2">
                      Correções
                    </h3>
                    <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-[15px] leading-6 text-light-on-surface-variant">
                      {release.fixed.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>

      <SharedFooter />
    </div>
  );
}
