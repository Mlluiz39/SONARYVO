import { useState } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function AudioWaveMark() {
  return (
    <span className="inline-flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
      <span className="w-0.5 h-2 bg-light-on-surface" />
      <span className="w-0.5 h-4 bg-light-primary" />
      <span className="w-0.5 h-3 bg-light-on-surface" />
      <span className="w-0.5 h-1.5 bg-light-on-surface" />
    </span>
  );
}

export function SharedHeader() {
  const { route, navigate } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (
    targetRoute: 'landing' | 'changelog' | 'install-guide' | 'portal' | 'checkout',
    sectionId?: string
  ) => {
    setMobileMenuOpen(false);
    navigate(targetRoute, sectionId);
  };

  return (
    <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <AudioWaveMark />
          <span className="font-title text-[18px] leading-6 font-medium text-light-on-surface tracking-[0.02em]">
            SONARYVO
          </span>
        </button>

        {/* Zone 2: Primary navigation links */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-6">
          <button
            type="button"
            onClick={() => handleNav('landing', 'recursos')}
            className="font-label text-[14px] leading-5 font-medium text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Recursos
          </button>
          <button
            type="button"
            onClick={() => handleNav('landing', 'especificacoes')}
            className="font-label text-[14px] leading-5 font-medium text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Especificações
          </button>
          <button
            type="button"
            onClick={() => handleNav('changelog')}
            aria-current={route === 'changelog' ? 'page' : undefined}
            className={`font-label text-[14px] leading-5 font-medium transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'changelog'
                ? 'text-light-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Atualizações
          </button>
          <button
            type="button"
            onClick={() => handleNav('install-guide')}
            aria-current={route === 'install-guide' ? 'page' : undefined}
            className={`font-label text-[14px] leading-5 font-medium transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'install-guide'
                ? 'text-light-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Suporte
          </button>
          <button
            type="button"
            onClick={() => handleNav('portal')}
            aria-current={route === 'portal' ? 'page' : undefined}
            className={`font-label text-[14px] leading-5 font-medium transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'portal'
                ? 'text-light-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Minha conta
          </button>
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              route === 'landing' ? handleNav('landing', 'comprar') : handleNav('checkout')
            }
            className="inline-flex items-center justify-center px-4 py-2 bg-light-primary text-light-on-primary rounded font-label text-[14px] leading-5 font-medium border border-light-primary hover:bg-light-primary-container transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Comprar
          </button>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface cursor-pointer"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-4 py-4"
        >
          <nav aria-label="Menu móvel" className="flex flex-col">
            <button
              type="button"
              onClick={() => handleNav('landing', 'recursos')}
              className="py-3 text-left font-label text-[14px] font-medium text-light-on-surface border-b border-light-outline-variant cursor-pointer"
            >
              Recursos
            </button>
            <button
              type="button"
              onClick={() => handleNav('landing', 'especificacoes')}
              className="py-3 text-left font-label text-[14px] font-medium text-light-on-surface border-b border-light-outline-variant cursor-pointer"
            >
              Especificações
            </button>
            <button
              type="button"
              onClick={() => handleNav('changelog')}
              className={`py-3 text-left font-label text-[14px] font-medium border-b border-light-outline-variant cursor-pointer ${
                route === 'changelog' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              Atualizações
            </button>
            <button
              type="button"
              onClick={() => handleNav('install-guide')}
              className={`py-3 text-left font-label text-[14px] font-medium border-b border-light-outline-variant cursor-pointer ${
                route === 'install-guide' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              Suporte
            </button>
            <button
              type="button"
              onClick={() => handleNav('portal')}
              className={`py-3 text-left font-label text-[14px] font-medium cursor-pointer ${
                route === 'portal' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              Minha conta
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}

interface FocusedHeaderProps {
  backLabel?: string;
  onBack?: () => void;
  rightText: string;
  maxWidthClass?: string;
  showBrand?: boolean;
}

export function FocusedHeader({
  backLabel,
  onBack,
  rightText,
  maxWidthClass = 'max-w-5xl',
  showBrand = false,
}: FocusedHeaderProps) {
  const { navigate } = useStore();

  return (
    <header className="bg-light-surface border-b border-light-outline-variant">
      <div
        className={`${maxWidthClass} mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4`}
      >
        {showBrand ? (
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AudioWaveMark />
            <span className="font-title text-[18px] leading-6 font-medium text-light-on-surface tracking-[0.02em]">
              SONARYVO
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span className="font-label text-[14px] font-medium">{backLabel}</span>
          </button>
        )}

        <span className="font-mono text-[12px] leading-[18px] text-light-on-surface-variant tabular-nums truncate">
          {rightText}
        </span>
      </div>
    </header>
  );
}
