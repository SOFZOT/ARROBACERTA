import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, BookOpen, Lightbulb, Target, X } from 'lucide-react';

export interface DidacticContent {
  title: string;
  badge?: string;
  concept: string;
  ruleOfThumb?: string;
  practicalDecision?: string;
  example?: string;
}

interface DidacticTooltipProps {
  content: DidacticContent;
  children?: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right' | 'auto';
  className?: string;
  iconOnly?: boolean;
  highlight?: boolean;
}

export const DidacticTooltip: React.FC<DidacticTooltipProps> = ({
  content,
  children,
  className = '',
  highlight = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: 'top' | 'bottom';
    arrowLeft: number;
    width: number;
  } | null>(null);

  const containerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const updateCoords = useCallback(() => {
    if (!containerRef.current || typeof window === 'undefined') return;
    const rect = containerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(336, vw - 24);
    const estHeight = tooltipRef.current?.offsetHeight || 280;

    const triggerCenterX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(12, Math.min(vw - width - 12, triggerCenterX - width / 2));
    const arrowLeft = Math.max(16, Math.min(width - 16, triggerCenterX - clampedLeft));

    const spaceAbove = rect.top;
    const spaceBelow = vh - rect.bottom;
    const placement: 'top' | 'bottom' =
      spaceAbove >= estHeight + 16 || spaceAbove >= spaceBelow ? 'top' : 'bottom';

    const top =
      placement === 'top'
        ? Math.max(12, rect.top - estHeight - 10)
        : Math.min(vh - estHeight - 12, rect.bottom + 10);

    setCoords({ top, left: clampedLeft, placement, arrowLeft, width });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updateCoords();
    const raf = window.requestAnimationFrame(updateCoords);
    const onResizeOrScroll = () => updateCoords();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!tooltipRef.current || !tooltipRef.current.contains(target))
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updateCoords]);

  useEffect(() => () => clearCloseTimer(), []);

  if (!content) {
    return <>{children ?? null}</>;
  }

  const handleOpenHover = () => {
    clearCloseTimer();
    setIsOpen(true);
  };

  const handleCloseHover = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 120);
  };

  const toggleTooltip = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    clearCloseTimer();
    setIsOpen((prev) => !prev);
  };

  return (
    <span
      ref={containerRef}
      className={`relative inline-flex items-center align-middle ${className}`}
      onMouseEnter={handleOpenHover}
      onMouseLeave={handleCloseHover}
    >
      {children ? (
        <span
          onClick={toggleTooltip}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              clearCloseTimer();
              setIsOpen((prev) => !prev);
            }
          }}
          className={`cursor-pointer inline-flex items-center gap-1 border-b border-dotted border-amber-500/50 hover:border-amber-400 transition-colors ${
            highlight ? 'bg-amber-500/10 px-1 py-0.5 rounded border border-amber-500/30' : ''
          }`}
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
        >
          {children}
          <HelpCircle className="w-3 h-3 text-amber-400/80 hover:text-amber-300 shrink-0 ml-0.5" />
        </span>
      ) : (
        <button
          type="button"
          onClick={toggleTooltip}
          className={`p-1 rounded-full text-stone-400 hover:text-amber-300 hover:bg-stone-800/80 transition-all focus:outline-none focus:ring-1 focus:ring-amber-500/50 cursor-pointer ${
            highlight ? 'text-amber-400 animate-pulse bg-amber-500/10' : ''
          }`}
          title={`Entenda: ${content.title}`}
          aria-label={`Explicação didática: ${content.title}`}
          aria-expanded={isOpen}
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      )}

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            onMouseEnter={handleOpenHover}
            onMouseLeave={handleCloseHover}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[9999] bg-stone-900/95 backdrop-blur-md border border-amber-500/45 rounded-xl shadow-2xl text-left duration-150 overflow-visible"
            style={{
              top: coords ? `${coords.top}px` : '-9999px',
              left: coords ? `${coords.left}px` : '-9999px',
              width: coords ? `${coords.width}px` : '320px',
              boxShadow: '0 14px 32px -6px rgba(0, 0, 0, 0.78), 0 0 18px 0 rgba(245, 158, 11, 0.16)',
            }}
          >
            {coords && (
              <div
                className={`absolute w-3 h-3 bg-stone-900 border-amber-500/45 rotate-45 pointer-events-none ${
                  coords.placement === 'top'
                    ? '-bottom-1.5 border-r border-b'
                    : '-top-1.5 border-l border-t'
                }`}
                style={{ left: `${coords.arrowLeft - 6}px` }}
              />
            )}

            <div className="p-4 max-h-[80vh] overflow-y-auto rounded-xl">
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-stone-800">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-md bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                    <BookOpen className="w-3 h-3" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/90 block">
                      {content.badge || 'Guia Didático do Produtor'}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-white leading-tight">
                      {content.title}
                    </h4>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                  }}
                  className="text-stone-400 hover:text-stone-200 p-0.5 rounded transition-colors cursor-pointer"
                  aria-label="Fechar dica"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                <div>
                  <span className="text-[11px] font-semibold text-stone-300 flex items-center gap-1">
                    <span>📘</span> O Que Significa:
                  </span>
                  <p className="text-[11px] text-stone-300 mt-0.5 pl-3 border-l border-stone-700 whitespace-pre-line">
                    {content.concept}
                  </p>
                </div>

                {content.ruleOfThumb && (
                  <div className="bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                    <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                      <Lightbulb className="w-3 h-3 text-amber-400 shrink-0" /> Regra Prática (Como Ler):
                    </span>
                    <p className="text-[11px] text-amber-100/90 mt-0.5 whitespace-pre-line">
                      {content.ruleOfThumb}
                    </p>
                  </div>
                )}

                {content.practicalDecision && (
                  <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                    <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                      <Target className="w-3 h-3 text-emerald-400 shrink-0" /> Decisão na Fazenda:
                    </span>
                    <p className="text-[11px] text-emerald-100/90 mt-0.5 whitespace-pre-line">
                      {content.practicalDecision}
                    </p>
                  </div>
                )}

                {content.example && (
                  <div className="text-[10px] text-stone-400 italic bg-stone-950 p-2 rounded border border-stone-800">
                    <strong className="text-stone-300 not-italic">Exemplo:</strong> {content.example}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </span>
  );
};
