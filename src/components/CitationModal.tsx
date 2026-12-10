import React, {useMemo, useState} from 'react';
import {AlertTriangle, BookOpen, Plus, Trash2, X} from 'lucide-react';
import {CitationMode, ReferenceAuthor, ReferenceType, TapReference} from '../types/tap';
import {buildInTextCitation, formatReferencePlainText, isUnreliableUrl} from '../utils/apaFormatter';

interface CitationModalProps {
  isOpen: boolean;
  references: TapReference[];
  initialTab?: 'insert' | 'reference';
  editingReference?: TapReference | null;
  canInsertToEditor: boolean;
  onClose: () => void;
  onSaveReference: (ref: TapReference) => void;
  onInsertCitation: (citationText: string) => void;
}

const REFERENCE_TYPES: {value: ReferenceType; label: string}[] = [
  {value: 'libro', label: 'Libro impreso'},
  {value: 'libro_electronico', label: 'Libro electrónico'},
  {value: 'articulo', label: 'Artículo científico / con DOI'},
  {value: 'periodico', label: 'Periódico / Diario'},
  {value: 'tesis', label: 'Tesis / Trabajo de grado'},
  {value: 'web', label: 'Página Web'},
  {value: 'video', label: 'Video / Seminario / Podcast'},
  {value: 'ley', label: 'Ley / Decreto / Tratado'},
];

const CITATION_MODES: {value: CitationMode; label: string; hint: string}[] = [
  {value: 'parentetico_parafraseo', label: 'Parafraseo parentético', hint: '(Autor, año)'},
  {value: 'narrativo_parafraseo', label: 'Parafraseo narrativo', hint: 'Autor (año)'},
  {value: 'cita_corta_parentetica', label: 'Cita textual corta (<40 pal.) parentética', hint: '"Texto" (Autor, año, p. X).'},
  {value: 'cita_corta_narrativa', label: 'Cita textual corta (<40 pal.) narrativa', hint: 'Autor (año) afirmó que "..." (p. X).'},
  {value: 'cita_larga_bloque', label: 'Cita textual larga (≥40 pal.) en bloque', hint: 'Sangría 1,27 cm sin comillas, punto antes de la cita'},
  {value: 'comunicacion_personal', label: 'Comunicación personal (sin referencia)', hint: 'Solo en el texto; no entra en Referencias'},
];

