import React from 'react';
import {AlertCircle, CheckCircle2, Plus, RotateCcw, Trash2, Upload} from 'lucide-react';
import {IESTPFFAA_PROGRAMS} from '../data/tapTemplate';
import {TapCover} from '../types/tap';
import {IestpffaaEmblem} from './IestpffaaEmblem';

interface CoverEditorProps {
  cover: TapCover;
  onChange: (next: TapCover) => void;
}

export const CoverEditor: React.FC<CoverEditorProps> = ({cover, onChange}) => {
  const words = cover.title.trim() ? cover.title.trim().split(/\s+/).length : 0;
  const hasTrailingDot = cover.title.trim().endsWith('.');
  const hasQuotes = /["“”«»']/.test(cover.title);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({...cover, customLogoDataUrl: reader.result});
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div data-tour="cover-logo-box" className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="font-display text-sm font-bold text-slate-900">1. Encabezado e Insignia Institucional</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col items-center justify-center rounded-md border border-slate-200 bg-slate-50 p-4">
            <IestpffaaEmblem customDataUrl={cover.customLogoDataUrl} sizePx={116} />
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3 w-3" />
                Subir insignia
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {cover.customLogoDataUrl && (
                <button
                  type="button"
                  onClick={() => onChange({...cover, customLogoDataUrl: undefined})}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Predeterminada
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Línea 1 del Instituto (Arial 14, negrita, mayúsculas y minúsculas)
              </label>
              <input
                type="text"
                value={cover.institutionLine1}
                onChange={(e) => onChange({...cover, institutionLine1: e.target.value})}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Línea 2 del Instituto (Arial 14, negrita)
              </label>
              <input
                type="text"
                value={cover.institutionLine2}
                onChange={(e) => onChange({...cover, institutionLine2: e.target.value})}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div data-tour="cover-title-box" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-slate-900">
            2. Título del Trabajo y Programa de Estudios
          </h3>
          <span
            className={`font-mono-num text-xs font-medium ${
              words >= 15 && words <= 20 && !hasTrailingDot && !hasQuotes ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {words} palabras (guía: 15–20)
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Título del TAP (se mostrará en MAYÚSCULAS, negrita, Arial 14, sin comillas ni punto final)
          </label>
          <textarea
            rows={3}
            value={cover.title}
            onChange={(e) => onChange({...cover, title: e.target.value.toUpperCase()})}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-[#527DA3] focus:outline-none"
          />
          <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
            {hasTrailingDot ? (
              <span className="inline-flex items-center gap-1 text-red-700">
                <AlertCircle className="h-3.5 w-3.5" /> Retira el punto final del título.
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Sin punto final.
              </span>
            )}
            {hasQuotes ? (
              <span className="inline-flex items-center gap-1 text-red-700">
                <AlertCircle className="h-3.5 w-3.5" /> No uses comillas en el título.
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Sin comillas.
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Programa de estudios</label>
            <select
              value={IESTPFFAA_PROGRAMS.includes(cover.program) ? cover.program : '__CUSTOM__'}
              onChange={(e) => {
                if (e.target.value !== '__CUSTOM__') {
                  onChange({...cover, program: e.target.value});
                }
              }}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            >
              {IESTPFFAA_PROGRAMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              {!IESTPFFAA_PROGRAMS.includes(cover.program) && <option value="__CUSTOM__">Personalizado</option>}
            </select>
            <input
              type="text"
              value={cover.program}
              onChange={(e) => onChange({...cover, program: e.target.value.toUpperCase()})}
              placeholder="Escribe o ajusta el programa en mayúsculas"
              className="mt-2 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs uppercase focus:border-[#527DA3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Línea de investigación (requerida al inicio de la Introducción)
            </label>
            <input
              type="text"
              value={cover.lineaInvestigacion}
              onChange={(e) => onChange({...cover, lineaInvestigacion: e.target.value})}
              placeholder="Ej. Innovación Tecnológica y Mantenimiento"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-slate-900">
            3. Presentado por (Autores), Asesor y Año
          </h3>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...cover,
                authors: [
                  ...cover.authors,
                  {id: `auth_${Date.now()}`, apellidos: 'APELLIDO PATERNO MATERNO', nombres: 'Nombres'},
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar autor
          </button>
        </div>

        <div className="space-y-2.5">
          {cover.authors.map((auth, idx) => (
            <div key={auth.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-medium text-slate-500">
                  Autor {idx + 1} — Apellidos (MAYÚSCULAS y negrita)
                </label>
                <input
                  type="text"
                  value={auth.apellidos}
                  onChange={(e) =>
                    onChange({
                      ...cover,
                      authors: cover.authors.map((a) =>
                        a.id === auth.id ? {...a, apellidos: e.target.value.toUpperCase()} : a
                      ),
                    })
                  }
                  className="mt-0.5 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold uppercase focus:border-[#527DA3] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-medium text-slate-500">Nombres (Mayúscula/minúscula)</label>
                <input
                  type="text"
                  value={auth.nombres}
                  onChange={(e) =>
                    onChange({
                      ...cover,
                      authors: cover.authors.map((a) => (a.id === auth.id ? {...a, nombres: e.target.value} : a)),
                    })
                  }
                  className="mt-0.5 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                />
              </div>
              <div className="flex items-end sm:col-span-1">
                {cover.authors.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({...cover, authors: cover.authors.filter((a) => a.id !== auth.id)})
                    }
                    className="rounded p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Eliminar autor"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Grado</label>
            <input
              type="text"
              value={cover.advisor.grado}
              onChange={(e) => onChange({...cover, advisor: {...cover.advisor, grado: e.target.value}})}
              placeholder="Ing. / Mg."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-700">Asesor — Apellidos (MAYÚSCULAS)</label>
            <input
              type="text"
              value={cover.advisor.apellidos}
              onChange={(e) =>
                onChange({...cover, advisor: {...cover.advisor, apellidos: e.target.value.toUpperCase()}})
              }
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold uppercase focus:border-[#527DA3] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700">Asesor — Nombres</label>
            <input
              type="text"
              value={cover.advisor.nombres}
              onChange={(e) => onChange({...cover, advisor: {...cover.advisor, nombres: e.target.value}})}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Año (Arial 14)</label>
            <input
              type="text"
              value={cover.year}
              onChange={(e) => onChange({...cover, year: e.target.value})}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm font-bold focus:border-[#527DA3] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
