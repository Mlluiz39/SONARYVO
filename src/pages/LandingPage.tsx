import { ArrowDown } from 'lucide-react';
import {
  AudioControlPreview,
  CloudStoragePreview,
  HeroPlayerPreview,
  LibraryFoldersPreview,
  QueuePreview,
} from '../components/AppPreviews';
import { SharedFooter } from '../components/Footer';
import { SharedHeader } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { formatBRL, PRODUCT_PRICE_BRL, PRODUCT_VERSION, TECHNICAL_SPECS } from '../data/catalog';

const PLAYLIST_SOURCES = ['Deezer', 'Spotify', 'YouTube', 'YouTube Music', 'CSV / TXT'];

export function LandingPage() {
  const { navigate, openLegalDoc } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <SharedHeader />

      <main className="flex-1">
        {/* Hero section — 12 columns asymmetric */}
        <section className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-20 border-b border-light-outline-variant">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="flex items-center gap-2 font-mono text-[12px] leading-[18px] text-light-on-surface-variant tabular-nums">
                <span>ML Apps · Android APK</span>
                <span className="text-light-outline-variant" aria-hidden="true">
                  /
                </span>
                <span>{PRODUCT_VERSION}</span>
              </div>

              <h1 className="font-display text-[36px] leading-[42px] md:text-[56px] md:leading-[62px] tracking-[-0.02em] font-semibold text-light-on-surface text-balance">
                Música, do seu jeito.
              </h1>

              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant max-w-prose">
                Baixe playlists do Deezer, Spotify, YouTube e YouTube Music em MP3 com tags e capa
                e reproduza sua biblioteca no Android, do seu jeito.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('checkout')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] leading-5 font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="tabular-nums">Comprar por {formatBRL(PRODUCT_PRICE_BRL)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('landing', 'recursos')}
                  className="inline-flex items-center gap-1.5 px-4 py-3.5 font-label text-[14px] leading-5 font-medium text-light-on-surface hover:text-light-primary border border-transparent hover:border-light-outline-variant rounded transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Conhecer o aplicativo</span>
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
              </div>

              <p className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant pt-1">
                Pagamento único. Download digital para Android.
              </p>
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <HeroPlayerPreview />
            </div>
          </div>
        </section>

        {/* Features section */}
        <section id="recursos" className="max-w-7xl mx-auto px-4 md:px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-12 border-b border-light-outline-variant">
            <div className="lg:col-span-4">
              <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
                Conversão + reprodução
              </span>
            </div>
            <div className="lg:col-span-8">
              <h2 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] tracking-[-0.015em] font-semibold text-light-on-surface text-balance">
                Do link da playlist ao MP3. E do MP3 ao seu player.
              </h2>
            </div>
          </div>

          {/* 01: Download de playlists */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-12 border-b border-light-outline-variant">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-mono text-[12px] leading-[18px]">
                <span className="text-light-on-surface-variant tabular-nums">01</span>
                <span className="text-light-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="text-success font-medium">Implementado</span>
              </div>
              <h3 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Baixe playlists em MP3
              </h3>
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                Importe playlists dos principais provedores e receba as faixas em MP3, prontas
                para tocar no seu Android.
              </p>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                O SONARYVO lê a playlist, resolve as faixas, baixa o áudio e converte para MP3 com
                tags ID3 e capa. Também aceita uma lista em CSV ou TXT com uma faixa por linha.
              </p>
              <p className="font-body text-[12px] leading-5 text-light-on-surface-variant">
                Use apenas playlists e conteúdos que você tem direito de acessar. O SONARYVO é um
                projeto independente, sem vínculo com Deezer, Spotify, YouTube ou Google.
              </p>
            </div>
            <div className="lg:col-span-7">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-light-outline-variant">
                  <div>
                    <span className="font-mono text-[12px] text-light-on-surface-variant">
                      Fontes de playlist
                    </span>
                    <p className="font-headline text-[20px] leading-7 font-medium text-light-on-surface mt-1">
                      Cole o link. A playlist vira MP3.
                    </p>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container border border-success/20 font-mono text-[12px] whitespace-nowrap">
                    Download + conversão
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-5">
                  {PLAYLIST_SOURCES.map((source) => (
                    <div
                      key={source}
                      className="flex items-center justify-center px-3 py-3.5 bg-light-surface-container-low border border-light-outline-variant rounded font-mono text-[13px] text-light-on-surface text-center"
                    >
                      {source}
                    </div>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 pt-5 border-t border-light-outline-variant">
                  <div>
                    <span className="font-label text-[11px] font-medium text-light-on-surface-variant">
                      Saída
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">MP3</p>
                  </div>
                  <div>
                    <span className="font-label text-[11px] font-medium text-light-on-surface-variant">
                      Qualidade
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">
                      128–320 kbps
                    </p>
                  </div>
                  <div>
                    <span className="font-label text-[11px] font-medium text-light-on-surface-variant">
                      Metadados
                    </span>
                    <p className="font-mono text-[13px] text-light-on-surface mt-0.5">
                      Tags + capa
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* 02: Reprodução */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-12 border-b border-light-outline-variant">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-mono text-[12px] leading-[18px]">
                <span className="text-light-on-surface-variant tabular-nums">02</span>
                <span className="text-light-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="text-success font-medium">Implementado</span>
              </div>
              <h3 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Reprodução
              </h3>
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                Interface dedicada à reprodução musical, controle de faixas e organização da
                biblioteca.
              </p>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                Serviço em segundo plano com MediaSession nativa, controles na tela de bloqueio,
                suporte a fones Bluetooth e gestão automática de foco de áudio em chamadas.
              </p>
            </div>
            <div className="lg:col-span-7">
              <QueuePreview />
            </div>
          </article>

          {/* 03: Controle de áudio */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-12 border-b border-light-outline-variant">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <AudioControlPreview />
            </div>
            <div className="lg:col-span-5 order-1 lg:order-2 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-mono text-[12px] leading-[18px]">
                <span className="text-light-on-surface-variant tabular-nums">03</span>
                <span className="text-light-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="text-success font-medium">Implementado</span>
              </div>
              <h3 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Controle de áudio
              </h3>
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                Equalizador e ajustes de reprodução.
              </p>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                Controle de velocidade de 0.5x a 2.0x, modos de repetição, reprodução aleatória e
                timer programável para pausa automática.
              </p>
            </div>
          </article>

          {/* 04: Sua biblioteca */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-12 border-b border-light-outline-variant">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-mono text-[12px] leading-[18px]">
                <span className="text-light-on-surface-variant tabular-nums">04</span>
                <span className="text-light-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="text-success font-medium">Implementado</span>
              </div>
              <h3 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Sua biblioteca
              </h3>
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                Organização de músicas, álbuns, artistas e playlists.
              </p>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                Indexação direta via MediaStore do Android com extração de capas sob demanda e
                navegação por pastas específicas do armazenamento interno ou cartão SD via SAF.
              </p>
            </div>
            <div className="lg:col-span-7">
              <LibraryFoldersPreview />
            </div>
          </article>

          {/* 05: Armazenamento local e nuvem */}
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-12 border-b border-light-outline-variant">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <CloudStoragePreview />
            </div>
            <div className="lg:col-span-5 order-1 lg:order-2 flex flex-col gap-4">
              <div className="flex items-center gap-2 font-mono text-[12px] leading-[18px]">
                <span className="text-light-on-surface-variant tabular-nums">05</span>
                <span className="text-light-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="text-light-on-surface-variant font-medium">Planejado</span>
              </div>
              <h3 className="font-headline text-[24px] leading-[30px] font-medium text-light-on-surface">
                Armazenamento local e nuvem
              </h3>
              <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                Integração prevista com Google Drive e gerenciamento de arquivos disponíveis no
                dispositivo.
              </p>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                O gerenciamento de pastas locais via SAF já opera na versão atual. A conexão direta
                com contas Google Drive encontra-se em desenvolvimento para atualizações futuras.
              </p>
            </div>
          </article>
        </section>

        {/* Technical Specifications */}
        <section
          id="especificacoes"
          className="max-w-7xl mx-auto px-4 md:px-6 py-16 border-b border-light-outline-variant"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 flex flex-col gap-3">
              <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
                Ficha técnica
              </span>
              <h2 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] tracking-[-0.015em] font-semibold text-light-on-surface text-balance">
                Especificações do pacote Android.
              </h2>
              <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                Parâmetros de compilação e requisitos mínimos do APK distribuído diretamente pela
                ML Apps.
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                      <th
                        scope="col"
                        className="px-6 py-3 font-label text-[12px] leading-4 font-medium text-light-on-surface-variant"
                      >
                        Parâmetro
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 font-label text-[12px] leading-4 font-medium text-light-on-surface-variant"
                      >
                        Especificação
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {TECHNICAL_SPECS.map((row) => (
                      <tr key={row.label}>
                        <td className="px-6 py-3.5 font-body text-[15px] leading-6 text-light-on-surface-variant">
                          {row.label}
                        </td>
                        <td
                          className={`px-6 py-3.5 text-light-on-surface ${
                            row.mono
                              ? 'font-mono text-[14px] leading-5 tabular-nums'
                              : 'font-body text-[15px] leading-6'
                          }`}
                        >
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Direct Purchase Section */}
        <section id="comprar" className="max-w-7xl mx-auto px-4 md:px-6 py-16">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-8 md:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 flex flex-col gap-3">
                <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
                  Aquisição direta
                </span>
                <h2 className="font-headline text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-semibold text-light-on-surface">
                  SONARYVO
                </h2>
                <p className="font-body text-[18px] leading-7 text-light-on-surface-variant">
                  Licença individual. Pagamento único, sujeito à confirmação do modelo comercial.
                </p>
                <p className="font-body text-[15px] leading-6 text-light-on-surface-variant">
                  Pagamento via Pix processado pelo Mercado Pago, com entrega imediata da chave de
                  ativação e do APK oficial após confirmação.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => openLegalDoc('licenciamento')}
                    className="font-body text-[13px] text-light-on-surface-variant underline underline-offset-4 hover:text-light-primary cursor-pointer"
                  >
                    Termos de licenciamento
                  </button>
                  <button
                    type="button"
                    onClick={() => openLegalDoc('reembolso')}
                    className="font-body text-[13px] text-light-on-surface-variant underline underline-offset-4 hover:text-light-primary cursor-pointer"
                  >
                    Política de reembolso
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col lg:items-end gap-4 border-t lg:border-t-0 lg:border-l border-light-outline-variant pt-6 lg:pt-0 lg:pl-8">
                <div className="flex flex-col lg:items-end">
                  <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                    Valor da licença
                  </span>
                  <span className="font-mono text-[28px] md:text-[36px] leading-[42px] font-medium text-light-on-surface tabular-nums">
                    {formatBRL(PRODUCT_PRICE_BRL)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('checkout')}
                  className="w-full lg:w-auto inline-flex items-center justify-center px-8 py-3.5 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Comprar SONARYVO
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SharedFooter />
    </div>
  );
}
