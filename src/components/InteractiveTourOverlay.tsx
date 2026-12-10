import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Compass,
  RotateCcw,
  X,
} from 'lucide-react';
import {TourDefinition, TourPlacement} from '../data/interactiveTours';

interface InteractiveTourOverlayProps {
  tour: TourDefinition | null;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onClose: () => void;
  onBackToMenu: () => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface CardPosition {
  top: number;
  left: number;
  resolvedPlacement: TourPlacement;
  arrowOffset: number; // horizontal offset (for top/bottom) or vertical offset (for left/right)
}

const VIEWPORT_MARGIN = 12;
const ARROW_GAP = 14;

export const InteractiveTourOverlay: React.FC<InteractiveTourOverlayProps> = ({
  tour,
  stepIndex,
  onStepChange,
  onClose,
  onBackToMenu,
}) => {
  const step = tour?.steps[stepIndex] ?? null;
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [cardPos, setCardPos] = useState<CardPosition | null>(null);
  const scrolledStepIdRef = useRef<string | null>(null);

  const measureAndPosition = useCallback(() => {
    if (!step || step.isCompletion || !step.targetSelector) {
      setTargetRect(null);
      setCardPos(null);
      return;
    }

    const el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      setCardPos(null);
      return;
    }

    // Scroll into comfortable view once when entering this step
    if (scrolledStepIdRef.current !== step.id) {
      scrolledStepIdRef.current = step.id;
      const r0 = el.getBoundingClientRect();
      const outOfView =
        r0.top < 72 ||
        r0.bottom > window.innerHeight - 60 ||
        r0.left < 0 ||
        r0.right > window.innerWidth;
      if (outOfView) {
        el.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'nearest'});
      }
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setTargetRect(null);
      setCardPos(null);
      return;
    }

    const tRect: TargetRect = {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    };
    setTargetRect(tRect);

    const cardEl = cardRef.current;
    const cardW = cardEl ? cardEl.offsetWidth : Math.min(350, window.innerWidth - 24);
    const cardH = cardEl ? cardEl.offsetHeight : 230;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const preferred = step.placement || 'bottom';

    const spaceTop = tRect.top - VIEWPORT_MARGIN;
    const spaceBottom = vh - (tRect.top + tRect.height) - VIEWPORT_MARGIN;
    const spaceLeft = tRect.left - VIEWPORT_MARGIN;
    const spaceRight = vw - (tRect.left + tRect.width) - VIEWPORT_MARGIN;

    const fits = (p: TourPlacement) => {
      if (p === 'bottom') return spaceBottom >= cardH + ARROW_GAP;
      if (p === 'top') return spaceTop >= cardH + ARROW_GAP;
      if (p === 'right') return spaceRight >= cardW + ARROW_GAP;
      return spaceLeft >= cardW + ARROW_GAP;
    };

    let resolved: TourPlacement = preferred;
    if (!fits(preferred)) {
      const candidates: Array<{p: TourPlacement; space: number}> = [
        {p: 'bottom', space: spaceBottom},
        {p: 'top', space: spaceTop},
        {p: 'right', space: spaceRight},
        {p: 'left', space: spaceLeft},
      ];
      candidates.sort((a, b) => b.space - a.space);
      resolved = candidates[0].p;
    }

    const targetCenterX = tRect.left + tRect.width / 2;
    const targetCenterY = tRect.top + tRect.height / 2;

    let rawTop = VIEWPORT_MARGIN;
    let rawLeft = VIEWPORT_MARGIN;

