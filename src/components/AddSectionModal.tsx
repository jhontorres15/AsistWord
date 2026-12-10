import React, {useState} from 'react';
import {FolderPlus, X} from 'lucide-react';
import {CHAPTER_METADATA, suggestNextChildSectionCode, suggestNextSectionCode} from '../data/tapTemplate';
import {TapCustomSection} from '../types/tap';

interface AddSectionModalProps {
  isOpen: boolean;
  initialChapter?: 1 | 2 | 3 | 4 | 5;
  parentCode?: string;
  editingSection?: TapCustomSection | null;
  existingCustomSections: TapCustomSection[];
  onClose: () => void;
  onSave: (section: TapCustomSection) => void;
}

export const AddSectionModal: React.FC<AddSectionModalProps> = ({
  isOpen,
  initialChapter = 2,
  parentCode = '',
  editingSection = null,
  existingCustomSections,
  onClose,
  onSave,
}) => {
  const [chapterNumber, setChapterNumber] = useState<1 | 2 | 3 | 4 | 5>(
    editingSection?.chapterNumber || initialChapter
  );
  const [level, setLevel] = useState<2 | 3 | 4>(
    editingSection?.level || (parentCode ? (parentCode.split('.').length >= 3 ? 4 : 3) : 2)
  );
  const [code, setCode] = useState<string>(
    editingSection?.code ||
      (parentCode
        ? suggestNextChildSectionCode(initialChapter, parentCode, existingCustomSections)
        : suggestNextSectionCode(initialChapter, existingCustomSections, 2))
  );
  const [codeEditedManually, setCodeEditedManually] = useState(Boolean(editingSection));
  const [title, setTitle] = useState<string>(editingSection?.title || '');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleChapterChange = (nextChap: 1 | 2 | 3 | 4 | 5) => {
    setChapterNumber(nextChap);
    if (!codeEditedManually) {
      setCode(
        parentCode && nextChap === initialChapter
          ? suggestNextChildSectionCode(nextChap, parentCode, existingCustomSections)
          : suggestNextSectionCode(nextChap, existingCustomSections, level)
      );
    }
  };

  const handleLevelChange = (nextLevel: 2 | 3 | 4) => {
    setLevel(nextLevel);
    if (!codeEditedManually) {
      setCode(
        parentCode && chapterNumber === initialChapter
          ? suggestNextChildSectionCode(chapterNumber, parentCode, existingCustomSections)
          : suggestNextSectionCode(chapterNumber, existingCustomSections, nextLevel)
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    const cleanTitle = title.trim();
    if (!cleanCode) {
      setError('Ingresa la numeración jerárquica (por ejemplo: 2.2.1 o 3.5).');
      return;
    }
    if (!cleanTitle) {
      setError('Ingresa el título de la nueva sección.');
      return;
    }

    onSave({
      id: editingSection?.id || `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      chapterNumber,
      code: cleanCode,
      title: cleanTitle,
      level,
      content: editingSection?.content ?? '',
      order: editingSection?.order ?? Date.now(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {editingSection ? 'Editar sección del índice' : 'Nueva sección en el índice'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Capítulo donde se integrará</label>
            <select
              value={chapterNumber}
              onChange={(e) => handleChapterChange(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            >
              {([1, 2, 3, 4, 5] as const).map((n) => (
                <option key={n} value={n}>
                  {CHAPTER_METADATA[n].chapterTitle}
                </option>
              ))}
            </select>
          </div>

          <div data-tour="add-section-level" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Nivel APA en el índice</label>
              <select
                value={level}
                onChange={(e) => handleLevelChange(Number(e.target.value) as 2 | 3 | 4)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
              >
                <option value={2}>Nivel 2 (Negrita, ej. 3.5)</option>
                <option value={3}>Nivel 3 (Negrita cursiva, ej. 2.2.1)</option>
                <option value={4}>Nivel 4 (Ej. 3.4.3.6)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Numeración</label>
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setCodeEditedManually(true);
                }}
                placeholder="Ej. 2.2.1 o 3.5"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono-num text-sm focus:border-[#527DA3] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Título de la sección</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Definición de términos básicos / Arquitectura del sistema"
              autoFocus
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Se añadirá automáticamente al Índice general, creará su espacio de redacción debajo y respetará el flujo
              continuo oficial sin saltos de página dentro del capítulo.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              data-tour="add-section-submit"
              className="rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E]"
            >
              {editingSection ? 'Guardar cambios' : 'Crear y abrir sección'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
