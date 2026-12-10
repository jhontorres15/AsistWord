import React, {useState} from 'react';
import {Bold, ClipboardPaste, Plus, Table as TableIcon, Trash2, X} from 'lucide-react';
import {TapTable} from '../types/tap';

interface TableModalProps {
  isOpen: boolean;
  sectionId: string;
  editingTable?: TapTable | null;
  nextTableNumber?: number;
  onClose: () => void;
  onSave: (tab: TapTable) => void;
}

export const TableModal: React.FC<TableModalProps> = ({
  isOpen,
  sectionId,
  editingTable = null,
  nextTableNumber = 1,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(editingTable?.title || '');
  const [headers, setHeaders] = useState<string[]>(
    editingTable?.headers?.length ? editingTable.headers : ['Parámetro', 'Antes', 'Después']
  );
  const [rows, setRows] = useState<string[][]>(
    editingTable?.rows?.length
      ? editingTable.rows
      : [
          ['Disponibilidad (%)', '78 %', '94 %'],
          ['Tiempo de ciclo (min)', '42 min', '28 min'],
        ]
  );
  const [boldRows, setBoldRows] = useState<number[]>(editingTable?.boldRows || []);
  const [note, setNote] = useState(editingTable?.note || 'Elaboración propia.');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteRaw, setPasteRaw] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const boldRowsSet = new Set(boldRows);

  const applyPastedTabularData = (rawInput: string) => {
    const lines = rawInput
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      setError('Pega al menos una fila de encabezados y una fila de datos separadas por tabulaciones o punto y coma.');
      return;
    }
    const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',';
    const parsed = lines.map((line) => line.split(sep).map((cell) => cell.trim()));
    const colCount = Math.max(2, ...parsed.map((r) => r.length));
    const normHeaders = Array.from({length: colCount}, (_, idx) => parsed[0][idx] || `Columna ${idx + 1}`);
    const normRows = parsed.slice(1).map((r) => Array.from({length: colCount}, (_, idx) => r[idx] ?? ''));
    setHeaders(normHeaders);
    setRows(normRows);
    setBoldRows([]);
    setPasteRaw('');
    setShowPasteBox(false);
    setError('');
  };

  const addColumn = () => {
    setHeaders((prev) => [...prev, `Columna ${prev.length + 1}`]);
    setRows((prev) => prev.map((r) => [...r, '']));
  };

  const removeColumn = (colIdx: number) => {
    if (headers.length <= 2) return;
    setHeaders((prev) => prev.filter((_, i) => i !== colIdx));
    setRows((prev) => prev.map((r) => r.filter((_, i) => i !== colIdx)));
  };

  const addRow = () => {
    setRows((prev) => [...prev, headers.map(() => '')]);
  };

  const removeRow = (rowIdx: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== rowIdx));
    setBoldRows((prev) => prev.filter((i) => i !== rowIdx).map((i) => (i > rowIdx ? i - 1 : i)));
  };

  const toggleRowBold = (rowIdx: number) => {
    setBoldRows((prev) =>
      prev.includes(rowIdx) ? prev.filter((i) => i !== rowIdx) : [...prev, rowIdx].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Ingresa el título de la tabla.');
      return;
    }
    if (!note.trim()) {
      setError('Ingresa la Nota de la tabla (Arial 10).');
      return;
    }
    const cleanBoldRows = Array.from(new Set(boldRows))
      .filter((idx) => idx >= 0 && idx < rows.length)
      .sort((a, b) => a - b);
    onSave({
      id: editingTable?.id || `tab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sectionId,
      title: title.trim(),
      headers: headers.map((h) => h.trim() || 'Columna'),
      rows,
      boldRows: cleanBoldRows.length > 0 ? cleanBoldRows : undefined,
      note: note.trim(),
      createdAt: editingTable?.createdAt || Date.now(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <TableIcon className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {editingTable ? 'Editar Tabla APA (sin bordes verticales)' : `Insertar Tabla ${nextTableNumber} (APA 7)`}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}

          <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
            <div className="font-bold text-slate-900">
              {editingTable ? 'Encabezado superior APA 7:' : `Tabla ${nextTableNumber}`}
            </div>
            <div className="italic text-slate-700">
              {title.trim() || 'Título descriptivo de la tabla (aparece arriba en Arial 11 cursiva)'}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Título de la tabla (Arial 11 cursiva)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Comparación de indicadores de rendimiento operativo"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Datos de la tabla (formato APA sin líneas verticales)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox((v) => !v)}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-medium text-[#527DA3] hover:bg-slate-100"
                >
                  <ClipboardPaste className="h-3 w-3" /> Pegar desde Excel
                </button>
                <button
                  type="button"
                  onClick={addColumn}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3 w-3" /> Columna
                </button>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3 w-3" /> Fila
                </button>
              </div>
            </div>

            {showPasteBox && (
              <div className="rounded-md border border-slate-300 bg-slate-50 p-3 space-y-2">
                <p className="text-[11px] text-slate-600">
                  Copia celdas directamente desde Excel o Google Sheets y pégalas aquí (la primera fila será el
                  encabezado):
                </p>
                <textarea
                  rows={4}
                  value={pasteRaw}
                  onChange={(e) => setPasteRaw(e.target.value)}
                  placeholder={'Indicador\tAntes\tDespués\nDisponibilidad\t78%\t93%'}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono-num text-xs focus:border-[#527DA3] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasteBox(false)}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600"
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPastedTabularData(pasteRaw)}
                    className="rounded bg-[#527DA3] px-3 py-1 text-xs font-semibold text-white hover:bg-[#446B8E]"
                  >
                    Cargar celdas en tabla APA
                  </button>
                </div>
              </div>
            )}

            <div data-tour="table-modal-grid" className="overflow-x-auto rounded-md border border-slate-200 p-3">
              <table className="tap-apa-table">
                <thead>
                  <tr>
                    {headers.map((h, ci) => (
                      <th key={ci}>
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={h}
                            onChange={(e) =>
                              setHeaders((prev) => prev.map((v, i) => (i === ci ? e.target.value : v)))
                            }
                            className="w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-bold focus:border-[#527DA3] focus:outline-none"
                          />
                          {headers.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeColumn(ci)}
                              className="text-slate-400 hover:text-red-600"
                              title="Eliminar columna"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="w-14 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Fila
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, ri) => {
                    const isBoldRow = boldRowsSet.has(ri);
                    return (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci}>
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((r, rIndex) =>
                                    rIndex === ri ? r.map((c, cIndex) => (cIndex === ci ? e.target.value : c)) : r
                                  )
                                )
                              }
                              className={`w-full rounded border border-slate-200 px-1.5 py-1 text-xs focus:border-[#527DA3] focus:outline-none ${
                                isBoldRow ? 'bg-slate-50 font-bold text-slate-900' : ''
                              }`}
                            />
                          </td>
                        ))}
                        <td>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => toggleRowBold(ri)}
                              aria-pressed={isBoldRow}
                              className={`rounded p-1 transition-colors ${
                                isBoldRow
                                  ? 'bg-[#527DA3] text-white'
                                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                              }`}
                              title={isBoldRow ? 'Quitar negrita de esta fila' : 'Poner fila en negrita'}
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            {rows.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeRow(ri)}
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Eliminar fila"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nota de la tabla (Arial 10 debajo del borde inferior)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Elaboración propia a partir de las mediciones realizadas en taller."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              data-tour="table-modal-submit"
              className="rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E]"
            >
              {editingTable ? 'Guardar tabla' : `Insertar Tabla ${nextTableNumber}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
