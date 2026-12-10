import React, {useEffect} from 'react';
import {AlertCircle, CheckCircle2, ExternalLink, FileDown, Loader2, Printer, Star, X} from 'lucide-react';
import capibaraEscribiendo from '../assets/images/capibara_escribiendo_rapido_1796890369976.jpg';
import capibaraUffLogre from '../assets/images/capibara_uff_logre_1796890369841.jpg';
import capibaraEstrellaGithub from '../assets/images/capibara_estrella_github_1796931956684.jpg';

export type ExportModalStatus = 'loading' | 'success' | 'error';
export type ExportModalFileType = 'docx' | 'pdf';

interface ExportProgressModalProps {
  isOpen: boolean;
  status: ExportModalStatus;
  fileType: ExportModalFileType;
  scopeLabel: 'TAP' | 'PTAP';
  errorMessage?: string;
  onClose: () => void;
}

export const ExportProgressModal: React.FC<ExportProgressModalProps> = ({
  isOpen,
  status,
  fileType,
  scopeLabel,
  errorMessage,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen || status === 'loading') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, status, onClose]);

  if (!isOpen) return null;

  const docLabel = fileType === 'docx' ? 'Word (.docx)' : 'PDF (.pdf)';

  return (
    <div
      className="no-print fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Exportando ${scopeLabel} en ${docLabel}`}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D4E2F0] bg-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#D4E2F0] bg-[#EDF3F9] px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#355A7D]">
            {status === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#527DA3]" />
            ) : status === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-600" />
            )}
            <span>
              {status === 'loading'
                ? `Preparando ${docLabel} · ${scopeLabel}`
                : status === 'success'
                ? `Descarga completada · ${scopeLabel}`
                : `Error al exportar · ${scopeLabel}`}
            </span>
          </div>

          {status !== 'loading' && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-slate-500 transition hover:bg-white/80 hover:text-slate-800"
              aria-label="Cerrar ventana de descarga"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-col items-center px-6 py-6 text-center">
          {status === 'loading' && (
            <>
              <div className="relative mb-4 flex items-center justify-center">
                <div className="h-44 w-44 overflow-hidden rounded-2xl border border-[#D4E2F0] bg-white p-1.5 shadow-sm">
                  <img
                    src={capibaraEscribiendo}
                    alt="Capibara escribiendo apresurado el documento"
                    className="h-full w-full rounded-xl object-contain animate-[bounce_0.9s_ease-in-out_infinite]"
                  />
                </div>
                <span className="absolute -bottom-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#C9DCEC] bg-[#527DA3] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Escribiendo a toda velocidad...
                </span>
              </div>

              <h3 className="mt-2 font-display text-lg font-extrabold text-slate-900">
                Armando tu {docLabel}...
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Aplicando márgenes oficiales IESTPFFAA (2,54 cm), Arial 12 pt, interlineado 1,5 y formato APA 7.
              </p>

              {/* Progress bar */}
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-2/3 animate-[pulse_0.9s_ease-in-out_infinite] rounded-full bg-[#527DA3]" />
              </div>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="relative mb-4 flex items-center justify-center">
                <div className="h-44 w-44 overflow-hidden rounded-2xl border border-emerald-200 bg-white p-1.5 shadow-sm">
                  <img
                    src={capibaraUffLogre}
                    alt="Capibara aliviado celebrando la descarga"
                    className="h-full w-full rounded-xl object-contain"
                  />
                </div>
                <span className="absolute -bottom-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  ¡Listo!
                </span>
              </div>

              <h3 className="mt-2 font-display text-xl font-extrabold text-slate-900">
                ¡Uff, lo logré!
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Tu archivo <strong>{docLabel}</strong> del {scopeLabel} ya se descargó correctamente en tu equipo con todo el formato oficial.
              </p>

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
                {fileType === 'docx' ? (
                  <FileDown className="h-3.5 w-3.5" />
                ) : (
                  <Printer className="h-3.5 w-3.5" />
                )}
                Descarga completada ({docLabel})
              </div>

              <div className="mt-4 flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-left">
                <img
                  src={capibaraEstrellaGithub}
                  alt="Capibara sosteniendo una estrella de GitHub"
                  className="h-12 w-12 shrink-0 rounded-lg border border-amber-300 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] font-semibold leading-snug text-slate-800">
                    Si te gusta el proyecto, ¡no te olvides de darle una estrella a mi repositorio!
                  </p>
                  <a
                    href="https://github.com/jhontorres15?tab=repositories"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-2xs transition hover:bg-amber-100"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    <span>Ir al repo de jhontorres15</span>
                    <ExternalLink className="h-3 w-3 text-slate-500" />
                  </a>
                </div>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-200">
                <AlertCircle className="h-7 w-7" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">
                No se pudo completar la descarga
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {errorMessage || `Ocurrió un inconveniente al generar el ${docLabel}. Intenta nuevamente.`}
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          {status === 'loading' ? (
            <span className="text-[11px] font-medium text-slate-500">
              Un segundo, el capibara está terminando de maquetar...
            </span>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#446B8E]"
            >
              Cerrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
