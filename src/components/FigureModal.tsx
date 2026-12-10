import React, {useState} from 'react';
import {Image as ImageIcon, Upload, X} from 'lucide-react';
import {TapFigure, TapReference} from '../types/tap';

interface FigureModalProps {
  isOpen: boolean;
  sectionId: string;
  editingFigure?: TapFigure | null;
  initialImageDataUrl?: string;
  nextFigureNumber?: number;
  currentCap3Photos: number;
  onClose: () => void;
  onSave: (fig: TapFigure) => void;
  onCreateReference?: (ref: TapReference) => void;
}

export const FigureModal: React.FC<FigureModalProps> = ({
  isOpen,
  sectionId,
  editingFigure = null,
  initialImageDataUrl = '',
  nextFigureNumber = 1,
  currentCap3Photos,
  onClose,
  onSave,
  onCreateReference,
}) => {
  const [title, setTitle] = useState(editingFigure?.title || '');
  const [sourceKind, setSourceKind] = useState<'propia' | 'externa'>(
    editingFigure && editingFigure.sourceUrl && !/elaboraci[oó]n propia/i.test(editingFigure.sourceUrl)
      ? 'externa'
      : 'propia'
  );
  const [sourceUrl, setSourceUrl] = useState(editingFigure?.sourceUrl || 'Elaboración propia');
  const [note, setNote] = useState(editingFigure?.note || '');
  const [extAuthor, setExtAuthor] = useState('');
  const [extInitials, setExtInitials] = useState('');
  const [extYear, setExtYear] = useState('2024');
  const [extWorkTitle, setExtWorkTitle] = useState('');
  const [addToRefs, setAddToRefs] = useState(true);
  const [imageDataUrl, setImageDataUrl] = useState(editingFigure?.imageDataUrl || initialImageDataUrl || '');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const readImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readImageFile(file);
  };

  const handleModalPaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          readImageFile(file);
          return;
        }
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Ingresa el título descriptivo de la figura.');
      return;
    }
    if (!imageDataUrl) {
      setError('Carga o pega (Ctrl+V) una imagen o diagrama desde tu dispositivo.');
      return;
    }

    let finalNote = note.trim();
    let finalSource = sourceUrl.trim();

    if (sourceKind === 'propia') {
      if (!finalSource) finalSource = 'Elaboración propia';
      if (!finalNote) finalNote = 'Representación gráfica obtenida durante el desarrollo del trabajo.';
    } else {
      if (!finalSource) {
        setError('La fuente o URL es obligatoria cuando la imagen es de fuente externa.');
        return;
      }
      if (!extAuthor.trim() && !finalNote) {
        setError('Indica el autor o institución de la imagen externa para citarlo en formato APA 7.');
        return;
      }
      if (extAuthor.trim()) {
        const citPart = `${extAuthor.trim()} (${extYear.trim() || 's. f.'})`;
        const baseDesc = finalNote ? `${finalNote.replace(/\.$/, '')}. ` : '';
        const workLabel = extWorkTitle.trim() ? ` de ${extWorkTitle.trim()}` : '';
        finalNote = `${baseDesc}Adaptado${workLabel}, por ${citPart}.`;

        if (addToRefs && onCreateReference && !editingFigure) {
          const isCorp = !extInitials.trim();
          onCreateReference({
            id: `ref_fig_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type: /^https?:\/\//i.test(finalSource) ? 'web' : 'libro',
            isCorporateAuthor: isCorp,
            corporateName: isCorp ? extAuthor.trim() : undefined,
            authors: isCorp ? [] : [{apellidos: extAuthor.trim(), iniciales: extInitials.trim()}],
            year: extYear.trim() || 's. f.',
            title: extWorkTitle.trim() || title.trim(),
            doiOrUrl: /^https?:\/\//i.test(finalSource) ? finalSource : undefined,
            sourceName: /^https?:\/\//i.test(finalSource) ? undefined : finalSource,
            createdAt: Date.now(),
          });
        }
      } else if (!finalNote) {
        setError('Ingresa una Nota explicativa (se mostrará en Arial 10 debajo de la imagen).');
        return;
      }
    }

    onSave({
      id: editingFigure?.id || `fig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sectionId,
      title: title.trim(),
      sourceUrl: finalSource,
      note: finalNote,
      imageDataUrl,
      createdAt: editingFigure?.createdAt || Date.now(),
    });
    onClose();
  };

  return (
    <div
      onPaste={handleModalPaste}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {editingFigure ? 'Editar Figura APA 7' : `Insertar Figura ${nextFigureNumber} (APA 7)`}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5">
          {sectionId === 'cap3_3_4' && !editingFigure && (
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              Apartado 3.4 Actividades: llevas{' '}
              <strong className="font-mono-num">{currentCap3Photos} / 10</strong> fotografías permitidas.
            </div>
          )}

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}

          {/* APA 7 Top Header Preview */}
          <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
            <div className="font-bold text-slate-900">
              {editingFigure ? 'Encabezado superior APA 7:' : `Figura ${nextFigureNumber}`}
            </div>
            <div className="italic text-slate-700">
              {title.trim() || 'Título descriptivo de la figura (aparece arriba de la imagen en Arial 11 cursiva)'}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Título de la figura (va arriba de la imagen, Arial 11 cursiva)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Esquema de conexión del tablero de control preventivo"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>

          <div data-tour="figure-modal-upload">
            <label className="block text-xs font-semibold text-slate-700">
              Imagen o fotografía (seleccionar archivo o pegar con Ctrl+V)
            </label>
            <label className="mt-1 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-center transition hover:bg-slate-100">
              {imageDataUrl ? (
                <img src={imageDataUrl} alt="Vista previa" className="max-h-40 object-contain" />
              ) : (
                <>
                  <Upload className="h-5 w-5 text-slate-400" />
                  <span className="mt-1 text-xs font-medium text-slate-600">
                    Seleccionar fotografía o pegar captura con Ctrl+V
                  </span>
                </>
              )}
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Origen de la imagen (APA 7)</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSourceKind('propia');
                  if (!sourceUrl || sourceUrl !== 'Elaboración propia') setSourceUrl('Elaboración propia');
                }}
                className={`rounded-md border px-3 py-2 text-xs font-semibold transition ${
                  sourceKind === 'propia'
                    ? 'border-[#527DA3] bg-[#527DA3]/5 text-[#527DA3]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Elaboración propia / Foto de taller
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceKind('externa');
                  if (sourceUrl === 'Elaboración propia') setSourceUrl('');
                }}
                className={`rounded-md border px-3 py-2 text-xs font-semibold transition ${
                  sourceKind === 'externa'
                    ? 'border-[#527DA3] bg-[#527DA3]/5 text-[#527DA3]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Fuente externa (citar en Referencias)
              </button>
            </div>
          </div>

          {sourceKind === 'externa' && (
            <div className="space-y-2.5 rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Autor o Institución de origen
                  </label>
                  <input
                    type="text"
                    value={extAuthor}
                    onChange={(e) => setExtAuthor(e.target.value)}
                    placeholder="Ej. Torres / Ministerio de Defensa"
                    className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">Año</label>
                  <input
                    type="text"
                    value={extYear}
                    onChange={(e) => setExtYear(e.target.value)}
                    placeholder="2024 o s. f."
                    className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Iniciales (solo si es persona)
                  </label>
                  <input
                    type="text"
                    value={extInitials}
                    onChange={(e) => setExtInitials(e.target.value)}
                    placeholder="Ej. M. A. (vacío si es institución)"
                    className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">Título de la obra / sitio</label>
                  <input
                    type="text"
                    value={extWorkTitle}
                    onChange={(e) => setExtWorkTitle(e.target.value)}
                    placeholder="Ej. Manual técnico de control"
                    className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
              </div>
              {!editingFigure && onCreateReference && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={addToRefs}
                    onChange={(e) => setAddToRefs(e.target.checked)}
                    className="rounded border-slate-300 text-[#527DA3]"
                  />
                  Registrar esta fuente automáticamente en la lista de Referencias APA 7
                </label>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Fuente / URL (obligatorio, va debajo en Nota.)
            </label>
            <input
              type="text"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder={sourceKind === 'propia' ? 'Elaboración propia' : 'https://... o Editorial / Repositorio'}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nota explicativa (Arial 10 debajo de la figura)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe brevemente qué muestra la imagen o fotografía."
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
              data-tour="figure-modal-submit"
              className="rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E]"
            >
              {editingFigure ? 'Guardar figura' : `Insertar Figura ${nextFigureNumber}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
