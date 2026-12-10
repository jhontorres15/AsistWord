import React from 'react';
import {CalendarRange, Image as ImageIcon, Plus, RotateCcw, Table2, Trash2, Upload} from 'lucide-react';
import {createDefaultPtapScheduleRows} from '../data/ptapTemplate';
import {PtapProjectData, PtapScheduleRow} from '../types/tap';

export const MONTH_GROUP_LETTERS = [
  ['M', 'A', 'M', 'J', 'J'],
  ['A', 'S', 'O', 'N', 'D'],
  ['M', 'A', 'M', 'J', 'J'],
] as const;

interface PtapScheduleEditorProps {
  cronograma: PtapProjectData['cronograma'];
  onChange: (next: PtapProjectData['cronograma']) => void;
  showToast?: (msg: string) => void;
}

export const PtapScheduleEditor: React.FC<PtapScheduleEditorProps> = ({
  cronograma,
  onChange,
  showToast,
}) => {
  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...cronograma,
          mode: 'image',
          imageDataUrl: reader.result,
        });
        showToast?.('Imagen del diagrama de Gantt cargada.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleImageUpload(file);
          return;
        }
      }
    }
  };

  const toggleCell = (rowId: string, monthIdx: number) => {
    onChange({
      ...cronograma,
      rows: cronograma.rows.map((r) => {
        if (r.id !== rowId) return r;
        const nextMonths = [...r.months];
        nextMonths[monthIdx] = !nextMonths[monthIdx];
        return {...r, months: nextMonths};
      }),
    });
  };

  const updateRowField = (rowId: string, patch: Partial<PtapScheduleRow>) => {
    onChange({
      ...cronograma,
      rows: cronograma.rows.map((r) => (r.id === rowId ? {...r, ...patch} : r)),
    });
  };

  const addRow = (phase: 'ptap' | 'tap') => {
    const samePhase = cronograma.rows.filter((r) => r.phase === phase);
    const nextNum = String(samePhase.length + 1);
    const newRow: PtapScheduleRow = {
      id: `${phase}_custom_${Date.now()}`,
      phase,
      numberLabel: nextNum,
      activity: phase === 'ptap' ? 'Nueva actividad del PTAP' : 'Nueva actividad del TAP',
      startDate: '',
      endDate: '',
      months: Array(15).fill(false),
    };
    if (phase === 'ptap') {
      const lastPtapIdx = cronograma.rows.reduce((acc, r, idx) => (r.phase === 'ptap' ? idx : acc), -1);
      const next = [...cronograma.rows];
      next.splice(lastPtapIdx + 1, 0, newRow);
      onChange({...cronograma, rows: next});
    } else {
      onChange({...cronograma, rows: [...cronograma.rows, newRow]});
    }
  };

  const removeRow = (rowId: string) => {
    onChange({
      ...cronograma,
      rows: cronograma.rows.filter((r) => r.id !== rowId),
    });
  };

  const visibleRows = cronograma.includeTapPhaseInTable
    ? cronograma.rows
    : cronograma.rows.filter((r) => r.phase === 'ptap');

  const ptapRows = visibleRows.filter((r) => r.phase === 'ptap');
  const tapRows = visibleRows.filter((r) => r.phase === 'tap');

  return (
    <div className="space-y-4" onPaste={handlePaste}>
      {/* Mode Switcher */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Modalidad del Cronograma de Actividades
            </h3>
            <p className="text-xs text-slate-600">
              Elige usar la tabla oficial del IESTPFFAA (Guía pág. 15) o pegar una captura de MS Project.
            </p>
          </div>
          <div data-tour="ptap-schedule-mode" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChange({...cronograma, mode: 'table'})}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                cronograma.mode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Tabla Oficial IESTPFFAA
            </button>
            <button
              type="button"
              onClick={() => onChange({...cronograma, mode: 'image'})}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                cronograma.mode === 'image'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Imagen MS Project (Gantt)
            </button>
          </div>
        </div>
      </div>

      {cronograma.mode === 'image' ? (
        <div data-tour="ptap-schedule-content" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-display text-sm font-bold text-slate-900">
                Diagrama de Gantt desde MS Project u otra herramienta
              </h4>
              <p className="text-xs text-slate-600">
                Sube una imagen PNG/JPG o presiona <strong>Ctrl+V</strong> aquí mismo después de tomar captura de tu diagrama de Gantt en MS Project.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]">
                <Upload className="h-3.5 w-3.5" />
                Subir imagen de Gantt
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) handleImageUpload(file);
                  }}
                />
              </label>
              {cronograma.imageDataUrl && (
                <button
                  type="button"
                  onClick={() => onChange({...cronograma, imageDataUrl: undefined})}
                  className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar
                </button>
              )}
            </div>
          </div>

          {cronograma.imageDataUrl ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
              <img
                src={cronograma.imageDataUrl}
                alt="Diagrama de Gantt MS Project"
                className="mx-auto max-h-[420px] w-auto object-contain rounded border border-slate-200 bg-white"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 py-12 text-center px-4">
              <CalendarRange className="h-8 w-8 text-slate-400 mb-2" />
              <p className="text-xs font-semibold text-slate-700">
                Aún no has cargado una imagen de MS Project
              </p>
              <p className="text-[11px] text-slate-500 mt-1 max-w-md">
                Toma una captura de pantalla de tu cronograma en Microsoft Project y pégala directamente con Ctrl+V o súbela con el botón superior.
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Pie o nota debajo de la imagen (opcional)
            </label>
            <input
              type="text"
              value={cronograma.imageCaption || ''}
              onChange={(e) => onChange({...cronograma, imageCaption: e.target.value})}
              placeholder="Ej. Figura 1. Cronograma de actividades elaborado en MS Project."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div data-tour="ptap-schedule-content" className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
          {/* Table Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cronograma.includeTapPhaseInTable}
                  onChange={(e) => onChange({...cronograma, includeTapPhaseInTable: e.target.checked})}
                  className="rounded border-slate-300 text-[#527DA3]"
                />
                Incluir fase TAP (9 actividades siguientes)
              </label>

              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <span>Periodos:</span>
                {cronograma.semesterLabels.map((lbl, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={lbl}
                    onChange={(e) => {
                      const next: [string, string, string] = [...cronograma.semesterLabels] as [
                        string,
                        string,
                        string,
                      ];
                      next[idx] = e.target.value;
                      onChange({...cronograma, semesterLabels: next});
                    }}
                    className="w-20 rounded border border-slate-300 px-2 py-0.5 text-center font-mono text-[11px] font-semibold text-slate-800 focus:border-[#527DA3] focus:outline-none"
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onChange({
                  ...cronograma,
                  rows: createDefaultPtapScheduleRows(),
                });
                showToast?.('Tabla oficial restablecida con fechas modelo 2026–2027.');
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" />
              Restablecer plantilla guía
            </button>
          </div>

          <p className="text-[11px] text-slate-600">
            Haz clic en los cuadros de los meses (M, A, M, J, J / A, S, O, N, D) para sombrear el avance de cada actividad igual que en la Guía Oficial (págs. 15–16).
          </p>

          {/* Interactive Schedule Matrix */}
          <div className="overflow-x-auto rounded-md border border-slate-300">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-200/80 text-slate-900">
                  <th rowSpan={2} className="border border-slate-300 px-1.5 py-1.5 w-8 text-center font-bold">
                    N°
                  </th>
                  <th rowSpan={2} className="border border-slate-300 px-2 py-1.5 min-w-[220px] text-left font-bold">
                    ACTIVIDADES
                  </th>
                  <th rowSpan={2} className="border border-slate-300 px-1.5 py-1.5 w-24 text-center font-bold">
                    Fecha inicio
                  </th>
                  <th rowSpan={2} className="border border-slate-300 px-1.5 py-1.5 w-24 text-center font-bold">
                    Fecha término
                  </th>
                  {cronograma.semesterLabels.map((sem, idx) => (
                    <th
                      key={idx}
                      colSpan={5}
                      className="border border-slate-300 px-1 py-1 text-center font-bold whitespace-nowrap"
                    >
                      {sem}
                    </th>
                  ))}
                  <th rowSpan={2} className="border border-slate-300 px-1 py-1.5 w-8"></th>
                </tr>
                <tr className="bg-slate-100 text-slate-700">
                  {MONTH_GROUP_LETTERS.flatMap((grp, gIdx) =>
                    grp.map((letter, mIdx) => (
                      <th
                        key={`${gIdx}-${mIdx}`}
                        className="border border-slate-300 w-6 py-1 text-center font-semibold"
                      >
                        {letter}
                      </th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody>
                <tr className="bg-slate-100 font-bold text-slate-800">
                  <td colSpan={20} className="border border-slate-300 px-2 py-1 text-center">
                    PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL - PTAP
                  </td>
                </tr>
                {ptapRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="border border-slate-300 p-1 text-center align-top">
                      <input
                        type="text"
                        value={row.numberLabel}
                        onChange={(e) => updateRowField(row.id, {numberLabel: e.target.value})}
                        className="w-7 text-center font-mono text-[11px] bg-transparent focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-300 p-1 align-top">
                      <textarea
                        rows={Math.max(1, row.activity.split('\n').length)}
                        value={row.activity}
                        onChange={(e) => updateRowField(row.id, {activity: e.target.value})}
                        className="w-full resize-none bg-transparent text-[11px] leading-snug focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-300 p-1 align-top">
                      <input
                        type="text"
                        value={row.startDate}
                        placeholder="dd/mm/aaaa"
                        onChange={(e) => updateRowField(row.id, {startDate: e.target.value})}
                        className="w-full text-center font-mono text-[10px] bg-transparent focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="border border-slate-300 p-1 align-top">
                      <input
                        type="text"
                        value={row.endDate}
                        placeholder="dd/mm/aaaa"
                        onChange={(e) => updateRowField(row.id, {endDate: e.target.value})}
                        className="w-full text-center font-mono text-[10px] bg-transparent focus:bg-white focus:outline-none"
                      />
                    </td>
                    {row.months.map((active, mIdx) => (
                      <td
                        key={mIdx}
                        onClick={() => toggleCell(row.id, mIdx)}
                        title="Clic para marcar / desmarcar mes"
                        className={`border border-slate-300 cursor-pointer select-none transition-colors ${
                          active ? 'bg-[#527DA3] hover:bg-[#446B8E]' : 'bg-white hover:bg-slate-100'
                        }`}
                      />
                    ))}
                    <td className="border border-slate-300 p-1 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="text-slate-400 hover:text-red-600"
                        title="Eliminar fila"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}

                {cronograma.includeTapPhaseInTable && (
                  <>
                    <tr className="bg-slate-100 font-bold text-slate-800">
                      <td colSpan={20} className="border border-slate-300 px-2 py-1 text-center">
                        TRABAJO DE APLICACIÓN PROFESIONAL - TAP
                      </td>
                    </tr>
                    {tapRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="border border-slate-300 p-1 text-center align-top">
                          <input
                            type="text"
                            value={row.numberLabel}
                            onChange={(e) => updateRowField(row.id, {numberLabel: e.target.value})}
                            className="w-7 text-center font-mono text-[11px] bg-transparent focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-300 p-1 align-top">
                          <textarea
                            rows={Math.max(1, row.activity.split('\n').length)}
                            value={row.activity}
                            onChange={(e) => updateRowField(row.id, {activity: e.target.value})}
                            className="w-full resize-none bg-transparent text-[11px] leading-snug focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-300 p-1 align-top">
                          <input
                            type="text"
                            value={row.startDate}
                            placeholder="dd/mm/aaaa"
                            onChange={(e) => updateRowField(row.id, {startDate: e.target.value})}
                            className="w-full text-center font-mono text-[10px] bg-transparent focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="border border-slate-300 p-1 align-top">
                          <input
                            type="text"
                            value={row.endDate}
                            placeholder="dd/mm/aaaa"
                            onChange={(e) => updateRowField(row.id, {endDate: e.target.value})}
                            className="w-full text-center font-mono text-[10px] bg-transparent focus:bg-white focus:outline-none"
                          />
                        </td>
                        {row.months.map((active, mIdx) => (
                          <td
                            key={mIdx}
                            onClick={() => toggleCell(row.id, mIdx)}
                            title="Clic para marcar / desmarcar mes"
                            className={`border border-slate-300 cursor-pointer select-none transition-colors ${
                              active ? 'bg-[#527DA3] hover:bg-[#446B8E]' : 'bg-white hover:bg-slate-100'
                            }`}
                          />
                        ))}
                        <td className="border border-slate-300 p-1 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            className="text-slate-400 hover:text-red-600"
                            title="Eliminar fila"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addRow('ptap')}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar actividad PTAP
            </button>
            {cronograma.includeTapPhaseInTable && (
              <button
                type="button"
                onClick={() => addRow('tap')}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar actividad TAP
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
