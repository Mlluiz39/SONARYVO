import { useEffect } from 'react';
import { X } from 'lucide-react';
import { LEGAL_DOCS } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export function LegalModal() {
  const { legalDoc, closeLegalDoc } = useStore();

  useEffect(() => {
    if (!legalDoc) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLegalDoc();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [legalDoc, closeLegalDoc]);

  if (!legalDoc) return null;

  const doc = LEGAL_DOCS[legalDoc];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface-container-lowest/60 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={closeLegalDoc}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] flex flex-col bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between gap-4 bg-light-surface-container-low">
          <div>
            <h2
              id="legal-modal-title"
              className="font-headline text-[20px] leading-6 font-medium text-light-on-surface"
            >
              {doc.title}
            </h2>
            <p className="font-mono text-[12px] text-light-on-surface-variant mt-0.5 tabular-nums">
              Atualizado em {doc.updatedAt}
            </p>
          </div>
          <button
            type="button"
            onClick={closeLegalDoc}
            aria-label="Fechar janela"
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors duration-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-5">
          {doc.sections.map((section) => (
            <section key={section.heading} className="flex flex-col gap-1.5">
              <h3 className="font-label text-[14px] font-medium text-light-on-surface">
                {section.heading}
              </h3>
              <p className="font-body text-[14px] leading-6 text-light-on-surface-variant">
                {section.text}
              </p>
            </section>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-light-outline-variant bg-light-surface-container-low flex justify-end">
          <button
            type="button"
            onClick={closeLegalDoc}
            className="px-4 py-2 bg-light-primary text-light-on-primary rounded font-label text-[14px] font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