export const CitationModal: React.FC<CitationModalProps> = ({
  isOpen,
  references,
  initialTab = 'insert',
  editingReference = null,
  canInsertToEditor,
  onClose,
  onSaveReference,
  onInsertCitation,
}) => {
  const [tab, setTab] = useState<'insert' | 'reference'>(editingReference ? 'reference' : initialTab);

  // Citation insertion state
  const [selectedRefId, setSelectedRefId] = useState<string>(references[0]?.id || '');
  const [mode, setMode] = useState<CitationMode>('parentetico_parafraseo');
  const [quoteText, setQuoteText] = useState('');
  const [pageNumber, setPageNumber] = useState('');
  const [secondaryAuthorText, setSecondaryAuthorText] = useState('');
  const [personalContactName, setPersonalContactName] = useState('');
  const [personalContactDate, setPersonalContactDate] = useState('15 de marzo de 2026');

  // Reference editor state
  const [refType, setRefType] = useState<ReferenceType>(editingReference?.type || 'libro');
  const [isCorporate, setIsCorporate] = useState(Boolean(editingReference?.isCorporateAuthor));
  const [corporateName, setCorporateName] = useState(editingReference?.corporateName || '');
  const [corporateAbbr, setCorporateAbbr] = useState(editingReference?.corporateAbbr || '');
  const [authors, setAuthors] = useState<ReferenceAuthor[]>(
    editingReference?.authors?.length ? editingReference.authors : [{apellidos: '', iniciales: ''}]
  );
  const [year, setYear] = useState(editingReference?.year || '2022');
  const [fullDate, setFullDate] = useState(editingReference?.fullDate || '');
  const [title, setTitle] = useState(editingReference?.title || '');
  const [sourceName, setSourceName] = useState(editingReference?.sourceName || '');
  const [volume, setVolume] = useState(editingReference?.volume || '');
  const [issue, setIssue] = useState(editingReference?.issue || '');
  const [pages, setPages] = useState(editingReference?.pages || '');
  const [edition, setEdition] = useState(editingReference?.edition || '');
  const [chapter, setChapter] = useState(editingReference?.chapter || '');
  const [translator, setTranslator] = useState(editingReference?.translator || '');
  const [supplement, setSupplement] = useState(editingReference?.supplement || '');
  const [doiOrUrl, setDoiOrUrl] = useState(editingReference?.doiOrUrl || '');
  const [thesisDegree, setThesisDegree] = useState(editingReference?.thesisDegree || 'Tesis de licenciatura');
  const [lawJurisdiction, setLawJurisdiction] = useState(editingReference?.lawJurisdiction || '');

  const selectedRef = useMemo(
    () => references.find((r) => r.id === selectedRefId) || references[0],
    [references, selectedRefId]
  );

  const previewCitation = useMemo(
    () =>
      buildInTextCitation({
        ref: selectedRef,
        mode,
        quoteText,
        pageNumber,
        secondaryAuthorText,
        personalContactName,
        personalContactDate,
      }),
    [selectedRef, mode, quoteText, pageNumber, secondaryAuthorText, personalContactName, personalContactDate]
  );

  const draftRef: TapReference = useMemo(
    () => ({
      id: editingReference?.id || `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: refType,
      isCorporateAuthor: isCorporate,
      corporateName,
      corporateAbbr,
      authors: authors.filter((a) => a.apellidos.trim() || a.iniciales.trim()),
      year: year.trim() || 's. f.',
      fullDate: fullDate.trim() || undefined,
      title: title.trim() || 'Título de la obra',
      sourceName: sourceName.trim() || undefined,
      volume: volume.trim() || undefined,
      issue: issue.trim() || undefined,
      pages: pages.trim() || undefined,
      edition: edition.trim() || undefined,
      chapter: chapter.trim() || undefined,
      translator: translator.trim() || undefined,
      supplement: supplement.trim() || undefined,
      doiOrUrl: doiOrUrl.trim() || undefined,
      thesisDegree: refType === 'tesis' ? thesisDegree.trim() : undefined,
      lawJurisdiction: refType === 'ley' ? lawJurisdiction.trim() : undefined,
      createdAt: editingReference?.createdAt || Date.now(),
    }),
    [
      editingReference,
      refType,
      isCorporate,
      corporateName,
      corporateAbbr,
      authors,
      year,
      fullDate,
      title,
      sourceName,
      volume,
      issue,
      pages,
      edition,
      chapter,
      translator,
      supplement,
      doiOrUrl,
      thesisDegree,
      lawJurisdiction,
    ]
  );

  const unreliableDetected = isUnreliableUrl(doiOrUrl) || isUnreliableUrl(sourceName) || /wikipedia/i.test(title);
  const quoteWordCount = quoteText.trim() ? quoteText.trim().split(/\s+/).length : 0;

  if (!isOpen) return null;

  const handleSaveRef = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSaveReference(draftRef);
    setSelectedRefId(draftRef.id);
    if (canInsertToEditor && !editingReference) {
      setTab('insert');
    } else {
      onClose();
    }
  };

  const handleSaveAndInsertNow = () => {
    if (!title.trim()) return;
    onSaveReference(draftRef);
    const citation = buildInTextCitation({
      ref: draftRef,
      mode,
      quoteText,
      pageNumber,
      secondaryAuthorText,
      personalContactName,
      personalContactDate,
    });
    if (citation) {
      onInsertCitation(citation);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Gestor APA 7 (Adaptación al Español)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 bg-slate-50 px-5">
          {canInsertToEditor && (
            <button
              type="button"
              onClick={() => setTab('insert')}
              className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                tab === 'insert'
                  ? 'border-[#527DA3] text-[#527DA3]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Insertar cita en texto
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('reference')}
            className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
              tab === 'reference'
                ? 'border-[#527DA3] text-[#527DA3]'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {editingReference ? 'Editar fuente bibliográfica' : 'Registrar nueva fuente'}
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {tab === 'insert' && canInsertToEditor ? (
            <div className="space-y-4">
              <div data-tour="citation-insert-modes">
                <label className="block text-xs font-semibold text-slate-700">Modalidad de cita</label>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CITATION_MODES.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setMode(m.value)}
                      className={`rounded-md border p-2.5 text-left transition ${
                        mode === m.value
                          ? 'border-[#527DA3] bg-[#527DA3]/5 text-[#527DA3]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{m.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{m.hint}</div>
                    </button>
                  ))}
                </div>
              </div>

              {mode === 'comunicacion_personal' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Inicial y apellido del informante
                    </label>
                    <input
                      type="text"
                      value={personalContactName}
                      onChange={(e) => setPersonalContactName(e.target.value)}
                      placeholder="Ej. J. Pérez"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Fecha exacta (minúsculas)</label>
                    <input
                      type="text"
                      value={personalContactDate}
                      onChange={(e) => setPersonalContactDate(e.target.value)}
                      placeholder="15 de marzo de 2026"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-xs font-semibold text-slate-700">Fuente registrada</label>
                      <select
                        value={selectedRef?.id || ''}
                        onChange={(e) => setSelectedRefId(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                      >
                        {references.length === 0 && <option value="">No hay fuentes registradas aún</option>}
                        {references.map((r) => (
                          <option key={r.id} value={r.id}>
                            {(r.isCorporateAuthor ? r.corporateName : r.authors[0]?.apellidos) || 'Fuente'} ({r.year}) —{' '}
                            {r.title.slice(0, 52)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('reference')}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Nueva fuente
                    </button>
                  </div>

                  {(mode === 'cita_corta_parentetica' ||
                    mode === 'cita_corta_narrativa' ||
                    mode === 'cita_larga_bloque') && (
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-slate-700">Texto textual de la cita</label>
                          <span className="font-mono-num text-[11px] text-slate-500">
                            {quoteWordCount} palabras{' '}
                            {mode === 'cita_larga_bloque' && quoteWordCount > 0 && quoteWordCount < 40
                              ? '(recomendado ≥40)'
                              : mode !== 'cita_larga_bloque' && quoteWordCount >= 40
                                ? '(≥40: usa cita larga)'
                                : ''}
                          </span>
                        </div>
                        <textarea
                          rows={3}
                          value={quoteText}
                          onChange={(e) => setQuoteText(e.target.value)}
                          placeholder="Copia aquí el fragmento textual exacto..."
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">Número de página / párr.</label>
                          <input
                            type="text"
                            value={pageNumber}
                            onChange={(e) => setPageNumber(e.target.value)}
                            placeholder="Ej. 24 o 24-25"
                            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700">
                            Cita secundaria (opcional)
                          </label>
                          <input
                            type="text"
                            value={secondaryAuthorText}
                            onChange={(e) => setSecondaryAuthorText(e.target.value)}
                            placeholder="Ej. Sánchez, 2015"
                            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Vista previa en el texto
                </div>
                <p className="mt-1 text-sm text-slate-900">
                  {previewCitation.replace(/\[\[\/?cita_larga\]\]/g, '') || 'Selecciona o registra una fuente.'}
                </p>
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
                  type="button"
                  data-tour="citation-insert-submit"
                  disabled={!previewCitation}
                  onClick={() => {
                    onInsertCitation(previewCitation);
                    onClose();
                  }}
                  className="rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E] disabled:opacity-40"
                >
                  Insertar en sección
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveRef} className="space-y-4">
              {unreliableDetected && (
                <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <strong>Fuente no permitida por la guía IESTPFFAA:</strong> Wikipedia y repositorios escolares no
                    arbitrados están prohibidos. Utiliza artículos científicos, libros, normas o tesis verificables.
                  </div>
                </div>
              )}

              <div data-tour="citation-modal-fields" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Tipo de fuente</label>
                  <select
                    value={refType}
                    onChange={(e) => setRefType(e.target.value as ReferenceType)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                  >
                    {REFERENCE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isCorporate}
                      onChange={(e) => setIsCorporate(e.target.checked)}
                      className="rounded border-slate-300 text-[#527DA3]"
                    />
                    Autor corporativo / institucional
                  </label>
                </div>
              </div>

              {isCorporate ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700">Nombre de la institución</label>
                    <input
                      type="text"
                      required
                      value={corporateName}
                      onChange={(e) => setCorporateName(e.target.value)}
                      placeholder="Ej. Ministerio de Educación del Perú"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Sigla (opcional)</label>
                    <input
                      type="text"
                      value={corporateAbbr}
                      onChange={(e) => setCorporateAbbr(e.target.value)}
                      placeholder="Ej. MINEDU"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Autores (se separan automáticamente con «y» en español)
                    </label>
                    <button
                      type="button"
                      onClick={() => setAuthors((prev) => [...prev, {apellidos: '', iniciales: ''}])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#527DA3] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar autor
                    </button>
                  </div>
                  {authors.map((auth, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required={idx === 0}
                        value={auth.apellidos}
                        onChange={(e) =>
                          setAuthors((prev) =>
                            prev.map((item, i) => (i === idx ? {...item, apellidos: e.target.value} : item))
                          )
                        }
                        placeholder="Apellido(s), ej. Torres"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={auth.iniciales}
                        onChange={(e) =>
                          setAuthors((prev) =>
                            prev.map((item, i) => (i === idx ? {...item, iniciales: e.target.value} : item))
                          )
                        }
                        placeholder="Iniciales, ej. M. A."
                        className="w-36 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                      />
                      {authors.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Año (para cita)</label>
                  <input
                    type="text"
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2022 o s. f."
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
                {(refType === 'periodico' || refType === 'web' || refType === 'video' || refType === 'ley') && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Fecha completa (si aplica, mes en minúsculas)
                    </label>
                    <input
                      type="text"
                      value={fullDate}
                      onChange={(e) => setFullDate(e.target.value)}
                      placeholder="Ej. 2020, 23 de noviembre"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Título del trabajo / documento</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Solo mayúscula inicial y nombres propios"
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {refType === 'articulo'
                      ? 'Nombre de la revista'
                      : refType === 'tesis'
                        ? 'Universidad / Institución'
                        : refType === 'web' || refType === 'video'
                          ? 'Sitio web / Plataforma'
                          : 'Editorial / Fuente'}
                  </label>
                  <input
                    type="text"
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    placeholder="Ej. Editorial Técnica / Revista Ingeniería"
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>

                {refType === 'tesis' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Grado o tipo de tesis</label>
                    <input
                      type="text"
                      value={thesisDegree}
                      onChange={(e) => setThesisDegree(e.target.value)}
                      placeholder="Ej. Tesis de licenciatura"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                ) : refType === 'ley' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Entidad promulgadora</label>
                    <input
                      type="text"
                      value={lawJurisdiction}
                      onChange={(e) => setLawJurisdiction(e.target.value)}
                      placeholder="Ej. Congreso de la República del Perú"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">DOI o URL directa</label>
                    <input
                      type="text"
                      value={doiOrUrl}
                      onChange={(e) => setDoiOrUrl(e.target.value)}
                      placeholder="https://doi.org/... o https://..."
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {(refType === 'articulo' || refType === 'periodico') && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Volumen (Vol.)</label>
                    <input
                      type="text"
                      value={volume}
                      onChange={(e) => setVolume(e.target.value)}
                      placeholder="14"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Número (núm.)</label>
                    <input
                      type="text"
                      value={issue}
                      onChange={(e) => setIssue(e.target.value)}
                      placeholder="2"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Páginas (p. / pp.)</label>
                    <input
                      type="text"
                      value={pages}
                      onChange={(e) => setPages(e.target.value)}
                      placeholder="45-58"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {(refType === 'libro' || refType === 'libro_electronico' || refType === 'articulo') && (
                <details className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2">
                  <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                    Abreviaturas APA opcionales (ed., ed. rev., cap., trad., Supl.)
                  </summary>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">Edición</label>
                      <input
                        type="text"
                        value={edition}
                        onChange={(e) => setEdition(e.target.value)}
                        placeholder="2.ª ed. / ed. rev."
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs focus:border-[#527DA3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">Capítulo</label>
                      <input
                        type="text"
                        value={chapter}
                        onChange={(e) => setChapter(e.target.value)}
                        placeholder="cap. 3"
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs focus:border-[#527DA3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">Traductor</label>
                      <input
                        type="text"
                        value={translator}
                        onChange={(e) => setTranslator(e.target.value)}
                        placeholder="J. Pérez"
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs focus:border-[#527DA3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">Suplemento / Parte</label>
                      <input
                        type="text"
                        value={supplement}
                        onChange={(e) => setSupplement(e.target.value)}
                        placeholder="Supl. 1 / Pt. 2"
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs focus:border-[#527DA3] focus:outline-none"
                      />
                    </div>
                  </div>
                </details>
              )}

              {(refType === 'tesis' || refType === 'ley') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">URL o Repositorio</label>
                  <input
                    type="text"
                    value={doiOrUrl}
                    onChange={(e) => setDoiOrUrl(e.target.value)}
                    placeholder="https://repositorio..."
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
              )}

              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Vista previa en lista de Referencias (sangría francesa 1,27 cm)
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-800">{formatReferencePlainText(draftRef)}</p>
              </div>

              {canInsertToEditor && !editingReference && (
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">
                        Cómo insertarla ahora en tu editor
                      </label>
                      <select
                        value={mode}
                        onChange={(e) => setMode(e.target.value as CitationMode)}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                      >
                        {CITATION_MODES.filter((m) => m.value !== 'comunicacion_personal').map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label} ({m.hint})
                          </option>
                        ))}
                      </select>
                    </div>
                    {(mode === 'cita_corta_parentetica' ||
                      mode === 'cita_corta_narrativa' ||
                      mode === 'cita_larga_bloque') && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">Página / párr.</label>
                        <input
                          type="text"
                          value={pageNumber}
                          onChange={(e) => setPageNumber(e.target.value)}
                          placeholder="Ej. 24"
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                  {(mode === 'cita_corta_parentetica' ||
                    mode === 'cita_corta_narrativa' ||
                    mode === 'cita_larga_bloque') && (
                    <textarea
                      rows={2}
                      value={quoteText}
                      onChange={(e) => setQuoteText(e.target.value)}
                      placeholder="Fragmento textual exacto para la cita..."
                      className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
                    />
                  )}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-tour="citation-modal-submit"
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {editingReference ? 'Guardar cambios' : 'Solo guardar en Referencias'}
                </button>
                {canInsertToEditor && !editingReference && (
                  <button
                    type="button"
                    disabled={!title.trim()}
                    onClick={handleSaveAndInsertNow}
                    className="rounded-md bg-[#527DA3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#446B8E] disabled:opacity-40"
                  >
                    Guardar en Referencias e insertar cita
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
