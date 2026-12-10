import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {Download, ExternalLink, Laptop, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'landing';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({variant = 'header'}) => {
  const {isInstallable, isInstalled, isIOS, isInIframe, install} = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  useEffect(() => {
    if (!showInstallGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowInstallGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showInstallGuide]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowInstallGuide(true);
      }
      return;
    }
    setShowInstallGuide(true);
  };

  const buttonClass =
    variant === 'landing'
      ? 'inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#355A7D] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#294865] transition-colors'
      : 'inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#527DA3] bg-white px-3 py-1.5 text-xs font-semibold text-[#355A7D] transition hover:bg-[#EAF1F7]';

  const label = isInstallable
    ? variant === 'landing'
      ? 'Instalar App en Laptop'
      : 'Instalar App'
    : isIOS
      ? 'Instalar en iPhone/iPad'
      : variant === 'landing'
        ? 'Instalar App en Laptop'
        : 'Instalar App';

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClass}>
        {isIOS ? <Smartphone className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
        {label}
      </button>

      {showInstallGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Instalar AsistWord en tu equipo"
            onClick={() => setShowInstallGuide(false)}
          >
            <div
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF1F7] text-[#355A7D]">
                    {isIOS ? <Smartphone className="h-5 w-5" /> : <Laptop className="h-5 w-5" />}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Instalar AsistWord en tu equipo
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Úsalo como programa de escritorio y sin internet
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Cerrar ventana"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-2 text-xs text-slate-700 leading-relaxed">
                  <li>
                    1. Pulsa el botón <strong>Compartir</strong> en la barra inferior de Safari.
                  </li>
                  <li>
                    2. Desplázate y elige <strong>Agregar a inicio</strong> para abrir AsistWord como app sin conexión.
                  </li>
                </ol>
              ) : (
                <div className="mt-4 space-y-3 text-xs text-slate-700 leading-relaxed">
                  {isInIframe && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900 space-y-2">
                      <p className="font-semibold">
                        Estás viendo la app dentro de una vista previa integrada.
                      </p>
                      <p>
                        Los navegadores bloquean el instalador automático dentro de ventanas incrustadas. Ábrela en una pestaña directa para instalarla en 1 clic en tu laptop:
                      </p>
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir en pestaña directa para instalar
                      </a>
                    </div>
                  )}

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <p className="font-semibold text-slate-900">En Laptop / PC (Chrome o Edge):</p>
                    <ol className="space-y-1.5 list-decimal pl-4">
                      <li>
                        Haz clic en el ícono de instalar (<strong>monitor con flecha</strong>) al extremo derecho de la barra de direcciones, o abre el menú del navegador (<strong>⋮</strong> o <strong>⋯</strong>).
                      </li>
                      <li>
                        Elige <strong>Instalar AsistWord</strong> (en Edge: <em>Aplicaciones → Instalar este sitio como aplicación</em>).
                      </li>
                      <li>
                        Se creará un acceso directo en tu Escritorio / Menú Inicio y funcionará offline.
                      </li>
                    </ol>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Por seguridad del navegador, ninguna web puede instalarse sola sin confirmar el diálogo una vez. En Safari (Mac), usa <strong>Archivo → Agregar al Dock</strong>.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="mt-4 w-full rounded-lg bg-[#527DA3] py-2 text-xs font-semibold text-white hover:bg-[#446B8E] transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
