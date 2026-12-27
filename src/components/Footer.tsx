import { SUPPORT_EMAIL } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export function SharedFooter() {
  const { navigate, openLegalDoc } = useStore();

  return (
    <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1">
          <p className="font-label text-[14px] leading-5 font-medium text-light-on-surface">
            SONARYVO — Um produto ML Apps.
          </p>
          <p className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant">
            ML Apps Software Independente · Distribuição direta para Android
          </p>
        </div>

        <nav
          aria-label="Links institucionais"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          <button
            type="button"
            onClick={() => navigate('install-guide')}
            className="font-body text-[13px] leading-5 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Suporte
          </button>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-body text-[13px] leading-5 text-light-on-surface-variant hover:text-light-on-surface"
          >
            Contato
          </a>
          <button
            type="button"
            onClick={() => openLegalDoc('termos-uso')}
            className="font-body text-[13px] leading-5 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Termos de uso
          </button>
          <button
            type="button"
            onClick={() => openLegalDoc('privacidade')}
            className="font-body text-[13px] leading-5 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Política de privacidade
          </button>
          <button
            type="button"
            onClick={() => openLegalDoc('reembolso')}
            className="font-body text-[13px] leading-5 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Política de reembolso
          </button>
          <button
            type="button"
            onClick={() => openLegalDoc('licenciamento')}
            className="font-body text-[13px] leading-5 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Licenciamento
          </button>
        </nav>
      </div>
    </footer>
  );
}