    if (resolved === 'bottom') {
      rawTop = tRect.top + tRect.height + ARROW_GAP;
      rawLeft = targetCenterX - cardW / 2;
    } else if (resolved === 'top') {
      rawTop = tRect.top - cardH - ARROW_GAP;
      rawLeft = targetCenterX - cardW / 2;
    } else if (resolved === 'right') {
      rawLeft = tRect.left + tRect.width + ARROW_GAP;
      rawTop = targetCenterY - cardH / 2;
    } else {
      rawLeft = tRect.left - cardW - ARROW_GAP;
      rawTop = targetCenterY - cardH / 2;
    }

    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rawLeft, vw - cardW - VIEWPORT_MARGIN)
    );
    const clampedTop = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rawTop, vh - cardH - VIEWPORT_MARGIN)
    );

    const arrowOffset =
      resolved === 'top' || resolved === 'bottom'
        ? Math.max(22, Math.min(targetCenterX - clampedLeft, cardW - 22))
        : Math.max(22, Math.min(targetCenterY - clampedTop, cardH - 22));

    setCardPos({
      top: clampedTop,
      left: clampedLeft,
      resolvedPlacement: resolved,
      arrowOffset,
    });
  }, [step]);

  useLayoutEffect(() => {
    measureAndPosition();
  }, [measureAndPosition, stepIndex]);

  useEffect(() => {
    if (!step || step.isCompletion) return;

    // Retry measurement slightly after step mount so modals / tabs finish rendering
    const timers = [60, 180, 360].map((ms) =>
      window.setTimeout(() => {
        measureAndPosition();
      }, ms)
    );

    const onScrollOrResize = () => measureAndPosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    const observer = new MutationObserver(() => {
      measureAndPosition();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    const targetEl = step.targetSelector
      ? (document.querySelector(step.targetSelector) as HTMLElement | null)
      : null;
    let resizeObs: ResizeObserver | null = null;
    if (targetEl && typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(() => measureAndPosition());
      resizeObs.observe(targetEl);
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
      observer.disconnect();
      resizeObs?.disconnect();
    };
  }, [step, stepIndex, measureAndPosition]);

  // Keyboard shortcuts (Esc to exit, Left/Right when not inside text inputs)
  useEffect(() => {
    if (!tour) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' && stepIndex < tour.steps.length - 1) {
        onStepChange(stepIndex + 1);
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        onStepChange(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tour, stepIndex, onStepChange, onClose]);

  if (!tour || !step) return null;

  const totalActionSteps = tour.steps.filter((s) => !s.isCompletion).length;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === tour.steps.length - 1;

  // Final Achievement Card
  if (step.isCompletion) {
    return (
      <div className="no-print pointer-events-none fixed inset-0 z-[75] flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-label={step.title}
          className="pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border border-[#C9DCEC] bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="flex items-center justify-between border-b border-[#D4E2F0] bg-[#EDF3F9] px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#355A7D]">
              <Award className="h-4 w-4 text-[#527DA3]" />
              <span>¡Guía completada!</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-500 hover:bg-white/70 hover:text-slate-800"
              aria-label="Cerrar logro"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 text-center space-y-4">
            <div className="mx-auto w-32 h-32 overflow-hidden rounded-xl border-2 border-[#C9DCEC] bg-[#EAF1F7] shadow-sm">
              <img
                src={step.memeImage}
                alt={step.memeAlt}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <p className="inline-block rounded-md bg-[#EAF1F7] px-2.5 py-1 text-[11px] font-semibold italic text-[#355A7D]">
                “{step.humorCaption}”
              </p>
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                {step.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                {step.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={onBackToMenu}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Elegir otra guía
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E] shadow-xs"
              >
                <Check className="h-3.5 w-3.5" />
                Finalizar y seguir redactando
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback centered-bottom position if target wasn't found yet
  const resolvedTop = cardPos ? cardPos.top : Math.max(12, window.innerHeight - 280);
  const resolvedLeft = cardPos
    ? cardPos.left
    : Math.max(12, (window.innerWidth - Math.min(350, window.innerWidth - 24)) / 2);

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-[70]">
      {/* Non-blocking Highlight Ring around target element */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[71] rounded-lg border-2 border-[#527DA3] ring-4 ring-[#527DA3]/25 shadow-[0_0_24px_rgba(82,125,163,0.35)] transition-all duration-200"
          style={{
            top: targetRect.top - 4,
            left: targetRect.left - 4,
            width: targetRect.width + 8,
            height: targetRect.height + 8,
          }}
        />
      )}

      {/* Floating Tooltip Cloud */}
      <div
        ref={cardRef}
        role="dialog"
        aria-label={step.title}
        style={{
          top: resolvedTop,
          left: resolvedLeft,
        }}
        className="pointer-events-auto fixed z-[75] w-[calc(100vw-24px)] max-w-[350px] rounded-xl border border-[#C9DCEC] bg-white shadow-2xl transition-all duration-200"
      >
        {/* Dynamic Directional Arrow pointing toward the highlighted element */}
        {cardPos && cardPos.resolvedPlacement === 'bottom' && (
          <div
            aria-hidden="true"
            style={{left: cardPos.arrowOffset - 7}}
            className="absolute -top-[8px] h-3.5 w-3.5 rotate-45 border-l border-t border-[#C9DCEC] bg-[#EDF3F9]"
          />
        )}
        {cardPos && cardPos.resolvedPlacement === 'top' && (
          <div
            aria-hidden="true"
            style={{left: cardPos.arrowOffset - 7}}
            className="absolute -bottom-[8px] h-3.5 w-3.5 rotate-45 border-b border-r border-[#C9DCEC] bg-white"
          />
        )}
        {cardPos && cardPos.resolvedPlacement === 'right' && (
          <div
            aria-hidden="true"
            style={{top: cardPos.arrowOffset - 7}}
            className="absolute -left-[8px] h-3.5 w-3.5 rotate-45 border-b border-l border-[#C9DCEC] bg-white"
          />
        )}
        {cardPos && cardPos.resolvedPlacement === 'left' && (
          <div
            aria-hidden="true"
            style={{top: cardPos.arrowOffset - 7}}
            className="absolute -right-[8px] h-3.5 w-3.5 rotate-45 border-r border-t border-[#C9DCEC] bg-white"
          />
        )}

        {/* Top Bar inside Tooltip */}
        <div className="flex items-center justify-between gap-2 rounded-t-xl border-b border-[#D4E2F0] bg-[#EDF3F9] px-3.5 py-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#527DA3]" />
            <span className="truncate text-[11px] font-bold text-[#355A7D]">
              {tour.title}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num text-[11px] font-bold text-[#355A7D]">
              Paso {Math.min(stepIndex + 1, totalActionSteps)}/{totalActionSteps}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-0.5 text-slate-500 hover:bg-white/80 hover:text-slate-800"
              title="Salir de la guía"
              aria-label="Salir de la guía"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Body with Meme Sticker & Concise Instruction */}
        <div className="p-3.5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="h-18 w-18 shrink-0 overflow-hidden rounded-lg border border-[#D4E2F0] bg-[#EAF1F7]">
              <img
                src={step.memeImage}
                alt={step.memeAlt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <h4 className="font-display text-sm font-bold text-slate-900 leading-snug">
                {step.title}
              </h4>
              <p className="text-xs leading-relaxed text-slate-600">
                {step.description}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-[#E1EBF4] bg-[#F6FAFD] px-2.5 py-1.5 text-[11px] font-medium italic text-[#355A7D]">
            “{step.humorCaption}”
          </div>

          {/* Step Controls */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={onClose}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
            >
              Salir
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowLeft className="h-3 w-3" />
                Atrás
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isLast) onClose();
                  else onStepChange(stepIndex + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#527DA3] px-3 py-1 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                <span>{stepIndex === totalActionSteps - 1 ? 'Completar' : 'Siguiente'}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
