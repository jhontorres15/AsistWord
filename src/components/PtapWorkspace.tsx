import React, {useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Compass,
  Cpu,
  DollarSign,
  Download,
  Edit3,
  Eye,
  FileDown,
  FileSignature,
  FileText,
  FolderOpen,
  Lightbulb,
  Menu,
  Plus,
  Printer,
  Quote,
  Scale,
  ShieldCheck,
  SplitSquareHorizontal,
  Target,
  Trash2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {formatProjectDisplayName} from '../data/tapTemplate';
import {
  PTAP_JUSTIFICATION_PRESETS,
  PTAP_LINEAS_INVESTIGACION,
  PTAP_VERB_BANK,
  createDefaultPtapData,
} from '../data/ptapTemplate';
import {PtapBudgetItem, PtapProjectData, TapProject, TapReference} from '../types/tap';
import {formatReferenceRuns, isUnreliableUrl, sortReferencesAlphabetically} from '../utils/apaFormatter';
import {exportPtapToDocx} from '../utils/ptapDocxExporter';
import {exportPtapToPdf} from '../utils/ptapPdfExporter';
import {
  ExportModalFileType,
  ExportModalStatus,
  ExportProgressModal,
} from './ExportProgressModal';
import {OFFICIAL_IESTPFFAA_LOGO_URL} from './IestpffaaEmblem';
import {PtapPreview} from './PtapPreview';
import {PtapScheduleEditor} from './PtapScheduleEditor';

export type PtapSectionTab =
  | 'datos'
  | 'problema'
  | 'objetivos'
  | 'justificacion'
  | 'tecnica'
  | 'cronograma'
  | 'presupuesto'
  | 'referencias'
  | 'anexos';

type PtapViewMode = 'editor' | 'split' | 'preview' | 'referencias' | 'auditoria';

import {TourActionKey} from '../data/interactiveTours';

interface PtapWorkspaceProps {
  project: TapProject;
  isOnline: boolean;
  updateProject: (updater: (prev: TapProject) => TapProject) => void;
  onBackToLanding: () => void;
  onOpenProjects: () => void;
  onOpenGuide: () => void;
  onExportJson: () => void;
  onOpenCitationModal: (opts: {
    tab: 'insert' | 'reference';
    editingRef?: TapReference | null;
    onInsert?: (snippet: string) => void;
  }) => void;
  tourActionSignal?: {key: TourActionKey; nonce: number} | null;
  showToast: (msg: string) => void;
}

const PTAP_NAV_ITEMS: Array<{
  id: PtapSectionTab;
  num: string;
  label: string;
  icon: React.FC<{className?: string}>;
}> = [
  {id: 'datos', num: '1–4', label: 'Datos e Integrantes', icon: Users},
  {id: 'problema', num: '5', label: 'Determinación del Problema', icon: AlertTriangle},
  {id: 'objetivos', num: '6', label: 'Objetivos', icon: Target},
  {id: 'justificacion', num: '7', label: 'Justificación', icon: Scale},
  {id: 'tecnica', num: '8', label: 'Descripción Técnica', icon: Cpu},
  {id: 'cronograma', num: '9', label: 'Cronograma', icon: CalendarRange},
  {id: 'presupuesto', num: '10', label: 'Presupuesto', icon: DollarSign},
  {id: 'referencias', num: '11', label: 'Referencias APA 7', icon: BookOpen},
  {id: 'anexos', num: '12', label: 'Firmas y Anexos', icon: FileSignature},
];

export const PtapWorkspace: React.FC<PtapWorkspaceProps> = ({
  project,
  isOnline,
  updateProject,
  onBackToLanding,
  onOpenProjects,
  onOpenGuide,
  onExportJson,
  onOpenCitationModal,
  tourActionSignal,
  showToast,
}) => {
  const ptap: PtapProjectData = useMemo(
    () => project.ptap || createDefaultPtapData(project.cover.title),
    [project.ptap, project.cover.title]
  );

  const getFitZoom = () =>
    typeof window !== 'undefined' && window.innerWidth < 640
      ? Math.max(0.36, Math.min(0.68, Number(((window.innerWidth - 28) / 794).toFixed(2))))
      : 0.74;

  const [activeTab, setActiveTab] = useState<PtapSectionTab>('datos');
  const [viewMode, setViewMode] = useState<PtapViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'editor' : 'split'
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);

  React.useEffect(() => {
    setSidebarOpen(true);
  }, [project.id]);
  const [previewZoom, setPreviewZoom] = useState<number>(getFitZoom);
  const [splitScrollTrigger, setSplitScrollTrigger] = useState(0);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportModal, setExportModal] = useState<{
    isOpen: boolean;
    status: ExportModalStatus;
    fileType: ExportModalFileType;
    errorMessage?: string;
  }>({
    isOpen: false,
    status: 'loading',
    fileType: 'docx',
  });
  const [verbBankOpen, setVerbBankOpen] = useState(false);

  React.useEffect(() => {
    if (!tourActionSignal) return;
    switch (tourActionSignal.key) {
      case 'ptap:mode-split':
        setSidebarOpen(true);
        setViewMode('split');
        break;
      case 'ptap:split-datos':
      case 'ptap:tab-datos':
        setSidebarOpen(true);
        setViewMode('split');
        setActiveTab('datos');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'ptap:tab-objetivos':
        setSidebarOpen(true);
        setViewMode('split');
        setActiveTab('objetivos');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'ptap:tab-tecnica':
        setSidebarOpen(true);
        setViewMode('split');
        setActiveTab('tecnica');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'ptap:split-cronograma':
      case 'ptap:tab-cronograma':
        setSidebarOpen(true);
        setViewMode('split');
        setActiveTab('cronograma');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'ptap:tab-presupuesto':
        setViewMode('split');
        setActiveTab('presupuesto');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'ptap:tab-referencias':
      case 'ptap:open-citation-ref-modal':
        setViewMode('referencias');
        setActiveTab('referencias');
        break;
      case 'ptap:tab-anexos':
        setSidebarOpen(true);
        setViewMode('split');
        setActiveTab('anexos');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'ptap:tab-auditoria':
        setViewMode('auditoria');
        break;
      case 'ptap:sidebar-problema':
      case 'ptap:open-citation-insert-modal':
        setSidebarOpen(true);
        setViewMode('split');
        setActiveTab('problema');
        setSplitScrollTrigger((n) => n + 1);
        break;
      default:
        break;
    }
  }, [tourActionSignal]);

  const problemaTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const tecnicaTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const updatePtap = (updater: (prev: PtapProjectData) => PtapProjectData) => {
    updateProject((prev) => {
      const current = prev.ptap || createDefaultPtapData(prev.cover.title);
      const nextPtap = updater(current);
      const titleChanged = nextPtap.title !== current.title;
      return {
        ...prev,
        name: titleChanged
          ? formatProjectDisplayName('ptap', nextPtap.title)
          : prev.name,
        projectType: 'ptap',
        cover: {
          ...prev.cover,
          title: nextPtap.title,
          program: nextPtap.programaEstudios,
          lineaInvestigacion: nextPtap.lineaInvestigacion,
        },
        ptap: nextPtap,
      };
    });
  };

  const titleWordsCount = useMemo(
    () => (ptap.title.trim() ? ptap.title.trim().split(/\s+/).length : 0),
    [ptap.title]
  );

  const sortedRefs = useMemo(
    () => sortReferencesAlphabetically(project.references || []),
    [project.references]
  );

  const subtotalMateriales = useMemo(
    () =>
      ptap.presupuesto.materiales.reduce(
        (s, item) => s + (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0),
        0
      ),
    [ptap.presupuesto.materiales]
  );

  const subtotalServicios = useMemo(
    () =>
      ptap.presupuesto.servicios.reduce(
        (s, item) => s + (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0),
        0
      ),
    [ptap.presupuesto.servicios]
  );

  const totalPresupuesto = subtotalMateriales + subtotalServicios;

  // Compliance checks specific to PTAP Guía IESTPFFAA 2026
  const ptapAudit = useMemo(() => {
    const items: Array<{
      id: string;
      severity: 'error' | 'warning' | 'ok';
      title: string;
      detail: string;
      tab: PtapSectionTab;
    }> = [];

    if (titleWordsCount < 10 || titleWordsCount > 25) {
      items.push({
        id: 'title_len',
        severity: 'warning',
        title: `Título con ${titleWordsCount} palabras (recomendado 15–20)`,
        detail:
          'La Guía IESTPFFAA recomienda un título de 15 a 20 palabras que responda: ¿qué?, ¿dónde? y ¿cuándo?.',
        tab: 'datos',
      });
    } else {
      items.push({
        id: 'title_len',
        severity: 'ok',
        title: `Extensión del título adecuada (${titleWordsCount} palabras)`,
        detail: 'Cumple con el rango orientativo de la guía oficial.',
        tab: 'datos',
      });
    }

    if (ptap.integrantes.some((m) => !m.apellidosNombres.trim() || !m.matriculaDni.trim())) {
      items.push({
        id: 'members',
        severity: 'error',
        title: 'Datos incompletos de integrantes',
        detail: 'Completa el DNI/Matrícula y Apellidos y Nombres de cada integrante.',
        tab: 'datos',
      });
    }

    const activeSpecProblems = ptap.problemasEspecificos.filter((x) => x.trim()).length;
    const activeSpecObjectives = ptap.objetivosEspecificos.filter((x) => x.trim()).length;
    if (activeSpecProblems !== activeSpecObjectives || activeSpecProblems === 0) {
      items.push({
        id: 'parity',
        severity: 'warning',
        title: `Correspondencia entre problemas (${activeSpecProblems}) y objetivos (${activeSpecObjectives})`,
        detail:
          'Cada problema específico debe guardar coherencia directa con un objetivo específico.',
        tab: 'objetivos',
      });
    } else {
      items.push({
        id: 'parity',
        severity: 'ok',
        title: `Coherencia 1:1 verificada (${activeSpecObjectives} problemas / objetivos específicos)`,
        detail: 'Existe correspondencia entre la formulación del problema y los objetivos.',
        tab: 'objetivos',
      });
    }

    if (ptap.cronograma.mode === 'image' && !ptap.cronograma.imageDataUrl) {
      items.push({
        id: 'schedule',
        severity: 'error',
        title: 'Falta cargar la imagen del diagrama de Gantt',
        detail: 'Sube una captura de MS Project o cambia a la Tabla Oficial IESTPFFAA.',
        tab: 'cronograma',
      });
    }

    const badUrls = sortedRefs.filter((r) => isUnreliableUrl(r.doiOrUrl || ''));
    if (badUrls.length > 0) {
      items.push({
        id: 'wiki',
        severity: 'error',
        title: `${badUrls.length} fuente(s) no permitida(s) (Wikipedia / blogs escolares)`,
        detail: 'Reemplaza fuentes de Wikipedia, Monografías o Rincón del Vago por fuentes académicas.',
        tab: 'referencias',
      });
    }

    if (sortedRefs.length < 5) {
      items.push({
        id: 'refs_count',
        severity: 'warning',
        title: `Solo ${sortedRefs.length} referencia(s) APA registrada(s)`,
        detail: 'Se sugiere incluir al menos 5 fuentes académicas o técnicas verificables.',
        tab: 'referencias',
      });
    }

    if (ptap.integrantes.length > 1 && !ptap.anexos.includeDeclaracionJurada) {
      items.push({
        id: 'decl_jurada',
        severity: 'warning',
        title: 'Grupo de 2 integrantes sin Declaración Jurada activa',
        detail:
          'La Guía IESTPFFAA exige Declaración Jurada por cada miembro cuando el grupo es de 2 integrantes.',
        tab: 'anexos',
      });
    }

    return items;
  }, [ptap, titleWordsCount, sortedRefs]);

  const errorCount = ptapAudit.filter((i) => i.severity === 'error').length;

  const insertIntoTextarea = (
    ref: React.RefObject<HTMLTextAreaElement | null>,
    currentVal: string,
    snippet: string,
    applyChange: (nextVal: string) => void
  ) => {
    const el = ref.current;
    if (!el) {
      applyChange(currentVal ? `${currentVal} ${snippet}` : snippet);
      return;
    }
    const start = el.selectionStart ?? currentVal.length;
    const end = el.selectionEnd ?? currentVal.length;
    const next = `${currentVal.slice(0, start)}${snippet}${currentVal.slice(end)}`;
    applyChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    setExportModal({isOpen: true, status: 'loading', fileType: 'docx'});
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 850));
      await exportPtapToDocx(project, ptap);
      setExportModal({isOpen: true, status: 'success', fileType: 'docx'});
      showToast('PTAP exportado a Word (.docx) en formato oficial IESTPFFAA.');
    } catch (err) {
      setExportModal({
        isOpen: true,
        status: 'error',
        fileType: 'docx',
        errorMessage: err instanceof Error ? err.message : undefined,
      });
      showToast('Error al exportar el PTAP a .docx.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setExportModal({isOpen: true, status: 'loading', fileType: 'pdf'});
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 850));
      await exportPtapToPdf(project, ptap);
      setExportModal({isOpen: true, status: 'success', fileType: 'pdf'});
      showToast('PTAP exportado a PDF en formato oficial IESTPFFAA.');
    } catch (err) {
      setExportModal({
        isOpen: true,
        status: 'error',
        fileType: 'pdf',
        errorMessage: err instanceof Error ? err.message : undefined,
      });
      showToast('Error al exportar el PTAP a .pdf.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const renderBudgetTableEditor = (
    kind: 'materiales' | 'servicios',
    title: string,
    items: PtapBudgetItem[],
    subtotal: number
  ) => (
    <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-display text-sm font-bold text-slate-900">{title}</h4>
        <button
          type="button"
          onClick={() =>
            updatePtap((p) => ({
              ...p,
              presupuesto: {
                ...p.presupuesto,
                [kind]: [
                  ...p.presupuesto[kind],
                  {
                    id: `${kind}_${Date.now()}`,
                    detalle: kind === 'materiales' ? 'Nuevo material' : 'Nuevo servicio',
                    cantidad: 1,
                    valorUnitario: 0,
                  },
                ],
              },
            }))
          }
          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Agregar fila
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <th className="px-2 py-2 text-left font-semibold">Detalle</th>
              <th className="px-2 py-2 text-center w-24 font-semibold">Cantidad</th>
              <th className="px-2 py-2 text-right w-28 font-semibold">Valor Unit. (S/.)</th>
              <th className="px-2 py-2 text-right w-28 font-semibold">Total (S/.)</th>
              <th className="w-9"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const rowTotal = (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0);
              return (
                <tr key={item.id}>
                  <td className="p-1.5">
                    <input
                      type="text"
                      value={item.detalle}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          presupuesto: {
                            ...p.presupuesto,
                            [kind]: p.presupuesto[kind].map((x) =>
                              x.id === item.id ? {...x, detalle: e.target.value} : x
                            ),
                          },
                        }))
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs focus:border-[#527DA3] focus:outline-none"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={item.cantidad}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          presupuesto: {
                            ...p.presupuesto,
                            [kind]: p.presupuesto[kind].map((x) =>
                              x.id === item.id ? {...x, cantidad: Number(e.target.value) || 0} : x
                            ),
                          },
                        }))
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-center font-mono-num text-xs focus:border-[#527DA3] focus:outline-none"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={item.valorUnitario}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          presupuesto: {
                            ...p.presupuesto,
                            [kind]: p.presupuesto[kind].map((x) =>
                              x.id === item.id
                                ? {...x, valorUnitario: Number(e.target.value) || 0}
                                : x
                            ),
                          },
                        }))
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-right font-mono-num text-xs focus:border-[#527DA3] focus:outline-none"
                    />
                  </td>
                  <td className="p-1.5 text-right font-mono-num font-semibold text-slate-900">
                    S/. {rowTotal.toFixed(2)}
                  </td>
                  <td className="p-1 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        updatePtap((p) => ({
                          ...p,
                          presupuesto: {
                            ...p.presupuesto,
                            [kind]: p.presupuesto[kind].filter((x) => x.id !== item.id),
                          },
                        }))
                      }
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Eliminar fila"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50 font-bold text-slate-900">
              <td colSpan={3} className="px-2 py-2 text-right">
                Subtotal {title}:
              </td>
              <td className="px-2 py-2 text-right font-mono-num">S/. {subtotal.toFixed(2)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );

  const renderSectionEditor = () => {
    switch (activeTab) {
      case 'datos':
        return (
          <div className="space-y-5">
            <div data-tour="ptap-title-box" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    1. Título del Perfil del Trabajo de Aplicación Profesional
                  </h3>
                  <p className="text-xs text-slate-500">
                    Recomendación Guía: 15 a 20 palabras precisando ¿qué se hará?, ¿dónde? y ¿cuándo?.
                  </p>
                </div>
                <span
                  className={`font-mono-num text-xs font-semibold ${
                    titleWordsCount >= 12 && titleWordsCount <= 22 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {titleWordsCount} palabras
                </span>
              </div>

              <textarea
                rows={3}
                value={ptap.title}
                onChange={(e) => updatePtap((p) => ({...p, title: e.target.value}))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                placeholder="Ej. Sistema web de gestión operativa para la empresa..., Rímac, 2026"
              />

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ptap.showInstitutionalBanner}
                  onChange={(e) =>
                    updatePtap((p) => ({...p, showInstitutionalBanner: e.target.checked}))
                  }
                  className="rounded border-slate-300"
                />
                Incluir encabezado oficial institucional (Ministerio de Defensa / IESTPFFAA) en las páginas del PTAP
              </label>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-900">
                2. Nombre de la Línea de Investigación
              </h3>
              <input
                type="text"
                value={ptap.lineaInvestigacion}
                onChange={(e) => updatePtap((p) => ({...p, lineaInvestigacion: e.target.value}))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PTAP_LINEAS_INVESTIGACION.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => updatePtap((p) => ({...p, lineaInvestigacion: preset}))}
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] text-slate-700 hover:bg-slate-100"
                  >
                    Usar línea {idx + 1}: {preset.slice(0, 52)}...
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                3. Nombre del Programa de Estudios y Condición
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Programa de estudios</label>
                  <input
                    type="text"
                    value={ptap.programaEstudios}
                    onChange={(e) => updatePtap((p) => ({...p, programaEstudios: e.target.value}))}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Condición académica</label>
                  <div className="mt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={() => updatePtap((p) => ({...p, condicion: 'estudiante'}))}
                      className={`flex-1 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                        ptap.condicion === 'estudiante'
                          ? 'border-[#527DA3] bg-[#527DA3] text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      Estudiante
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePtap((p) => ({...p, condicion: 'egresado'}))}
                      className={`flex-1 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                        ptap.condicion === 'egresado'
                          ? 'border-[#527DA3] bg-[#527DA3] text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      Egresado
                    </button>
                  </div>
                </div>
              </div>

              {ptap.condicion === 'estudiante' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Semestre y Ciclo académico
                  </label>
                  <input
                    type="text"
                    value={ptap.cicloPeriodo}
                    onChange={(e) => updatePtap((p) => ({...p, cicloPeriodo: e.target.value}))}
                    placeholder="Ej. Semestre IV / ciclo 2026 - I"
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Periodo de egreso</label>
                  <input
                    type="text"
                    value={ptap.egresadoPeriodo}
                    onChange={(e) => updatePtap((p) => ({...p, egresadoPeriodo: e.target.value}))}
                    placeholder="Ej. Egresado 2025 - II"
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div data-tour="ptap-members-box" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    4. Integrantes ({ptap.integrantes.length} / 2 máx.)
                  </h3>
                  <p className="text-xs text-slate-500">
                    De forma individual o en pareja (02 integrantes máximo según Guía IESTPFFAA).
                  </p>
                </div>
                {ptap.integrantes.length < 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePtap((p) => ({
                        ...p,
                        integrantes: [
                          ...p.integrantes,
                          {
                            id: `mem_${Date.now()}`,
                            matriculaDni: '',
                            apellidosNombres: '',
                            celular: '',
                            correo: '',
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar 2.º integrante
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {ptap.integrantes.map((member, idx) => (
                  <div
                    key={member.id}
                    className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">Integrante {idx + 1}</span>
                      {ptap.integrantes.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updatePtap((p) => ({
                              ...p,
                              integrantes: p.integrantes.filter((m) => m.id !== member.id),
                            }))
                          }
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          N.° de Matrícula (DNI)
                        </label>
                        <input
                          type="text"
                          value={member.matriculaDni}
                          onChange={(e) =>
                            updatePtap((p) => ({
                              ...p,
                              integrantes: p.integrantes.map((m) =>
                                m.id === member.id ? {...m, matriculaDni: e.target.value} : m
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          Apellidos y Nombres
                        </label>
                        <input
                          type="text"
                          value={member.apellidosNombres}
                          onChange={(e) =>
                            updatePtap((p) => ({
                              ...p,
                              integrantes: p.integrantes.map((m) =>
                                m.id === member.id ? {...m, apellidosNombres: e.target.value} : m
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          Celular / Teléfono
                        </label>
                        <input
                          type="text"
                          value={member.celular}
                          onChange={(e) =>
                            updatePtap((p) => ({
                              ...p,
                              integrantes: p.integrantes.map((m) =>
                                m.id === member.id ? {...m, celular: e.target.value} : m
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          Correo electrónico
                        </label>
                        <input
                          type="email"
                          value={member.correo}
                          onChange={(e) =>
                            updatePtap((p) => ({
                              ...p,
                              integrantes: p.integrantes.map((m) =>
                                m.id === member.id ? {...m, correo: e.target.value} : m
                              ),
                            }))
                          }
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'problema':
        return (
          <div className="space-y-5">
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    5.1. Planteamiento del problema
                  </h3>
                  <p className="text-xs text-slate-500">
                    Describe la situación problemática real (causas, evidencias y consecuencias). Puedes insertar citas APA 7.
                  </p>
                </div>
                <button
                  type="button"
                  data-tour="ptap-btn-cita-problema"
                  onClick={() =>
                    onOpenCitationModal({
                      tab: 'insert',
                      onInsert: (snippet) =>
                        insertIntoTextarea(
                          problemaTextareaRef,
                          ptap.planteamientoProblema,
                          snippet,
                          (next) => updatePtap((p) => ({...p, planteamientoProblema: next}))
                        ),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Quote className="h-3.5 w-3.5" />
                  Insertar Cita APA
                </button>
              </div>
              <textarea
                ref={problemaTextareaRef}
                rows={9}
                value={ptap.planteamientoProblema}
                onChange={(e) => updatePtap((p) => ({...p, planteamientoProblema: e.target.value}))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-[#527DA3] focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  5.2. Formulación del problema
                </h3>
                <p className="text-xs text-slate-500">
                  Se expresa en forma de preguntas claras que delimitan el alcance del proyecto.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  5.2.1. Problema general
                </label>
                <textarea
                  rows={2}
                  value={ptap.problemaGeneral}
                  onChange={(e) => updatePtap((p) => ({...p, problemaGeneral: e.target.value}))}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    5.2.2. Problemas específicos
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updatePtap((p) => ({
                        ...p,
                        problemasEspecificos: [...p.problemasEspecificos, '¿...?'],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3 w-3" />
                    Agregar problema específico
                  </button>
                </div>

                {ptap.problemasEspecificos.map((q, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2 font-mono-num text-xs font-bold text-slate-400">
                      •
                    </span>
                    <textarea
                      rows={2}
                      value={q}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          problemasEspecificos: p.problemasEspecificos.map((item, i) =>
                            i === idx ? e.target.value : item
                          ),
                        }))
                      }
                      className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                    {ptap.problemasEspecificos.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updatePtap((p) => ({
                            ...p,
                            problemasEspecificos: p.problemasEspecificos.filter((_, i) => i !== idx),
                          }))
                        }
                        className="mt-1.5 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'objetivos':
        return (
          <div className="space-y-5">
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    6. Objetivos del Perfil (Verbos en Infinitivo)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cada objetivo inicia con un verbo en infinitivo (-ar, -er, -ir) y refleja un solo logro medible.
                  </p>
                </div>
                <button
                  type="button"
                  data-tour="ptap-verb-bank-btn"
                  onClick={() => setVerbBankOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#C9DCEC] bg-[#EAF1F7] px-3 py-1.5 text-xs font-semibold text-[#355A7D] hover:bg-[#DFECF6]"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {verbBankOpen ? 'Ocultar banco de verbos' : 'Banco de verbos (Guía p. 10)'}
                </button>
              </div>

              {verbBankOpen && (
                <div className="rounded-md border border-[#D4E2F0] bg-[#EDF3F9] p-3 space-y-2">
                  <div className="text-xs font-bold text-[#2C4E6E]">
                    Verbos recomendados por la Guía Oficial IESTPFFAA (clic para copiar):
                  </div>
                  <div className="space-y-1.5">
                    {PTAP_VERB_BANK.map((group) => (
                      <div key={group.category} className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-slate-700 mr-1">{group.category}:</span>
                        {group.verbs.map((verb) => (
                          <button
                            key={verb}
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(verb);
                              showToast(`Verbo "${verb}" copiado.`);
                            }}
                            className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-800 hover:bg-[#527DA3] hover:text-white transition-colors"
                          >
                            {verb}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  6.1. Objetivo general
                </label>
                <textarea
                  rows={2}
                  value={ptap.objetivoGeneral}
                  onChange={(e) => updatePtap((p) => ({...p, objetivoGeneral: e.target.value}))}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    6.2. Objetivos específicos
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updatePtap((p) => ({
                        ...p,
                        objetivosEspecificos: [...p.objetivosEspecificos, ''],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3 w-3" />
                    Agregar objetivo específico
                  </button>
                </div>

                {ptap.objetivosEspecificos.map((obj, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="mt-2 font-mono-num text-xs font-bold text-slate-400">
                      •
                    </span>
                    <textarea
                      rows={2}
                      value={obj}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          objetivosEspecificos: p.objetivosEspecificos.map((item, i) =>
                            i === idx ? e.target.value : item
                          ),
                        }))
                      }
                      className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                    />
                    {ptap.objetivosEspecificos.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updatePtap((p) => ({
                            ...p,
                            objetivosEspecificos: p.objetivosEspecificos.filter((_, i) => i !== idx),
                          }))
                        }
                        className="mt-1.5 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'justificacion':
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  7. Justificación del Proyecto
                </h3>
                <p className="text-xs text-slate-500">
                  Explica el porqué y para qué del trabajo según dimensiones sociales, técnicas, metodológicas o empresariales.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updatePtap((p) => ({
                      ...p,
                      justificaciones: PTAP_JUSTIFICATION_PRESETS.guia.map((j) => ({...j})),
                    }))
                  }
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Modelo Guía (Social/Técnica/Met./Inst.)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePtap((p) => ({
                      ...p,
                      justificaciones: PTAP_JUSTIFICATION_PRESETS.empresarial.map((j) => ({...j})),
                    }))
                  }
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Modelo Teórica/Práctica/Empresarial
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePtap((p) => ({
                      ...p,
                      justificaciones: [
                        ...p.justificaciones,
                        {
                          id: `just_${Date.now()}`,
                          code: `7.${p.justificaciones.length + 1}.`,
                          title: 'Nueva justificación',
                          content: '',
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded bg-[#527DA3] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#446B8E]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </button>
              </div>
            </div>

            {ptap.justificaciones.map((just) => (
              <div key={just.id} className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={just.code}
                    onChange={(e) =>
                      updatePtap((p) => ({
                        ...p,
                        justificaciones: p.justificaciones.map((j) =>
                          j.id === just.id ? {...j, code: e.target.value} : j
                        ),
                      }))
                    }
                    className="w-16 rounded border border-slate-300 px-2 py-1 text-xs font-mono font-bold text-slate-800"
                  />
                  <input
                    type="text"
                    value={just.title}
                    onChange={(e) =>
                      updatePtap((p) => ({
                        ...p,
                        justificaciones: p.justificaciones.map((j) =>
                          j.id === just.id ? {...j, title: e.target.value} : j
                        ),
                      }))
                    }
                    className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-900"
                  />
                  {ptap.justificaciones.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updatePtap((p) => ({
                          ...p,
                          justificaciones: p.justificaciones.filter((j) => j.id !== just.id),
                        }))
                      }
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={just.content}
                  onChange={(e) =>
                    updatePtap((p) => ({
                      ...p,
                      justificaciones: p.justificaciones.map((j) =>
                        j.id === just.id ? {...j, content: e.target.value} : j
                      ),
                    }))
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-[#527DA3] focus:outline-none"
                />
              </div>
            ))}
          </div>
        );

      case 'tecnica':
        return (
          <div className="space-y-5">
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    8. Descripción Técnica e Instrumentos
                  </h3>
                  <p className="text-xs text-slate-500">
                    Detalla metodología (RUP, Scrum, Cascada), herramientas, lenguajes, base de datos e instrumentos de recolección.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenCitationModal({
                      tab: 'insert',
                      onInsert: (snippet) =>
                        insertIntoTextarea(
                          tecnicaTextareaRef,
                          ptap.descripcionTecnica,
                          snippet,
                          (next) => updatePtap((p) => ({...p, descripcionTecnica: next}))
                        ),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Quote className="h-3.5 w-3.5" />
                  Insertar Cita APA
                </button>
              </div>

              <textarea
                ref={tecnicaTextareaRef}
                rows={8}
                value={ptap.descripcionTecnica}
                onChange={(e) => updatePtap((p) => ({...p, descripcionTecnica: e.target.value}))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-[#527DA3] focus:outline-none"
              />
            </div>

            <div data-tour="ptap-instrumento-box" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ptap.includeInstrumento}
                    onChange={(e) =>
                      updatePtap((p) => ({...p, includeInstrumento: e.target.checked}))
                    }
                    className="rounded border-slate-300"
                  />
                  Incluir instrumento de recojo de información (Cuestionario / Encuesta)
                </label>
                {ptap.includeInstrumento && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePtap((p) => ({
                        ...p,
                        instrumentoQuestions: [
                          ...p.instrumentoQuestions,
                          {
                            id: `q_${Date.now()}`,
                            prompt: `${p.instrumentoQuestions.length + 1}. Nueva pregunta...`,
                            options: ['a) Sí', 'b) No'],
                          },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#527DA3] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#446B8E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar pregunta
                  </button>
                )}
              </div>

              {ptap.includeInstrumento && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Título del instrumento
                    </label>
                    <input
                      type="text"
                      value={ptap.instrumentoTitle}
                      onChange={(e) => updatePtap((p) => ({...p, instrumentoTitle: e.target.value}))}
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Indicaciones / Presentación al encuestado
                    </label>
                    <textarea
                      rows={2}
                      value={ptap.instrumentoIntro}
                      onChange={(e) => updatePtap((p) => ({...p, instrumentoIntro: e.target.value}))}
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="space-y-3">
                    {ptap.instrumentoQuestions.map((q) => (
                      <div key={q.id} className="rounded border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={q.prompt}
                            onChange={(e) =>
                              updatePtap((p) => ({
                                ...p,
                                instrumentoQuestions: p.instrumentoQuestions.map((item) =>
                                  item.id === q.id ? {...item, prompt: e.target.value} : item
                                ),
                              }))
                            }
                            className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updatePtap((p) => ({
                                ...p,
                                instrumentoQuestions: p.instrumentoQuestions.filter(
                                  (item) => item.id !== q.id
                                ),
                              }))
                            }
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600">
                            Alternativas (una por línea; déjalo vacío si es pregunta abierta):
                          </label>
                          <textarea
                            rows={Math.max(2, q.options.length)}
                            value={q.options.join('\n')}
                            onChange={(e) =>
                              updatePtap((p) => ({
                                ...p,
                                instrumentoQuestions: p.instrumentoQuestions.map((item) =>
                                  item.id === q.id
                                    ? {
                                        ...item,
                                        options: e.target.value
                                          .split('\n')
                                          .map((x) => x.trim())
                                          .filter(Boolean),
                                      }
                                    : item
                                ),
                              }))
                            }
                            className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case 'cronograma':
        return (
          <PtapScheduleEditor
            cronograma={ptap.cronograma}
            onChange={(next) => updatePtap((p) => ({...p, cronograma: next}))}
            showToast={showToast}
          />
        );

      case 'presupuesto':
        return (
          <div className="space-y-5">
            <div data-tour="ptap-budget-materiales">
              {renderBudgetTableEditor(
                'materiales',
                'Materiales y Equipos',
                ptap.presupuesto.materiales,
                subtotalMateriales
              )}
            </div>
            {renderBudgetTableEditor(
              'servicios',
              'Servicios',
              ptap.presupuesto.servicios,
              subtotalServicios
            )}

            <div
              data-tour="ptap-budget-total"
              className="rounded-lg border border-slate-200 bg-[#527DA3] px-5 py-3 text-white flex items-center justify-between"
            >
              <span className="text-xs font-bold uppercase tracking-wider">
                Total General del Presupuesto
              </span>
              <span className="font-mono-num text-lg font-extrabold">
                S/. {totalPresupuesto.toFixed(2)}
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="font-display text-sm font-bold text-slate-900">
                Aportes Financieros y Recursos Disponibles
              </h4>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Aportes financieros</label>
                <input
                  type="text"
                  value={ptap.presupuesto.aportesFinancieros}
                  onChange={(e) =>
                    updatePtap((p) => ({
                      ...p,
                      presupuesto: {...p.presupuesto, aportesFinancieros: e.target.value},
                    }))
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Recursos (Laboratorios, Computadoras, Infraestructura, Equipos)
                </label>
                <textarea
                  rows={2}
                  value={ptap.presupuesto.recursosDisponibles}
                  onChange={(e) =>
                    updatePtap((p) => ({
                      ...p,
                      presupuesto: {...p.presupuesto, recursosDisponibles: e.target.value},
                    }))
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Otros</label>
                <input
                  type="text"
                  value={ptap.presupuesto.otros}
                  onChange={(e) =>
                    updatePtap((p) => ({
                      ...p,
                      presupuesto: {...p.presupuesto, otros: e.target.value},
                    }))
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        );

      case 'referencias':
        return renderReferencesPanel();

      case 'anexos':
        return (
          <div className="space-y-5">
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Lugar, Fecha y Firmas de Cierre del PTAP
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Lugar y fecha</label>
                  <input
                    type="text"
                    value={ptap.lugarFecha}
                    onChange={(e) => updatePtap((p) => ({...p, lugarFecha: e.target.value}))}
                    className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Coordinador o Docente Tutor
                  </label>
                  <input
                    type="text"
                    value={ptap.tutorNombre}
                    onChange={(e) => updatePtap((p) => ({...p, tutorNombre: e.target.value}))}
                    className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Cargo del tutor</label>
                  <input
                    type="text"
                    value={ptap.tutorCargo}
                    onChange={(e) => updatePtap((p) => ({...p, tutorCargo: e.target.value}))}
                    className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            <div data-tour="ptap-anexos-box" className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ptap.anexos.includeCartaAutorizacion}
                  onChange={(e) =>
                    updatePtap((p) => ({
                      ...p,
                      anexos: {...p.anexos, includeCartaAutorizacion: e.target.checked},
                    }))
                  }
                  className="rounded border-slate-300"
                />
                Anexo 1: Carta de Autorización del TAP (para empresa o institución receptora)
              </label>
              {ptap.anexos.includeCartaAutorizacion && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Fecha de carta</label>
                    <input
                      type="text"
                      value={ptap.anexos.cartaFecha}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          anexos: {...p.anexos, cartaFecha: e.target.value},
                        }))
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Destinatario (cargo y/o nombre)
                    </label>
                    <input
                      type="text"
                      value={ptap.anexos.cartaDestinatario}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          anexos: {...p.anexos, cartaDestinatario: e.target.value},
                        }))
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Empresa o institución
                    </label>
                    <input
                      type="text"
                      value={ptap.anexos.cartaEmpresa}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          anexos: {...p.anexos, cartaEmpresa: e.target.value},
                        }))
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ptap.anexos.includeDeclaracionJurada}
                  onChange={(e) =>
                    updatePtap((p) => ({
                      ...p,
                      anexos: {...p.anexos, includeDeclaracionJurada: e.target.checked},
                    }))
                  }
                  className="rounded border-slate-300"
                />
                Anexo 2: Declaración Jurada (obligatoria para grupos de 2 integrantes — genera 1 hoja por integrante)
              </label>
              {ptap.anexos.includeDeclaracionJurada && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Ciclo académico declarado
                    </label>
                    <input
                      type="text"
                      value={ptap.anexos.declaracionCiclo}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          anexos: {...p.anexos, declaracionCiclo: e.target.value},
                        }))
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Fecha de Declaración Jurada (ej. 24 de junio de 2026)
                    </label>
                    <input
                      type="text"
                      value={ptap.anexos.declaracionFecha}
                      onChange={(e) =>
                        updatePtap((p) => ({
                          ...p,
                          anexos: {...p.anexos, declaracionFecha: e.target.value},
                        }))
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  const renderReferencesPanel = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900">
            11. Referencias Bibliográficas APA 7 ({sortedRefs.length})
          </h3>
          <p className="text-xs text-slate-500">
            Orden alfabético automático con sangría francesa de 1,27 cm. No se permiten fuentes como Wikipedia o blogs escolares.
          </p>
        </div>
        <button
          type="button"
          data-tour="ptap-btn-nueva-ref"
          onClick={() => onOpenCitationModal({tab: 'reference', editingRef: null})}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva Referencia APA 7
        </button>
      </div>

      {sortedRefs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          No hay referencias registradas aún. Agrega libros, artículos, tesis o documentación técnica oficial.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {sortedRefs.map((ref) => {
            const runs = formatReferenceRuns(ref);
            const badUrl = isUnreliableUrl(ref.doiOrUrl || '');
            return (
              <div key={ref.id} className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-relaxed text-slate-900" style={{paddingLeft: '1.27cm', textIndent: '-1.27cm'}}>
                    {runs.map((r, i) => (r.italic ? <em key={i}>{r.text}</em> : <span key={i}>{r.text}</span>))}
                  </p>
                  {badUrl && (
                    <p className="mt-1 text-[11px] font-semibold text-red-700">
                      Fuente no permitida por la normativa (Wikipedia / escolar).
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenCitationModal({tab: 'reference', editingRef: ref})}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Editar referencia"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((p) => ({
                        ...p,
                        references: p.references.filter((r) => r.id !== ref.id),
                      }))
                    }
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Eliminar referencia"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderAuditPanel = () => (
    <div data-tour="ptap-audit-panel" className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Verificación de Requisitos PTAP — Guía Oficial IESTPFFAA 2026
        </h3>
        <p className="text-xs text-slate-500">
          Revisión automática de formato A4, Arial 12, interlineado 1.5, coherencia problema-objetivo y anexos.
        </p>
      </div>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {ptapAudit.map((item) => (
          <div key={item.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
            <div className="flex items-start gap-3">
              {item.severity === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              ) : item.severity === 'warning' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <div>
                <div className="text-xs font-bold text-slate-900">{item.title}</div>
                <p className="mt-0.5 text-xs text-slate-600">{item.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab(item.tab);
                setViewMode('split');
              }}
              className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Revisar
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 print:h-auto print:overflow-visible">
      {/* Top Bar */}
      <header className="no-print shrink-0 z-30 flex h-14 items-center justify-between gap-1.5 sm:gap-3 border-b border-slate-200 bg-white px-2.5 sm:px-4">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (viewMode !== 'editor' && viewMode !== 'split') {
                setViewMode(typeof window !== 'undefined' && window.innerWidth < 768 ? 'editor' : 'split');
                setSidebarOpen(true);
              } else {
                setSidebarOpen((v) => !v);
              }
            }}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100 shrink-0"
            aria-label={sidebarOpen ? 'Ocultar índice PTAP' : 'Mostrar índice PTAP'}
            title={sidebarOpen ? 'Ocultar índice de secciones PTAP' : 'Mostrar índice de secciones PTAP'}
            aria-expanded={sidebarOpen}
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 transition"
            title="Volver a la pantalla de inicio (Landing Page)"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Inicio</span>
          </button>

          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center gap-1.5 sm:gap-2 shrink-0 hover:opacity-85 transition-opacity"
            title="Volver a AsistWord Inicio"
          >
            <img
              src={OFFICIAL_IESTPFFAA_LOGO_URL}
              alt="Logo IESTPFFAA"
              className="h-7 w-7 sm:h-8 sm:w-8 object-contain rounded bg-white p-0.5 border border-slate-200"
            />
            <span className="font-display text-xs sm:text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
              <span className="sm:hidden">PTAP</span>
              <span className="hidden sm:inline">AsistWord · PTAP</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProjects}
            className="hidden sm:inline-flex items-center gap-1.5 truncate max-w-[200px] rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">{project.name}</span>
          </button>

          {!isOnline && (
            <span
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-amber-700 shrink-0"
              title="Sin conexión"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sin conexión</span>
            </span>
          )}
        </div>

        {/* Center Mode Switcher */}
        <nav
          data-tour="ptap-view-switcher"
          className="hidden md:flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
        >
          {[
            {id: 'editor', label: 'Por secciones', icon: Edit3},
            {id: 'split', label: 'Dividido A4', icon: SplitSquareHorizontal},
            {id: 'preview', label: 'Vista A4', icon: Eye},
            {id: 'referencias', label: 'Citas APA', icon: BookOpen},
            {
              id: 'auditoria',
              label: errorCount > 0 ? `Revisión (${errorCount})` : 'Revisión PTAP',
              icon: ShieldCheck,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id as PtapViewMode)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-semibold transition ${
                  active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportJson}
            title="Descargar respaldo JSON"
            className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            .json
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#C9DCEC] bg-[#EAF1F7] px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-[#355A7D] hover:bg-[#DFECF6] transition-colors"
            title="Abrir guía interactiva"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Guía interactiva</span>
            <span className="sm:hidden">Guía</span>
          </button>

          <div data-tour="ptap-export-actions" className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void handleExportDocx()}
              disabled={isExportingDocx}
              className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#527DA3] px-2 sm:px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E] disabled:opacity-60"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isExportingDocx ? 'Generando...' : 'Exportar .docx'}</span>
              <span className="sm:hidden">{isExportingDocx ? '...' : '.docx'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isExportingPdf ? 'Generando...' : 'PDF'}</span>
              <span className="sm:hidden">{isExportingPdf ? '...' : 'PDF'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Mode Bar */}
      <div className="no-print shrink-0 flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2.5 py-1.5 md:hidden">
        {(
          [
            ['editor', 'Secciones'],
            ['preview', 'Vista A4'],
            ['referencias', 'Citas APA'],
            ['auditoria', errorCount > 0 ? `Revisión (${errorCount})` : 'Revisión'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setViewMode(id)}
            className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-semibold ${
              viewMode === id ? 'bg-[#527DA3] text-white' : 'text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenProjects}
          className="whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium text-slate-600"
        >
          Proyectos
        </button>
        <button
          type="button"
          onClick={onExportJson}
          className="whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium text-slate-600"
        >
          .json
        </button>
      </div>

      {/* Main Layout */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (viewMode === 'editor' || viewMode === 'split') && (
          <>
            <div
              className="no-print fixed inset-0 top-14 z-20 bg-slate-900/30 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <aside
              data-tour="ptap-sidebar-nav"
              className="no-print fixed inset-y-14 left-0 z-30 w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-3 space-y-1 shadow-xl md:static md:h-full md:shadow-none"
            >
              <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Estructura Oficial PTAP
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Cerrar índice PTAP"
                  className="md:hidden rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {PTAP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      if (viewMode === 'split') {
                        setSplitScrollTrigger((n) => n + 1);
                      }
                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition ${
                      isActive
                        ? 'bg-[#527DA3] font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono-num text-[11px] opacity-75">{item.num}.</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}

              <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">Formato PTAP 2026</div>
                <div>Papel A4 · Márgenes 2,54 cm</div>
                <div>Arial 12 pt · Interlineado 1,5</div>
                <div>Sangría 1,27 cm · Justificado</div>
              </div>
            </aside>
          </>
        )}

        {/* Content Viewport */}
        <main className="flex min-w-0 flex-1 overflow-hidden">
          {viewMode === 'editor' && (
            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              <div className="mx-auto max-w-4xl">{renderSectionEditor()}</div>
            </div>
          )}

          {viewMode === 'split' && (
            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
              <div data-tour="ptap-editor-pane" className="overflow-y-auto border-r border-slate-200 p-3 sm:p-5">
                {renderSectionEditor()}
              </div>
              <div data-tour="ptap-preview-pane" className="hidden lg:flex flex-col overflow-hidden bg-slate-200/70">
                <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-4 py-2 text-xs text-slate-700">
                  <span className="font-semibold flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    Vista previa A4 en vivo (clic en cualquier sección para editar)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold"
                    >
                      -
                    </button>
                    <span className="font-mono-num w-11 text-center">{Math.round(previewZoom * 100)}%</span>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.min(1.1, Number((z + 0.1).toFixed(2))))}
                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto px-4">
                  <PtapPreview
                    project={project}
                    ptap={ptap}
                    zoom={previewZoom}
                    activeSection={activeTab}
                    autoScrollToSection
                    scrollTrigger={splitScrollTrigger}
                    onSelectSection={(sec) => setActiveTab(sec as PtapSectionTab)}
                  />
                </div>
              </div>
            </div>
          )}

          {viewMode === 'preview' && (
            <div className="flex flex-1 flex-col overflow-hidden bg-slate-200/70">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-3 sm:px-4 py-2 text-xs text-slate-700">
                <span className="font-semibold text-[11px] sm:text-xs">Vista previa PTAP en hojas A4</span>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(getFitZoom())}
                    className="sm:hidden rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#527DA3]"
                  >
                    Ajustar
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.max(0.35, Number((z - 0.08).toFixed(2))))}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold"
                  >
                    -
                  </button>
                  <span className="font-mono-num w-10 sm:w-11 text-center">{Math.round(previewZoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((z) => Math.min(1.2, Number((z + 0.08).toFixed(2))))}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto px-2 sm:px-4">
                <PtapPreview
                  project={project}
                  ptap={ptap}
                  zoom={previewZoom}
                  onSelectSection={(sec) => {
                    setActiveTab(sec as PtapSectionTab);
                    setViewMode(typeof window !== 'undefined' && window.innerWidth < 768 ? 'editor' : 'split');
                  }}
                />
              </div>
            </div>
          )}

          {viewMode === 'referencias' && (
            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              <div className="mx-auto max-w-4xl">{renderReferencesPanel()}</div>
            </div>
          )}

          {viewMode === 'auditoria' && (
            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              <div className="mx-auto max-w-4xl">{renderAuditPanel()}</div>
            </div>
          )}
        </main>
      </div>

      <ExportProgressModal
        isOpen={exportModal.isOpen}
        status={exportModal.status}
        fileType={exportModal.fileType}
        scopeLabel="PTAP"
        errorMessage={exportModal.errorMessage}
        onClose={() => setExportModal((prev) => ({...prev, isOpen: false}))}
      />
    </div>
  );
};
