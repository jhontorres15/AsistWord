import React, {useState} from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarRange,
  Compass,
  DollarSign,
  Edit3,
  FileCheck2,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  Lightbulb,
  MessageSquareQuote,
  Paperclip,
  Quote,
  ShieldCheck,
  Sparkles,
  Table as TableIcon,
  Users,
  X,
} from 'lucide-react';
import {
  INTERACTIVE_TOURS,
  TourDefinition,
  TourId,
  TourScope,
} from '../data/interactiveTours';

interface InteractiveGuideMenuProps {
  isOpen: boolean;
  defaultScope: TourScope;
  showScopeTabs?: boolean;
  onClose: () => void;
  onSelectTour: (tourId: TourId) => void;
  onOpenWrittenManual: () => void;
}

const getTourIcon = (id: TourId) => {
  switch (id) {
    case 'tap-overview-tour':
    case 'ptap-overview-tour':
      return Sparkles;
    case 'tap-edit-cover':
      return FileText;
    case 'tap-edit-section':
    case 'ptap-edit-section':
      return Edit3;
    case 'tap-insert-citation':
    case 'ptap-insert-citation':
      return MessageSquareQuote;
    case 'tap-add-apa-ref':
    case 'ptap-add-apa-ref':
      return Quote;
    case 'tap-create-table':
      return TableIcon;
    case 'tap-add-image':
      return ImageIcon;
    case 'tap-create-chart':
      return BarChart3;
    case 'tap-add-section':
      return FolderPlus;
    case 'tap-add-appendix':
      return Paperclip;
    case 'tap-audit-export':
      return ShieldCheck;
    case 'ptap-datos-integrantes':
      return Users;
    case 'ptap-objetivos-justificacion':
      return Lightbulb;
    case 'ptap-schedule':
      return CalendarRange;
    case 'ptap-budget':
      return DollarSign;
    case 'ptap-anexos-export':
      return FileCheck2;
    default:
      return Compass;
  }
};

export const InteractiveGuideMenu: React.FC<InteractiveGuideMenuProps> = ({
  isOpen,
  defaultScope,
  showScopeTabs = true,
  onClose,
  onSelectTour,
  onOpenWrittenManual,
}) => {
  const [selectedScope, setSelectedScope] = useState<TourScope>(defaultScope);

  if (!isOpen) return null;

  const tapCount = INTERACTIVE_TOURS.filter((t) => t.scope === 'tap').length;
  const ptapCount = INTERACTIVE_TOURS.filter((t) => t.scope === 'ptap').length;
  const visibleTours: TourDefinition[] = INTERACTIVE_TOURS.filter(
    (t) => t.scope === selectedScope
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#D4E2F0] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4E2F0] bg-[#EDF3F9] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#527DA3] text-white shadow-xs">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Guía interactiva paso a paso ({visibleTours.length} tutoriales{' '}
                {selectedScope === 'tap' ? 'TAP' : 'PTAP'})
              </h2>
              <p className="text-xs text-slate-600">
                Aprende todas las herramientas del sistema con recorridos guiados sobre la interfaz real.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 transition hover:bg-white/80 hover:text-slate-800"
            aria-label="Cerrar menú de guías"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scope Selector Tabs */}
        {showScopeTabs && (
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
            <span className="text-xs font-medium text-slate-600">Modalidad del recorrido:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setSelectedScope('tap')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  selectedScope === 'tap'
                    ? 'bg-[#527DA3] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Guías TAP ({tapCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedScope('ptap')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  selectedScope === 'ptap'
                    ? 'bg-[#527DA3] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Guías PTAP ({ptapCount})
              </button>
            </div>
          </div>
        )}

        {/* Tours Grid */}
        <div className="overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleTours.map((tour) => {
              const Icon = getTourIcon(tour.id);
              return (
                <button
                  key={tour.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTour(tour.id);
                  }}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-[#527DA3] hover:bg-[#EDF3F9]/45 hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4E2F0] bg-[#EAF1F7] text-[#355A7D] transition group-hover:bg-[#527DA3] group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono-num text-[11px] font-semibold text-slate-500">
                        {tour.estimatedTime}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#355A7D]">
                      {tour.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">{tour.shortDesc}</p>
                  </div>
                  <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#527DA3] group-hover:text-[#355A7D]">
                    <span>Iniciar recorrido</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer with optional written manual */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWrittenManual();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#527DA3] hover:text-[#355A7D] hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Ver manual normativo escrito (IESTPFFAA 2026)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
