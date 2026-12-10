import React, {useState} from 'react';
import {AlertTriangle, CheckCircle2, FileUp, Loader2, Sparkles, Upload, X} from 'lucide-react';
import {TapProject} from '../types/tap';
import {importTapFromPdfFile, PdfImportResult} from '../utils/pdfTapImporter';

interface PdfImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportProject: (project: TapProject) => void;
}

export const PdfImportModal: React.FC<PdfImportModalProps> = ({isOpen, onClose, onImportProject}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [progress, setProgress] = useState<{current: number; total: number; stage: string} | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<PdfImportResult | null>(null);

  if (!isOpen) return null;

  const resetState = () => {
    setIsParsing(false);
    setProgress(null);
    setErrorMsg('');
    setResult(null);
  };

  const handleClose = () => {
    if (isParsing) return;
    resetState();
    onClose();
  };

  const processFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMsg('Selecciona un archivo PDF válido (.pdf).');
      return;
    }
    setErrorMsg('');
    setResult(null);
    setIsParsing(true);
    setProgress({current: 0, total: 1, stage: 'Abriendo archivo PDF en modo local...'});

    try {
      const parsed = await importTapFromPdfFile(file, (current, total, stage) => {
        setProgress({current, total, stage});
      });
      setResult(parsed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `No se pudo procesar el PDF: ${err.message}`
          : 'No se pudo leer el PDF. Verifica que no esté dañado o protegido con contraseña.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const pct = progress && progress.total > 0 ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Importar TAP existente desde PDF (100% offline)
            </h2>
          </div>
          <button
            type="button"
            disabled={isParsing}
            onClick={handleClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <p className="text-xs leading-relaxed text-slate-600">
            Sube un PDF de Trabajo de Aplicación Profesional (TAP). El sistema extrae directamente en tu navegador (sin
            internet) la carátula, preliminares, capítulos I–V, citas, referencias APA, tablas, figuras e imágenes,
            descartando los índices viejos y aplicando automáticamente la maquetación oficial IESTPFFAA 2026.
          </p>

          {!result && !isParsing && (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition ${
                isDragging
                  ? 'border-[#527DA3] bg-[#527DA3]/5'
                  : 'border-slate-300 bg-slate-50 hover:border-[#527DA3]/60 hover:bg-slate-100/70'
              }`}
            >
              <Upload className="h-7 w-7 text-[#527DA3]" />
              <div className="text-sm font-semibold text-slate-900">
                Haz clic para seleccionar un PDF o arrástralo aquí
              </div>
              <div className="text-xs text-slate-500">
                Compatible con PDFs digitales exportados de Word · Procesamiento local seguro
              </div>
              <input type="file" accept="application/pdf,.pdf" onChange={handleFileInput} className="hidden" />
            </label>
          )}

          {isParsing && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#527DA3]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{progress?.stage || 'Procesando documento PDF...'}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-[#527DA3] transition-all duration-150"
                  style={{width: `${pct}%`}}
                />
              </div>
              <div className="text-right font-mono-num text-[11px] text-slate-500">{pct}%</div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {result.stats.isScannedLikely && (
                <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <strong>Advertencia: PDF aparentemente escaneado.</strong> Se detectó muy poco texto seleccionable.
                    Las imágenes sí se extrajeron, pero deberás pegar el texto manualmente en las secciones.
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Extracción completada ({result.stats.pagesRead} páginas leídas)
                </div>
                <p className="text-xs font-semibold text-slate-900 uppercase">{result.project.cover.title}</p>
                <div className="text-[11px] text-slate-600">
                  Programa: <strong>{result.project.cover.program}</strong> · Autores:{' '}
                  <strong>
                    {result.project.cover.authors.map((a) => `${a.apellidos}, ${a.nombres}`).join(' / ')}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 text-xs">
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Secciones base</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900">
                    {result.stats.sectionsPopulated}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Subsecciones extra</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900">
                    {result.stats.customSectionsCreated}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Figuras / Imágenes</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900">
                    {result.stats.figuresExtracted}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Tablas detectadas</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900">
                    {result.stats.tablesExtracted}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Referencias APA</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900">
                    {result.stats.referencesExtracted}
                  </div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Apéndices</div>
                  <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900">
                    {result.stats.appendicesExtracted}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#527DA3]" />
                <span>
                  Los índices del PDF original fueron descartados y se regenerarán automáticamente desde cero según las
                  páginas reales del sistema (márgenes 2,54 cm, Arial 12/14, sangrías 1,27 cm, romanos desde iii y
                  arábigos correlativos).
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          {result ? (
            <>
              <button
                type="button"
                onClick={resetState}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Elegir otro PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  onImportProject(result.project);
                  resetState();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#527DA3] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Cargar TAP en el editor
              </button>
            </>
          ) : (
            <div className="flex w-full justify-end">
              <button
                type="button"
                disabled={isParsing}
                onClick={handleClose}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                Cerrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
