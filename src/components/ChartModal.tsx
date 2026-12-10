import React, {useEffect, useRef, useState} from 'react';
import {BarChart3, Plus, Trash2, X} from 'lucide-react';
import {TapFigure} from '../types/tap';

type ChartKind = 'bar' | 'horizontal_bar' | 'line' | 'pie';

interface ChartModalProps {
  isOpen: boolean;
  sectionId: string;
  onClose: () => void;
  onSave: (fig: TapFigure) => void;
}

const SERIES_COLORS = ['#527DA3', '#B45309', '#0F766E', '#475569'];

export const ChartModal: React.FC<ChartModalProps> = ({isOpen, sectionId, onClose, onSave}) => {
  const [chartType, setChartType] = useState<ChartKind>('bar');
  const [title, setTitle] = useState('Comparación de indicadores operativos antes y después de la intervención');
  const [yAxisLabel, setYAxisLabel] = useState('Valor (%)');
  const [seriesNames, setSeriesNames] = useState<string[]>(['Antes', 'Después']);
  const [categories, setCategories] = useState<string[]>(['Disponibilidad', 'Cumplimiento', 'Eficiencia']);
  const [values, setValues] = useState<number[][]>([
    [76, 93],
    [68, 91],
    [72, 89],
  ]);
  const [showValues, setShowValues] = useState(true);
  const [sourceUrl, setSourceUrl] = useState('Elaboración propia');
  const [note, setNote] = useState('Resultados comparativos registrados mediante ficha técnica en taller.');
  const [error, setError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 500;
    canvas.width = W;
    canvas.height = H;

    // Clean white APA background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    const seriesCount = chartType === 'pie' ? 1 : seriesNames.length;
    const catCount = categories.length;
    const padLeft = chartType === 'horizontal_bar' ? 175 : 85;
    const padRight = 35;
    const padTop = 54;
    const padBottom = 72;
    const plotW = W - padLeft - padRight;
    const plotH = H - padTop - padBottom;

    // Legend at top (Arial 13px)
    if (chartType !== 'pie') {
      ctx.font = '600 14px Arial, Helvetica, sans-serif';
      let legendX = padLeft;
      for (let s = 0; s < seriesCount; s++) {
        ctx.fillStyle = SERIES_COLORS[s % SERIES_COLORS.length];
        ctx.fillRect(legendX, 18, 16, 12);
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(seriesNames[s] || `Serie ${s + 1}`, legendX + 22, 24);
        legendX += ctx.measureText(seriesNames[s] || `Serie ${s + 1}`).width + 48;
      }
    }

    const flatVals = values.flatMap((row) => row.slice(0, seriesCount));
    const rawMax = Math.max(10, ...flatVals.map((v) => (Number.isFinite(v) ? v : 0)));
    const niceMax = Math.ceil((rawMax * 1.15) / 10) * 10;

    if (chartType === 'bar' || chartType === 'line') {
      // Grid lines & Y ticks
      const steps = 5;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.font = '13px Arial, Helvetica, sans-serif';
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      for (let i = 0; i <= steps; i++) {
        const val = Math.round((niceMax / steps) * i);
        const y = padTop + plotH - (plotH * i) / steps;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
        ctx.fillText(String(val), padLeft - 10, y);
      }

      // Y axis label
      if (yAxisLabel.trim()) {
        ctx.save();
        ctx.translate(22, padTop + plotH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.font = '600 13px Arial, Helvetica, sans-serif';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(yAxisLabel.trim(), 0, 0);
        ctx.restore();
      }

      // Axes lines
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop);
      ctx.lineTo(padLeft, padTop + plotH);
      ctx.lineTo(padLeft + plotW, padTop + plotH);
      ctx.stroke();

      const groupW = plotW / Math.max(1, catCount);

      if (chartType === 'bar') {
        const barW = Math.min(44, (groupW * 0.68) / Math.max(1, seriesCount));
        const totalBarsW = barW * seriesCount + (seriesCount - 1) * 6;
        for (let c = 0; c < catCount; c++) {
          const groupStart = padLeft + c * groupW + (groupW - totalBarsW) / 2;
          for (let s = 0; s < seriesCount; s++) {
            const val = values[c]?.[s] ?? 0;
            const barH = (Math.max(0, val) / niceMax) * plotH;
            const x = groupStart + s * (barW + 6);
            const y = padTop + plotH - barH;
            ctx.fillStyle = SERIES_COLORS[s % SERIES_COLORS.length];
            ctx.fillRect(x, y, barW, barH);
            if (showValues) {
              ctx.fillStyle = '#0F172A';
              ctx.font = '600 12px Arial, Helvetica, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'bottom';
              ctx.fillText(String(val), x + barW / 2, y - 4);
            }
          }
          ctx.fillStyle = '#0F172A';
          ctx.font = '13px Arial, Helvetica, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText((categories[c] || '').slice(0, 18), padLeft + c * groupW + groupW / 2, padTop + plotH + 12);
        }
      } else {
        // Line chart
        for (let s = 0; s < seriesCount; s++) {
          ctx.strokeStyle = SERIES_COLORS[s % SERIES_COLORS.length];
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let c = 0; c < catCount; c++) {
            const val = values[c]?.[s] ?? 0;
            const x = padLeft + c * groupW + groupW / 2;
            const y = padTop + plotH - (Math.max(0, val) / niceMax) * plotH;
            if (c === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          for (let c = 0; c < catCount; c++) {
            const val = values[c]?.[s] ?? 0;
            const x = padLeft + c * groupW + groupW / 2;
            const y = padTop + plotH - (Math.max(0, val) / niceMax) * plotH;
            ctx.fillStyle = SERIES_COLORS[s % SERIES_COLORS.length];
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
            if (showValues) {
              ctx.fillStyle = '#0F172A';
              ctx.font = '600 12px Arial, Helvetica, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'bottom';
              ctx.fillText(String(val), x, y - 8);
            }
          }
        }
        for (let c = 0; c < catCount; c++) {
          ctx.fillStyle = '#0F172A';
          ctx.font = '13px Arial, Helvetica, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText((categories[c] || '').slice(0, 18), padLeft + c * groupW + groupW / 2, padTop + plotH + 12);
        }
      }
    } else if (chartType === 'horizontal_bar') {
      const steps = 5;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.font = '13px Arial, Helvetica, sans-serif';
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      for (let i = 0; i <= steps; i++) {
        const val = Math.round((niceMax / steps) * i);
        const x = padLeft + (plotW * i) / steps;
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, padTop + plotH);
        ctx.stroke();
        ctx.fillText(String(val), x, padTop + plotH + 10);
      }

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop);
      ctx.lineTo(padLeft, padTop + plotH);
      ctx.lineTo(padLeft + plotW, padTop + plotH);
      ctx.stroke();

      const groupH = plotH / Math.max(1, catCount);
      const barH = Math.min(30, (groupH * 0.68) / Math.max(1, seriesCount));
      const totalH = barH * seriesCount + (seriesCount - 1) * 5;
      for (let c = 0; c < catCount; c++) {
        const groupStart = padTop + c * groupH + (groupH - totalH) / 2;
        for (let s = 0; s < seriesCount; s++) {
          const val = values[c]?.[s] ?? 0;
          const barW = (Math.max(0, val) / niceMax) * plotW;
          const y = groupStart + s * (barH + 5);
          ctx.fillStyle = SERIES_COLORS[s % SERIES_COLORS.length];
          ctx.fillRect(padLeft, y, barW, barH);
          if (showValues) {
            ctx.fillStyle = '#0F172A';
            ctx.font = '600 12px Arial, Helvetica, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), padLeft + barW + 6, y + barH / 2);
          }
        }
        ctx.fillStyle = '#0F172A';
        ctx.font = '13px Arial, Helvetica, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText((categories[c] || '').slice(0, 22), padLeft - 10, padTop + c * groupH + groupH / 2);
      }
    } else {
      // Pie chart (uses Serie 1)
      const sliceVals = categories.map((_, c) => Math.max(0, values[c]?.[0] ?? 0));
      const total = sliceVals.reduce((a, b) => a + b, 0) || 1;
      const cx = W * 0.36;
      const cy = H * 0.52;
      const radius = 160;
      const pieColors = ['#527DA3', '#B45309', '#0F766E', '#334155', '#64748B', '#D97706'];

      let startAngle = -Math.PI / 2;
      for (let c = 0; c < catCount; c++) {
        const sliceAngle = (sliceVals[c] / total) * Math.PI * 2;
        ctx.fillStyle = pieColors[c % pieColors.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (showValues && sliceVals[c] > 0) {
          const mid = startAngle + sliceAngle / 2;
          const lx = cx + Math.cos(mid) * (radius * 0.65);
          const ly = cy + Math.sin(mid) * (radius * 0.65);
          const pct = Math.round((sliceVals[c] / total) * 100);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 13px Arial, Helvetica, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${pct}%`, lx, ly);
        }
        startAngle += sliceAngle;
      }

      // Legend on right
      let ly = 90;
      for (let c = 0; c < catCount; c++) {
        const pct = Math.round((sliceVals[c] / total) * 100);
        ctx.fillStyle = pieColors[c % pieColors.length];
        ctx.fillRect(580, ly, 16, 14);
        ctx.fillStyle = '#0F172A';
        ctx.font = '14px Arial, Helvetica, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${(categories[c] || '').slice(0, 22)}: ${sliceVals[c]} (${pct}%)`, 606, ly + 7);
        ly += 34;
      }
    }
  }, [isOpen, chartType, yAxisLabel, seriesNames, categories, values, showValues]);

  if (!isOpen) return null;

  const handleAddCategory = () => {
    setCategories((prev) => [...prev, `Categoría ${prev.length + 1}`]);
    setValues((prev) => [...prev, seriesNames.map(() => 50)]);
  };

  const handleRemoveCategory = (idx: number) => {
    if (categories.length <= 2) return;
    setCategories((prev) => prev.filter((_, i) => i !== idx));
    setValues((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddSeries = () => {
    if (seriesNames.length >= 3) return;
    setSeriesNames((prev) => [...prev, `Serie ${prev.length + 1}`]);
    setValues((prev) => prev.map((row) => [...row, 60]));
  };

  const handleRemoveSeries = (sIdx: number) => {
    if (seriesNames.length <= 1) return;
    setSeriesNames((prev) => prev.filter((_, i) => i !== sIdx));
    setValues((prev) => prev.map((row) => row.filter((_, i) => i !== sIdx)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Ingresa el título del gráfico (Arial 11 cursiva en APA 7).');
      return;
    }
    if (!sourceUrl.trim()) {
      setError('Indica la Fuente o URL.');
      return;
    }
    if (!note.trim()) {
      setError('Agrega la Nota descriptiva (Arial 10).');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const imageDataUrl = canvas.toDataURL('image/png');
    onSave({
      id: `fig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sectionId,
      title: title.trim(),
      sourceUrl: sourceUrl.trim(),
      note: note.trim(),
      imageDataUrl,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Generador de Gráfico Estadístico APA 7 (Offline)
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          <div className="space-y-3.5 lg:col-span-6">
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Tipo de gráfico</label>
                <select
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value as ChartKind)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                >
                  <option value="bar">Barras verticales</option>
                  <option value="horizontal_bar">Barras horizontales</option>
                  <option value="line">Líneas / Tendencia</option>
                  <option value="pie">Circular / Pastel</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Etiqueta del eje</label>
                <input
                  type="text"
                  value={yAxisLabel}
                  disabled={chartType === 'pie' || chartType === 'horizontal_bar'}
                  onChange={(e) => setYAxisLabel(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-100 focus:border-[#527DA3] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Título de la Figura (Arial 11 cursiva)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
              />
            </div>

            {/* Data Table */}
            <div data-tour="chart-modal-data" className="space-y-2 rounded-md border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">Datos del gráfico</span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={showValues}
                      onChange={(e) => setShowValues(e.target.checked)}
                    />
                    Valores
                  </label>
                  {chartType !== 'pie' && seriesNames.length < 3 && (
                    <button
                      type="button"
                      onClick={handleAddSeries}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Serie
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3 w-3" /> Categoría
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="py-1 pr-2 text-left font-semibold text-slate-600">Categoría</th>
                      {(chartType === 'pie' ? seriesNames.slice(0, 1) : seriesNames).map((sName, sIdx) => (
                        <th key={sIdx} className="px-1 py-1 text-left">
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={sName}
                              onChange={(e) =>
                                setSeriesNames((prev) => prev.map((v, i) => (i === sIdx ? e.target.value : v)))
                              }
                              className="w-20 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold"
                            />
                            {chartType !== 'pie' && seriesNames.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSeries(sIdx)}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </th>
                      ))}
                      <th className="w-5" />
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat, cIdx) => (
                      <tr key={cIdx} className="border-b border-slate-100 last:border-0">
                        <td className="py-1 pr-2">
                          <input
                            type="text"
                            value={cat}
                            onChange={(e) =>
                              setCategories((prev) => prev.map((v, i) => (i === cIdx ? e.target.value : v)))
                            }
                            className="w-full rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                          />
                        </td>
                        {(chartType === 'pie' ? seriesNames.slice(0, 1) : seriesNames).map((_, sIdx) => (
                          <td key={sIdx} className="px-1 py-1">
                            <input
                              type="number"
                              step="any"
                              value={values[cIdx]?.[sIdx] ?? 0}
                              onChange={(e) => {
                                const num = parseFloat(e.target.value);
                                setValues((prev) =>
                                  prev.map((row, ri) =>
                                    ri === cIdx
                                      ? row.map((cell, si) => (si === sIdx ? (Number.isNaN(num) ? 0 : num) : cell))
                                      : row
                                  )
                                );
                              }}
                              className="w-20 rounded border border-slate-200 px-1.5 py-0.5 font-mono-num text-xs"
                            />
                          </td>
                        ))}
                        <td>
                          {categories.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCategory(cIdx)}
                              className="text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Fuente / URL</label>
                <input
                  type="text"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Nota (Arial 10)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-3 lg:col-span-6">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-700">
                Vista previa en formato Figura APA 7
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-slate-900">Figura N</p>
                <p className="mb-2 text-[11px] italic text-slate-700">{title}</p>
                <canvas ref={canvasRef} className="w-full rounded border border-slate-100 bg-white" />
                <p className="mt-2 text-[10px] text-slate-600">
                  <span className="italic">Nota. </span>
                  {note} Fuente: {sourceUrl}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-tour="chart-modal-submit"
                className="rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                Insertar gráfico como Figura APA
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
