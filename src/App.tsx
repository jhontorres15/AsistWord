import React, {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bold,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Copy,
  Edit3,
  Eye,
  FileDown,
  FileText,
  FileUp,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Info,
  Italic,
  List,
  ListOrdered,
  MapPin,
  Menu,
  MoveVertical,
  Plus,
  Printer,
  Quote,
  ShieldCheck,
  SplitSquareHorizontal,
  Table as TableIcon,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import {A4Preview} from './components/A4Preview';
import {AddSectionModal} from './components/AddSectionModal';
import {ChartModal} from './components/ChartModal';
import {CitationModal} from './components/CitationModal';
import {CoverEditor} from './components/CoverEditor';
import {ContextMenuState, EditorContextMenu} from './components/EditorContextMenu';
import {
  ExportModalFileType,
  ExportModalStatus,
  ExportProgressModal,
} from './components/ExportProgressModal';
import {FigureModal} from './components/FigureModal';
import {GuideModal} from './components/GuideModal';
import {InteractiveGuideMenu} from './components/InteractiveGuideMenu';
import {InteractiveTourOverlay} from './components/InteractiveTourOverlay';
import {OFFICIAL_IESTPFFAA_LOGO_URL} from './components/IestpffaaEmblem';
import {PdfImportModal} from './components/PdfImportModal';
import {ProjectManagerModal} from './components/ProjectManagerModal';
import {TableModal} from './components/TableModal';
import {LandingPage} from './components/LandingPage';
import {PtapWorkspace} from './components/PtapWorkspace';
import {WordDocumentEditor, WordEditorHandle} from './components/WordDocumentEditor';
import {findTourById, TourActionKey, TourId, TourScope} from './data/interactiveTours';
import {createBlankPtapProject, createDefaultPtapData} from './data/ptapTemplate';
import {
  buildCustomSectionDefinition,
  compareSectionCodes,
  createBlankTapProject,
  formatProjectDisplayName,
  TAP_SECTIONS,
} from './data/tapTemplate';
import {
  bootstrapTapWorkspace,
  deleteTapProject,
  exportProjectAsJson,
  parseImportedProjectJson,
  saveTapProject,
  setActiveProjectId,
} from './db/tapDb';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  ChapterBodyKey,
  SectionNodeId,
  TapAntecedentEntry,
  TapAppendix,
  TapAppendixImage,
  TapCover,
  TapCustomSection,
  TapFigure,
  TapProject,
  TapReference,
  TapTable,
} from './types/tap';
import {formatReferenceRuns, isUnreliableUrl, sortReferencesAlphabetically} from './utils/apaFormatter';
import {exportTapToDocx} from './utils/docxExporter';
import {exportTapToPdf} from './utils/pdfExporter';
import {importTapFromPdfFile} from './utils/pdfTapImporter';
import {exportPtapToDocx} from './utils/ptapDocxExporter';
import {exportPtapToPdf} from './utils/ptapPdfExporter';
import {getAppendixImages, getUnifiedChapterItems, paginateTapDocument} from './utils/tapPaginator';
import {evaluateTapCompliance, findReferenceUsages} from './utils/tapValidator';

type WorkspaceMode = 'word' | 'editor' | 'split' | 'preview' | 'referencias' | 'auditoria';

export default function App() {
  const isOnline = useOnlineStatus();
  const [projects, setProjects] = useState<TapProject[]>([]);
  const [project, setProject] = useState<TapProject | null>(null);
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [activeNode, setActiveNode] = useState<SectionNodeId>('cap1_1_1');
  const getFitMobileZoom = (fallback: number) =>
    typeof window !== 'undefined' && window.innerWidth < 640
      ? Math.max(0.36, Math.min(fallback, Number(((window.innerWidth - 28) / 794).toFixed(2))))
      : fallback;

  const [viewMode, setViewMode] = useState<WorkspaceMode>('word');
  const [previewZoom, setPreviewZoom] = useState<number>(() => getFitMobileZoom(0.72));
  const [wordZoom, setWordZoom] = useState<number>(() => getFitMobileZoom(0.92));
  const [sidebarOpen, setSidebarOpen] = useState(true);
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
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals & Studio UI
  const [citationModalOpen, setCitationModalOpen] = useState(false);
  const [citationModalTab, setCitationModalTab] = useState<'insert' | 'reference'>('insert');
  const [editingReference, setEditingReference] = useState<TapReference | null>(null);
  const [figureModalOpen, setFigureModalOpen] = useState(false);
  const [editingFigure, setEditingFigure] = useState<TapFigure | null>(null);
  const [pastedImageDataUrl, setPastedImageDataUrl] = useState('');
  const [chartModalOpen, setChartModalOpen] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TapTable | null>(null);
  const [addSectionModalOpen, setAddSectionModalOpen] = useState(false);
  const [addSectionChapter, setAddSectionChapter] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [addSectionParentCode, setAddSectionParentCode] = useState<string>('');
  const [editingCustomSection, setEditingCustomSection] = useState<TapCustomSection | null>(null);
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [pdfImportModalOpen, setPdfImportModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [guideMenuOpen, setGuideMenuOpen] = useState(false);
  const [activeTourId, setActiveTourId] = useState<TourId | null>(null);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [ptapTourActionSignal, setPtapTourActionSignal] = useState<{
    key: TourActionKey;
    nonce: number;
  } | null>(null);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [modalTargetSectionId, setModalTargetSectionId] = useState<string>('cap3_3_4');
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  // Inline local helper states
  const [keywordInput, setKeywordInput] = useState('');
  const [antForm, setAntForm] = useState({author: '', year: '2020', countryOrCity: '', institution: '', title: ''});

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const wordEditorRef = useRef<WordEditorHandle | null>(null);
  const splitPreviewRef = useRef<HTMLDivElement | null>(null);
  const saveTimeoutRef = useRef<number | null>(null);
  const ptapCitationInsertRef = useRef<((snippet: string) => void) | null>(null);
  const [splitScrollTrigger, setSplitScrollTrigger] = useState(0);
  const [wordFormatState, setWordFormatState] = useState<{bold: boolean; italic: boolean}>({
    bold: false,
    italic: false,
  });
  const [collapsedSidebarGroups, setCollapsedSidebarGroups] = useState<Record<string, boolean>>({});
  const [collapsedSidebarParents, setCollapsedSidebarParents] = useState<Record<string, boolean>>({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const jumpToWordTarget = (sectionId: string, elementSelector?: string, toastLabel?: string) => {
    setActiveNode(sectionId as SectionNodeId);
    setViewMode('word');
    window.setTimeout(() => {
      wordEditorRef.current?.scrollToSection(sectionId, undefined, elementSelector);
    }, 110);
    if (toastLabel) {
      showToast(toastLabel);
    }
  };

  useEffect(() => {
    bootstrapTapWorkspace().then(({projects: list, activeProject}) => {
      setProjects(list);
      setProject(activeProject);
    });
  }, []);

  const updateProject = (updater: (prev: TapProject) => TapProject) => {
    setProject((prev) => {
      if (!prev) return prev;
      const next = {...updater(prev), updatedAt: Date.now()};

      if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = window.setTimeout(() => {
        void saveTapProject(next);
        setProjects((all) => all.map((p) => (p.id === next.id ? next : p)));
      }, 280);
      return next;
    });
  };

  const deferredProject = useDeferredValue(project);
  const isPtapMode = Boolean(
    deferredProject && (deferredProject.projectType === 'ptap' || deferredProject.ptap)
  );

  const paginated = useMemo(() => {
    if (!deferredProject || showLanding || isPtapMode) return null;
    return paginateTapDocument(deferredProject);
  }, [deferredProject, showLanding, isPtapMode]);

  const compliance = useMemo(() => {
    if (!deferredProject || !paginated || showLanding || isPtapMode) return null;
    return evaluateTapCompliance(deferredProject, paginated);
  }, [deferredProject, paginated, showLanding, isPtapMode]);

  const referenceUsages = useMemo(() => {
    if (!deferredProject || !paginated || showLanding || isPtapMode) return {};
    return findReferenceUsages(deferredProject, paginated);
  }, [deferredProject, paginated, showLanding, isPtapMode]);

  const activeCustomSection = useMemo(
    () => project?.customSections?.find((cs) => cs.id === activeNode) || null,
    [project, activeNode]
  );

  const currentSectionDef = useMemo(() => {
    if (activeCustomSection) return buildCustomSectionDefinition(activeCustomSection);
    return TAP_SECTIONS.find((s) => s.id === activeNode) || TAP_SECTIONS[0];
  }, [activeCustomSection, activeNode]);

  const isChapterBodyNode = (id: SectionNodeId): boolean =>
    id.startsWith('cap1_') ||
    id.startsWith('cap2_') ||
    id.startsWith('cap3_') ||
    id.startsWith('cap4_') ||
    id.startsWith('cap5_') ||
    id.startsWith('custom_');

  const getSectionDefById = (id: string) => {
    const customSec = project?.customSections?.find((cs) => cs.id === id);
    if (customSec) return buildCustomSectionDefinition(customSec);
    return TAP_SECTIONS.find((s) => s.id === id) || TAP_SECTIONS[0];
  };

  const getNextFigureNumber = (targetSecId: string, editFig: TapFigure | null): number => {
    if (!project) return 1;
    let ordinal = 1;
    for (const ch of [1, 2, 3, 4, 5] as const) {
      const items = getUnifiedChapterItems(project, ch);
      for (const item of items) {
        const figs = project.figures.filter((f) => f.sectionId === item.id);
        for (const f of figs) {
          if (editFig && f.id === editFig.id) return ordinal;
          ordinal++;
        }
        if (!editFig && item.id === targetSecId) {
          return ordinal;
        }
      }
    }
    return project.figures.length + 1;
  };

  const getNextTableNumber = (targetSecId: string, editTab: TapTable | null): number => {
    if (!project) return 1;
    let ordinal = 1;
    for (const ch of [1, 2, 3, 4, 5] as const) {
      const items = getUnifiedChapterItems(project, ch);
      for (const item of items) {
        const tabs = project.tables.filter((t) => t.sectionId === item.id);
        for (const t of tabs) {
          if (editTab && t.id === editTab.id) return ordinal;
          ordinal++;
        }
        if (!editTab && item.id === targetSecId) {
          return ordinal;
        }
      }
    }
    return project.tables.length + 1;
  };

  const getTextById = (nodeId: string): string => {
    if (!project) return '';
    if (nodeId === 'agradecimientos') return project.preliminaries.agradecimientos;
    if (nodeId === 'resumen') return project.preliminaries.resumen;
    if (nodeId === 'abstract') return project.preliminaries.abstract;
    if (nodeId === 'introduccion') return project.preliminaries.introduccion;
    const customSec = (project.customSections || []).find((cs) => cs.id === nodeId);
    if (customSec) return customSec.content;
    if (isChapterBodyNode(nodeId)) return project.sections[nodeId as ChapterBodyKey] || '';
    return '';
  };

  const setTextById = (nodeId: string, val: string) => {
    if (!project) return;
    if (
      nodeId === 'agradecimientos' ||
      nodeId === 'resumen' ||
      nodeId === 'abstract' ||
      nodeId === 'introduccion'
    ) {
      updateProject((p) => ({
        ...p,
        preliminaries: {...p.preliminaries, [nodeId]: val},
      }));
    } else if ((project.customSections || []).some((cs) => cs.id === nodeId)) {
      updateProject((p) => ({
        ...p,
        customSections: (p.customSections || []).map((cs) => (cs.id === nodeId ? {...cs, content: val} : cs)),
      }));
    } else if (isChapterBodyNode(nodeId)) {
      updateProject((p) => ({
        ...p,
        sections: {...p.sections, [nodeId as ChapterBodyKey]: val},
      }));
    }
  };

  const getActiveTextValue = (): string => getTextById(activeNode);

  const setActiveTextValue = (val: string) => setTextById(activeNode, val);

  const insertAtCursor = (snippet: string) => {
    if (viewMode === 'word') {
      wordEditorRef.current?.insertTextAtCursor(snippet, activeNode);
      return;
    }
    const el = textareaRef.current;
    const current = getActiveTextValue();
    if (!el) {
      setActiveTextValue(current ? `${current}\n${snippet}` : snippet);
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    setActiveTextValue(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const wrapSelection = (prefix: string, suffix = prefix, placeholder = 'texto') => {
    if (viewMode === 'word') {
      if (prefix === '**') wordEditorRef.current?.toggleBold();
      else if (prefix === '*') wordEditorRef.current?.toggleItalic();
      return;
    }
    const el = textareaRef.current;
    const current = getActiveTextValue();
    if (!el) return;
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selected = current.slice(start, end);
    const body = selected || placeholder;
    const replacement = `${prefix}${body}${suffix}`;
    const next = `${current.slice(0, start)}${replacement}${current.slice(end)}`;
    setActiveTextValue(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + body.length);
    });
  };

  const prefixSelectedLines = (kind: 'bullet' | 'number') => {
    if (viewMode === 'word') {
      wordEditorRef.current?.toggleList(kind === 'number');
      return;
    }
    const el = textareaRef.current;
    const current = getActiveTextValue();
    if (!el) return;
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const lineStart = current.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const lineEndRaw = current.indexOf('\n', end);
    const lineEnd = lineEndRaw === -1 ? current.length : lineEndRaw;
    const block = current.slice(lineStart, lineEnd);
    const lines = block ? block.split('\n') : ['Elemento'];
    const formatted = lines
      .map((l, idx) => {
        const clean = l.replace(/^([-•]|\d+[\.\)])\s+/, '');
        return kind === 'bullet' ? `- ${clean || 'Elemento'}` : `${idx + 1}. ${clean || 'Elemento'}`;
      })
      .join('\n');
    const next = `${current.slice(0, lineStart)}${formatted}${current.slice(lineEnd)}`;
    setActiveTextValue(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(lineStart, lineStart + formatted.length);
    });
  };

  const handleWrapLongQuote = () => {
    if (viewMode === 'word') {
      wordEditorRef.current?.insertLongQuote();
      return;
    }
    const el = textareaRef.current;
    const current = getActiveTextValue();
    if (!el) return;
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selected = current.slice(start, end).trim();
    const content =
      selected ||
      'Escribe o pega aquí la cita textual de 40 o más palabras sin comillas, con el punto antes de la referencia (Autor, año, p. X)';
    const snippet = `\n[[cita_larga]]${content}[[/cita_larga]]\n`;
    const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    setActiveTextValue(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleTextareaContextMenu = (e: React.MouseEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    const el = textareaRef.current;
    const hasSelection = Boolean(el && el.selectionEnd > el.selectionStart);
    setModalTargetSectionId(activeNode);
    setContextMenu({x: e.clientX, y: e.clientY, hasSelection});
  };

  const handleClipboardImageDataUrl = (dataUrl: string, targetSecId: string) => {
    const def = getSectionDefById(targetSecId);
    if (!def.allowFiguresAndTables) {
      showToast('Las figuras e imágenes se insertan dentro de los Capítulos I al IV.');
      return;
    }
    setModalTargetSectionId(targetSecId);
    setEditingFigure(null);
    setPastedImageDataUrl(dataUrl);
    setFigureModalOpen(true);
  };

  const handleTextareaPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              handleClipboardImageDataUrl(reader.result, activeNode);
            }
          };
          reader.readAsDataURL(file);
          return;
        }
      }
    }
  };

  const handleCopySelection = async () => {
    if (viewMode === 'word') {
      const ok = await wordEditorRef.current?.copySelection();
      if (ok) showToast('Texto copiado al portapapeles.');
      else showToast('Usa Ctrl+C para copiar la selección.');
      return;
    }
    const el = textareaRef.current;
    if (!el) return;
    const selected = el.value.slice(el.selectionStart, el.selectionEnd);
    if (!selected) return;
    try {
      await navigator.clipboard?.writeText(selected);
      showToast('Texto copiado al portapapeles.');
    } catch {
      showToast('Usa Ctrl+C para copiar la selección.');
    }
  };

  const handlePasteTextFromClipboard = async () => {
    try {
      const text = await navigator.clipboard?.readText();
      if (text) {
        if (viewMode === 'word') {
          wordEditorRef.current?.pasteText(text);
        } else {
          insertAtCursor(text);
        }
      }
    } catch {
      showToast('Usa Ctrl+V directamente en el editor para pegar texto o imágenes.');
    }
  };

  const handleExportDocx = async () => {
    if (!project) return;
    setIsExportingDocx(true);
    setExportModal({isOpen: true, status: 'loading', fileType: 'docx'});
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      const freshPaginated = paginated || paginateTapDocument(project);
      await exportTapToDocx(project, freshPaginated);
      setExportModal({isOpen: true, status: 'success', fileType: 'docx'});
      showToast('Archivo .docx generado en formato oficial A4 IESTPFFAA.');
    } catch (err) {
      setExportModal({
        isOpen: true,
        status: 'error',
        fileType: 'docx',
        errorMessage: err instanceof Error ? err.message : undefined,
      });
      showToast('Ocurrió un error al generar el archivo .docx.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportPdf = async () => {
    if (!project) return;
    setIsExportingPdf(true);
    setExportModal({isOpen: true, status: 'loading', fileType: 'pdf'});
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      const freshPaginated = paginated || paginateTapDocument(project);
      await exportTapToPdf(project, freshPaginated);
      setExportModal({isOpen: true, status: 'success', fileType: 'pdf'});
      showToast('Archivo .pdf generado en formato oficial A4 IESTPFFAA.');
    } catch (err) {
      setExportModal({
        isOpen: true,
        status: 'error',
        fileType: 'pdf',
        errorMessage: err instanceof Error ? err.message : undefined,
      });
      showToast('Ocurrió un error al generar el archivo .pdf.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportJson = () => {
    if (!project) return;
    const json = exportProjectAsJson(project);
    const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(project.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 80)) || 'TAP_Respaldo'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo .json descargado.');
  };

  const handleImportJson = async (raw: string) => {
    try {
      const imported = parseImportedProjectJson(raw);
      await saveTapProject(imported);
      await setActiveProjectId(imported.id);
      setProjects((prev) => [imported, ...prev]);
      setProject(imported);
      setActiveNode('caratula');
      setSidebarOpen(true);
      setShowLanding(false);
      showToast('Respaldo JSON importado y activo.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al importar JSON.');
    }
  };

  const handleImportPdfProject = async (imported: TapProject) => {
    await saveTapProject(imported);
    await setActiveProjectId(imported.id);
    setProjects((prev) => [imported, ...prev]);
    setProject(imported);
    setActiveNode('caratula');
    setSidebarOpen(true);
    setViewMode('word');
    showToast('TAP importado desde PDF con formato IESTPFFAA 2026.');
  };

  const handleSelectProject = async (id: string) => {
    const found = projects.find((p) => p.id === id);
    if (!found) return;
    await setActiveProjectId(id);
    setProject(found);
    setActiveNode('caratula');
    setSidebarOpen(true);
    setShowLanding(false);
  };

  const handleCreateProject = async (name: string, isPtap?: boolean) => {
    const fresh = isPtap ? createBlankPtapProject(name) : createBlankTapProject(name);
    await saveTapProject(fresh);
    await setActiveProjectId(fresh.id);
    setProjects((prev) => [fresh, ...prev]);
    setProject(fresh);
    setActiveNode('caratula');
    setSidebarOpen(true);
    setShowLanding(false);
    showToast(isPtap ? 'Nuevo proyecto PTAP creado.' : 'Nuevo proyecto TAP creado.');
  };

  const handleRenameProject = async (id: string, nextName: string) => {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const updated: TapProject = {
      ...target,
      name: nextName,
      updatedAt: Date.now(),
    };
    await saveTapProject(updated);
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
    if (project?.id === id) {
      setProject(updated);
    }
  };

  const handleCoverChange = (cover: TapCover) => {
    updateProject((p) => {
      const titleChanged = cover.title !== p.cover.title;
      return {
        ...p,
        name: titleChanged ? formatProjectDisplayName('tap', cover.title) : p.name,
        cover,
      };
    });
  };

  const handleDeleteProject = async (id: string) => {
    await deleteTapProject(id);
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (project?.id === id && remaining[0]) {
      await setActiveProjectId(remaining[0].id);
      setProject(remaining[0]);
    }
  };

  const activeTour = useMemo(
    () => (activeTourId ? findTourById(activeTourId) ?? null : null),
    [activeTourId]
  );

  const closeTourModals = () => {
    setTableModalOpen(false);
    setFigureModalOpen(false);
    setChartModalOpen(false);
    setCitationModalOpen(false);
    setAddSectionModalOpen(false);
    ptapCitationInsertRef.current = null;
  };

  const applyTourAction = async (tourId: TourId, nextIndex: number) => {
    const tour = findTourById(tourId);
    const step = tour?.steps[nextIndex];
    if (!tour || !step) return;

    // Ensure matching workspace (TAP vs PTAP) and exit landing if active
    const currentlyPtap = Boolean(project && (project.projectType === 'ptap' || Boolean(project.ptap)));
    if (tour.scope === 'ptap' && !currentlyPtap) {
      const existingPtap = projects.find((p) => p.projectType === 'ptap' || Boolean(p.ptap));
      if (existingPtap) {
        await handleSelectProject(existingPtap.id);
      } else {
        await handleCreateProject('', true);
      }
    } else if (tour.scope === 'tap' && (currentlyPtap || !project)) {
      const existingTap = projects.find((p) => p.projectType !== 'ptap' && !p.ptap);
      if (existingTap) {
        await handleSelectProject(existingTap.id);
      } else {
        await handleCreateProject('', false);
      }
    } else if (showLanding) {
      setShowLanding(false);
    }

    switch (step.actionKey) {
      case 'tap:mode-word':
        closeTourModals();
        setSidebarOpen(true);
        setViewMode('word');
        break;
      case 'tap:mode-split':
        closeTourModals();
        setSidebarOpen(true);
        setViewMode('split');
        setActiveNode('cap1_1_1');
        setSplitScrollTrigger((n) => n + 1);
        break;
      case 'tap:editor-caratula':
        closeTourModals();
        setViewMode('editor');
        setActiveNode('caratula');
        setModalTargetSectionId('caratula');
        break;
      case 'tap:editor-cap1':
        closeTourModals();
        setSidebarOpen(true);
        setViewMode('editor');
        setActiveNode('cap1_1_1');
        break;
      case 'tap:editor-cap2':
        closeTourModals();
        setViewMode('editor');
        setActiveNode('cap2_2_2');
        setModalTargetSectionId('cap2_2_2');
        break;
      case 'tap:open-citation-insert-modal':
        setViewMode('editor');
        setActiveNode('cap2_2_2');
        setModalTargetSectionId('cap2_2_2');
        setEditingReference(null);
        setCitationModalTab('insert');
        setTableModalOpen(false);
        setFigureModalOpen(false);
        setChartModalOpen(false);
        setAddSectionModalOpen(false);
        setCitationModalOpen(true);
        break;
      case 'tap:editor-cap4':
        closeTourModals();
        setViewMode('editor');
        setActiveNode('cap4_4_1');
        setModalTargetSectionId('cap4_4_1');
        break;
      case 'tap:open-table-modal':
        setViewMode('editor');
        setActiveNode('cap4_4_1');
        setModalTargetSectionId('cap4_4_1');
        setEditingTable(null);
        setFigureModalOpen(false);
        setChartModalOpen(false);
        setCitationModalOpen(false);
        setAddSectionModalOpen(false);
        setTableModalOpen(true);
        break;
      case 'tap:open-chart-modal':
        setViewMode('editor');
        setActiveNode('cap4_4_1');
        setModalTargetSectionId('cap4_4_1');
        setTableModalOpen(false);
        setFigureModalOpen(false);
        setCitationModalOpen(false);
        setAddSectionModalOpen(false);
        setChartModalOpen(true);
        break;
      case 'tap:editor-cap3':
        closeTourModals();
        setViewMode('editor');
        setActiveNode('cap3_3_4');
        setModalTargetSectionId('cap3_3_4');
        break;
      case 'tap:open-figure-modal':
        setViewMode('editor');
        setActiveNode('cap3_3_4');
        setModalTargetSectionId('cap3_3_4');
        setEditingFigure(null);
        setPastedImageDataUrl('');
        setTableModalOpen(false);
        setChartModalOpen(false);
        setCitationModalOpen(false);
        setAddSectionModalOpen(false);
        setFigureModalOpen(true);
        break;
      case 'tap:tab-referencias':
        closeTourModals();
        setViewMode('referencias');
        break;
      case 'tap:open-citation-ref-modal':
        setViewMode('referencias');
        setEditingReference(null);
        setCitationModalTab('reference');
        setTableModalOpen(false);
        setFigureModalOpen(false);
        setChartModalOpen(false);
        setAddSectionModalOpen(false);
        setCitationModalOpen(true);
        break;
      case 'tap:open-sidebar-editor':
        closeTourModals();
        setSidebarOpen(true);
        setViewMode('editor');
        setActiveNode('cap2_2_2');
        break;
      case 'tap:open-add-section-modal':
        setSidebarOpen(true);
        setViewMode('editor');
        setEditingCustomSection(null);
        setAddSectionChapter(2);
        setAddSectionParentCode('');
        setTableModalOpen(false);
        setFigureModalOpen(false);
        setChartModalOpen(false);
        setCitationModalOpen(false);
        setAddSectionModalOpen(true);
        break;
      case 'tap:editor-apendices':
        closeTourModals();
        setSidebarOpen(true);
        setViewMode('editor');
        setActiveNode('apendices');
        break;
      case 'tap:tab-auditoria':
        closeTourModals();
        setViewMode('auditoria');
        break;
      case 'tap:tab-word':
        closeTourModals();
        setViewMode('word');
        break;
      case 'tap:close-modals':
        closeTourModals();
        break;
      case 'ptap:mode-split':
      case 'ptap:split-datos':
      case 'ptap:split-cronograma':
      case 'ptap:tab-datos':
      case 'ptap:tab-objetivos':
      case 'ptap:tab-tecnica':
      case 'ptap:tab-cronograma':
      case 'ptap:tab-presupuesto':
      case 'ptap:tab-referencias':
      case 'ptap:tab-anexos':
      case 'ptap:tab-auditoria':
      case 'ptap:sidebar-problema':
        closeTourModals();
        setPtapTourActionSignal({key: step.actionKey, nonce: Date.now()});
        break;
      case 'ptap:open-citation-insert-modal':
        setPtapTourActionSignal({key: 'ptap:open-citation-insert-modal', nonce: Date.now()});
        ptapCitationInsertRef.current = (snippet: string) => {
          updateProject((p) => {
            if (!p.ptap) return p;
            const cur = p.ptap.planteamientoProblema;
            return {
              ...p,
              ptap: {
                ...p.ptap,
                planteamientoProblema: cur ? `${cur} ${snippet}` : snippet,
              },
            };
          });
          showToast('Cita APA insertada en 5.1 Planteamiento del problema.');
        };
        setEditingReference(null);
        setCitationModalTab('insert');
        setCitationModalOpen(true);
        break;
      case 'ptap:open-citation-ref-modal':
        setPtapTourActionSignal({key: 'ptap:open-citation-ref-modal', nonce: Date.now()});
        ptapCitationInsertRef.current = null;
        setEditingReference(null);
        setCitationModalTab('reference');
        setCitationModalOpen(true);
        break;
      case 'ptap:close-modals':
        closeTourModals();
        break;
      default:
        break;
    }
  };

  const handleStartTour = (tourId: TourId) => {
    setActiveTourId(tourId);
    setTourStepIndex(0);
    void applyTourAction(tourId, 0);
  };

  const handleTourStepChange = (nextIdx: number) => {
    if (!activeTourId) return;
    setTourStepIndex(nextIdx);
    void applyTourAction(activeTourId, nextIdx);
  };

  const handleExitTour = () => {
    setActiveTourId(null);
    setTourStepIndex(0);
    closeTourModals();
  };

  const renderInteractiveGuideSystem = (defaultScope: TourScope, showScopeTabs: boolean) => (
    <>
      {guideMenuOpen && (
        <InteractiveGuideMenu
          isOpen={guideMenuOpen}
          defaultScope={defaultScope}
          showScopeTabs={showScopeTabs}
          onClose={() => setGuideMenuOpen(false)}
          onSelectTour={handleStartTour}
          onOpenWrittenManual={() => setGuideModalOpen(true)}
        />
      )}
      {activeTour && (
        <InteractiveTourOverlay
          tour={activeTour}
          stepIndex={tourStepIndex}
          onStepChange={handleTourStepChange}
          onClose={handleExitTour}
          onBackToMenu={() => {
            handleExitTour();
            setGuideMenuOpen(true);
          }}
        />
      )}
      {guideModalOpen && <GuideModal isOpen={guideModalOpen} onClose={() => setGuideModalOpen(false)} />}
    </>
  );

  if (showLanding && project) {
    const landingDefaultScope: TourScope =
      project.projectType === 'ptap' || Boolean(project.ptap) ? 'ptap' : 'tap';
    return (
      <>
        <LandingPage
          projects={projects}
          activeProjectId={project.id}
          isOnline={isOnline}
          onSelectProject={handleSelectProject}
          onCreateProject={handleCreateProject}
          onRenameProject={(id, nextName) => void handleRenameProject(id, nextName)}
          onExportJson={() => {
            if (!project) return;
            const jsonStr = exportProjectAsJson(project);
            const blob = new Blob([jsonStr], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${project.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 80)}_respaldo.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Respaldo JSON exportado con éxito');
          }}
          onImportJson={handleImportJson}
          onDeleteProject={handleDeleteProject}
          onOpenEditor={() => {
            setSidebarOpen(true);
            setShowLanding(false);
          }}
          onOpenGuide={() => setGuideMenuOpen(true)}
          showToast={showToast}
        />
        {renderInteractiveGuideSystem(landingDefaultScope, true)}
        {toastMsg && (
          <div className="fixed bottom-4 right-4 z-50 rounded-md bg-slate-800 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Cargando espacio de trabajo local...
      </div>
    );
  }

  if (project.projectType === 'ptap' || Boolean(project.ptap)) {
    const ptapSortedRefs = sortReferencesAlphabetically(project.references || []);
    return (
      <>
        <PtapWorkspace
          project={project}
          isOnline={isOnline}
          updateProject={updateProject}
          onBackToLanding={() => {
            handleExitTour();
            setShowLanding(true);
          }}
          onOpenProjects={() => setProjectsModalOpen(true)}
          onOpenGuide={() => setGuideMenuOpen(true)}
          onExportJson={handleExportJson}
          onOpenCitationModal={({tab, editingRef, onInsert}) => {
            ptapCitationInsertRef.current = onInsert || null;
            setEditingReference(editingRef ?? null);
            setCitationModalTab(tab);
            setCitationModalOpen(true);
          }}
          tourActionSignal={ptapTourActionSignal}
          showToast={showToast}
        />

        {toastMsg && (
          <div className="no-print fixed bottom-4 right-4 z-50 rounded-md bg-slate-800 px-4 py-2 text-xs font-medium text-white shadow-lg">
            {toastMsg}
          </div>
        )}

        {citationModalOpen && (
          <CitationModal
            isOpen={citationModalOpen}
            references={ptapSortedRefs}
            initialTab={citationModalTab}
            editingReference={editingReference}
            canInsertToEditor={Boolean(ptapCitationInsertRef.current)}
            onClose={() => {
              setCitationModalOpen(false);
              ptapCitationInsertRef.current = null;
            }}
            onSaveReference={(ref) => {
              updateProject((p) => {
                const exists = p.references.some((r) => r.id === ref.id);
                return {
                  ...p,
                  references: exists
                    ? p.references.map((r) => (r.id === ref.id ? ref : r))
                    : [...p.references, ref],
                };
              });
              showToast('Referencia guardada en formato APA 7.');
            }}
            onInsertCitation={(snippet) => {
              ptapCitationInsertRef.current?.(snippet);
              setCitationModalOpen(false);
              ptapCitationInsertRef.current = null;
            }}
          />
        )}

        {projectsModalOpen && (
          <ProjectManagerModal
            isOpen={projectsModalOpen}
            editorMode="ptap"
            projects={projects}
            activeProjectId={project.id}
            onClose={() => setProjectsModalOpen(false)}
            onSelectProject={handleSelectProject}
            onCreateProject={handleCreateProject}
            onRenameProject={(id, nextName) => void handleRenameProject(id, nextName)}
            onDeleteProject={handleDeleteProject}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onOpenPdfImport={() => setPdfImportModalOpen(true)}
          />
        )}

        {pdfImportModalOpen && (
          <PdfImportModal
            isOpen={pdfImportModalOpen}
            onClose={() => setPdfImportModalOpen(false)}
            onImportProject={(imported) => void handleImportPdfProject(imported)}
          />
        )}

        {renderInteractiveGuideSystem('ptap', false)}
      </>
    );
  }

  if (!paginated || !compliance) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Preparando vista del documento TAP...
      </div>
    );
  }

  const {issues, metrics} = compliance;
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const issuesByNode = issues.reduce<Record<string, number>>((acc, item) => {
    acc[item.targetNode] = (acc[item.targetNode] || 0) + (item.severity === 'info' ? 0 : 1);
    return acc;
  }, {});

  const sortedReferences = sortReferencesAlphabetically(project.references);
  const sectionFigures = isChapterBodyNode(activeNode)
    ? project.figures.filter((f) => f.sectionId === activeNode)
    : [];
  const sectionTables = isChapterBodyNode(activeNode)
    ? project.tables.filter((t) => t.sectionId === activeNode)
    : [];

  const allBodyTextForAppendix = [
    project.preliminaries.resumen,
    project.preliminaries.introduccion,
    ...Object.values(project.sections),
    ...(project.customSections || []).map((cs) => cs.content),
  ].join('\n');

  const canInsertTextHere =
    activeNode === 'agradecimientos' ||
    activeNode === 'resumen' ||
    activeNode === 'abstract' ||
    activeNode === 'introduccion' ||
    isChapterBodyNode(activeNode);

  const sectionGroups = [
    'Preliminares',
    'Capítulo I',
    'Capítulo II',
    'Capítulo III',
    'Capítulo IV',
    'Capítulo V',
    'Cierre',
  ] as const;

  const renderSectionEditor = () => {
    if (activeNode === 'caratula') {
      return (
        <CoverEditor
          cover={project.cover}
          onChange={handleCoverChange}
        />
      );
    }

    if (activeNode === 'indices') {
      return (
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Índice general (generado automáticamente)
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  La numeración inicia desde la Carátula (i–ii ocultos), se visualiza en romanos minúscula desde
                  Agradecimientos hasta Introducción (iii, iv, v...) y continúa en orden correlativo en arábigos desde
                  el Capítulo I.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingCustomSection(null);
                  setAddSectionChapter(2);
                  setAddSectionParentCode('');
                  setAddSectionModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Agregar sección al índice
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100 text-sm">
              {paginated.tocEntries.map((entry, idx) => (
                <div
                  key={idx}
                  className="flex items-baseline justify-between py-1.5"
                  style={{paddingLeft: entry.level === 1 ? 0 : entry.level === 2 ? 16 : 32}}
                >
                  <span className="text-slate-800">
                    {entry.label}
                  </span>
                  <span className="font-mono-num text-xs text-slate-600">{entry.page}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Índice de tablas ({paginated.tableIndexEntries.length})
              </h3>
              {paginated.tableIndexEntries.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">Aún no has insertado tablas APA en los capítulos.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {paginated.tableIndexEntries.map((t, i) => (
                    <div key={t.id || i} className="flex items-start justify-between gap-2.5 py-2 text-slate-700">
                      <span className="min-w-0 flex-1 leading-relaxed">{t.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          jumpToWordTarget(
                            t.sectionId,
                            `[data-table-id="${t.id}"]`,
                            `Ubicando tabla en Pág. ${t.page}`
                          )
                        }
                        title={`Ir a la página ${t.page}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[#527DA3]/25 bg-[#527DA3]/5 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#527DA3] transition hover:bg-[#527DA3] hover:text-white"
                      >
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>Ver pág. {t.page}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Índice de figuras ({paginated.figureIndexEntries.length})
              </h3>
              {paginated.figureIndexEntries.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">Aún no has insertado figuras en los capítulos.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {paginated.figureIndexEntries.map((f, i) => (
                    <div key={f.id || i} className="flex items-start justify-between gap-2.5 py-2 text-slate-700">
                      <span className="min-w-0 flex-1 leading-relaxed">{f.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          jumpToWordTarget(
                            f.sectionId,
                            `[data-figure-id="${f.id}"]`,
                            `Ubicando figura en Pág. ${f.page}`
                          )
                        }
                        title={`Ir a la página ${f.page}`}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[#527DA3]/25 bg-[#527DA3]/5 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#527DA3] transition hover:bg-[#527DA3] hover:text-white"
                      >
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>Ver pág. {f.page}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (activeNode === 'referencias') {
      return renderReferencesView();
    }

    if (activeNode === 'apendices') {
      const nextLetter = String.fromCharCode(65 + project.appendices.length);
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Apéndices ({project.appendices.length})
              </h3>
              <p className="text-xs text-slate-500">
                Cada apéndice se ubica en una página nueva tras Referencias y debe mencionarse dentro del cuerpo.
              </p>
            </div>
            <button
              type="button"
              data-tour="btn-add-appendix"
              onClick={() =>
                updateProject((p) => ({
                  ...p,
                  appendices: [
                    ...p.appendices,
                    {
                      id: `app_${Date.now()}`,
                      letter: nextLetter,
                      title: `Instrumento o plano complementario ${nextLetter}`,
                      content: 'Descripción del anexo técnico adjunto.',
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar Apéndice {nextLetter}
            </button>
          </div>

          <div data-tour="appendix-list" className="space-y-4">
          {project.appendices.map((app: TapAppendix) => {
            const isMentioned = new RegExp(`ap[eé]ndice\\s+${app.letter}\\b`, 'i').test(allBodyTextForAppendix);
            const appImages = getAppendixImages(app);
            return (
              <div key={app.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-sm font-bold text-[#527DA3]">Apéndice {app.letter}</span>
                    {isMentioned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Citado en el texto
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                        <AlertCircle className="h-3.5 w-3.5" /> Sin mención en capítulos
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`(Ver apéndice ${app.letter})`);
                        showToast(`Copiado: (Ver apéndice ${app.letter})`);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3 w-3" />
                      (Ver apéndice {app.letter})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProject((p) => ({
                          ...p,
                          appendices: p.appendices
                            .filter((a) => a.id !== app.id)
                            .map((a, idx) => ({...a, letter: String.fromCharCode(65 + idx)})),
                        }))
                      }
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Eliminar apéndice"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Título del apéndice</label>
                  <input
                    type="text"
                    value={app.title}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        appendices: p.appendices.map((a) => (a.id === app.id ? {...a, title: e.target.value} : a)),
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Contenido / Descripción</label>
                  <textarea
                    rows={4}
                    value={app.content}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        appendices: p.appendices.map((a) => (a.id === app.id ? {...a, content: e.target.value} : a)),
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
                  />
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Láminas / imágenes del apéndice ({appImages.length})
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" />
                      Adjuntar lámina(s) o fotos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length === 0) return;
                          Promise.all(
                            files.map(
                              (file, idx) =>
                                new Promise<TapAppendixImage | null>((resolve) => {
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    if (typeof reader.result === 'string') {
                                      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
                                      resolve({
                                        id: `app_img_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
                                        dataUrl: reader.result,
                                        caption: baseName || undefined,
                                      });
                                    } else {
                                      resolve(null);
                                    }
                                  };
                                  reader.onerror = () => resolve(null);
                                  reader.readAsDataURL(file);
                                })
                            )
                          ).then((loaded) => {
                            const valid = loaded.filter((x): x is TapAppendixImage => x !== null);
                            if (valid.length === 0) return;
                            updateProject((p) => ({
                              ...p,
                              appendices: p.appendices.map((a) => {
                                if (a.id !== app.id) return a;
                                const nextImages = [...getAppendixImages(a), ...valid];
                                return {
                                  ...a,
                                  images: nextImages,
                                  imageDataUrl: nextImages[0]?.dataUrl,
                                };
                              }),
                            }));
                            showToast(
                              `${valid.length} lámina${valid.length === 1 ? '' : 's'} agregada${valid.length === 1 ? '' : 's'} al Apéndice ${app.letter}.`
                            );
                          });
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {appImages.length > 0 && (
                    <div className="space-y-2.5">
                      {appImages.map((img, imgIdx) => (
                        <div
                          key={img.id}
                          className="flex flex-col gap-2.5 rounded-md border border-slate-200 bg-slate-50/70 p-2.5 sm:flex-row sm:items-center"
                        >
                          <img
                            src={img.dataUrl}
                            alt={img.caption || `${app.title} - Lámina ${imgIdx + 1}`}
                            className="h-20 w-28 shrink-0 rounded border border-slate-200 bg-white object-contain p-0.5"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Lámina {imgIdx + 1}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={imgIdx === 0}
                                  onClick={() =>
                                    updateProject((p) => ({
                                      ...p,
                                      appendices: p.appendices.map((a) => {
                                        if (a.id !== app.id) return a;
                                        const list = [...getAppendixImages(a)];
                                        if (imgIdx <= 0) return a;
                                        [list[imgIdx - 1], list[imgIdx]] = [list[imgIdx], list[imgIdx - 1]];
                                        return {...a, images: list, imageDataUrl: list[0]?.dataUrl};
                                      }),
                                    }))
                                  }
                                  className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-800 disabled:opacity-30"
                                  title="Subir lámina"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={imgIdx === appImages.length - 1}
                                  onClick={() =>
                                    updateProject((p) => ({
                                      ...p,
                                      appendices: p.appendices.map((a) => {
                                        if (a.id !== app.id) return a;
                                        const list = [...getAppendixImages(a)];
                                        if (imgIdx >= list.length - 1) return a;
                                        [list[imgIdx + 1], list[imgIdx]] = [list[imgIdx], list[imgIdx + 1]];
                                        return {...a, images: list, imageDataUrl: list[0]?.dataUrl};
                                      }),
                                    }))
                                  }
                                  className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-800 disabled:opacity-30"
                                  title="Bajar lámina"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateProject((p) => ({
                                      ...p,
                                      appendices: p.appendices.map((a) => {
                                        if (a.id !== app.id) return a;
                                        const list = getAppendixImages(a).filter((item) => item.id !== img.id);
                                        return {...a, images: list, imageDataUrl: list[0]?.dataUrl};
                                      }),
                                    }))
                                  }
                                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                  title="Eliminar lámina"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              value={img.caption || ''}
                              placeholder="Título o pie de lámina (opcional)"
                              onChange={(e) => {
                                const val = e.target.value;
                                updateProject((p) => ({
                                  ...p,
                                  appendices: p.appendices.map((a) => {
                                    if (a.id !== app.id) return a;
                                    const list = getAppendixImages(a).map((item) =>
                                      item.id === img.id ? {...item, caption: val} : item
                                    );
                                    return {...a, images: list, imageDataUrl: list[0]?.dataUrl};
                                  }),
                                }));
                              }}
                              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-[#527DA3] focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      );
    }

    // Standard prose & structured section editor
    const textValue = getActiveTextValue();
    const wordCount = textValue.trim() ? textValue.trim().split(/\s+/).length : 0;

    return (
      <div className="space-y-4">
        {/* Special helper for Antecedentes (2.1.1 / 2.1.2) */}
        {(activeNode === 'cap2_2_1_1' || activeNode === 'cap2_2_1_2') && (
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-700">
                Registro de Antecedentes {activeNode === 'cap2_2_1_1' ? 'Internacionales' : 'Nacionales'} (mín. 2)
              </h3>
              <span className="font-mono-num text-xs font-semibold text-[#527DA3]">
                {
                  project.antecedents.filter(
                    (a) => a.scope === (activeNode === 'cap2_2_1_1' ? 'internacional' : 'nacional')
                  ).length
                }{' '}
                / 2 registrados
              </span>
            </div>

            <div className="space-y-1.5">
              {project.antecedents
                .filter((a) => a.scope === (activeNode === 'cap2_2_1_1' ? 'internacional' : 'nacional'))
                .map((ant) => {
                  const tapYear = parseInt(project.cover.year, 10) || 2026;
                  const antYear = parseInt(ant.year, 10);
                  const passes5Yr = !Number.isNaN(antYear) && tapYear - antYear >= 5;
                  return (
                    <div
                      key={ant.id}
                      className="flex items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">
                          {ant.author} ({ant.year})
                        </span>{' '}
                        · <span className="text-slate-600">{ant.countryOrCity}</span> ·{' '}
                        <span className={passes5Yr ? 'text-emerald-700' : 'text-amber-700'}>
                          {passes5Yr ? '≥5 años OK' : 'Antigüedad <5 años'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateProject((p) => ({
                            ...p,
                            antecedents: p.antecedents.filter((x) => x.id !== ant.id),
                          }))
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <input
                type="text"
                placeholder="Autor(es)"
                value={antForm.author}
                onChange={(e) => setAntForm((f) => ({...f, author: e.target.value}))}
                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Año"
                value={antForm.year}
                onChange={(e) => setAntForm((f) => ({...f, year: e.target.value}))}
                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
              />
              <input
                type="text"
                placeholder="País / Ciudad"
                value={antForm.countryOrCity}
                onChange={(e) => setAntForm((f) => ({...f, countryOrCity: e.target.value}))}
                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Institución / Título breve"
                value={antForm.title}
                onChange={(e) => setAntForm((f) => ({...f, title: e.target.value}))}
                className="col-span-2 rounded border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-1 focus:border-[#527DA3] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!antForm.author.trim() || !antForm.year.trim()) return;
                  const entry: TapAntecedentEntry = {
                    id: `ant_${Date.now()}`,
                    scope: activeNode === 'cap2_2_1_1' ? 'internacional' : 'nacional',
                    author: antForm.author.trim(),
                    year: antForm.year.trim(),
                    countryOrCity: antForm.countryOrCity.trim() || 'Por definir',
                    institution: antForm.institution.trim(),
                    title: antForm.title.trim() || 'Estudio técnico aplicado',
                  };
                  updateProject((p) => ({...p, antecedents: [...p.antecedents, entry]}));
                  insertAtCursor(
                    `\n${entry.author} (${entry.year}) realizó en ${entry.countryOrCity} una investigación titulada "${entry.title}", con el objetivo de [describir objetivo en pasado]. Aplicó una metodología [tipo/instrumento], obteniendo como resultados [datos cuantitativos], concluyendo que [conclusión principal].`
                  );
                  setAntForm({author: '', year: '2020', countryOrCity: '', institution: '', title: ''});
                }}
                className="inline-flex items-center justify-center gap-1 rounded bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                <Plus className="h-3.5 w-3.5" /> Añadir e insertar
              </button>
            </div>
          </div>
        )}

        {/* Special parity indicator for 1.3.2 & 5.1 */}
        {(activeNode === 'cap1_1_3_2' || activeNode === 'cap5_5_1') && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs">
            <span className="text-slate-700">
              Correspondencia 1:1 Objetivos específicos ↔ Conclusiones:
            </span>
            <span
              className={`font-mono-num font-semibold ${
                metrics.specificObjectivesCount === metrics.conclusionsCount ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {metrics.specificObjectivesCount} objetivos específicos · {metrics.conclusionsCount} conclusiones
            </span>
          </div>
        )}

        {/* Word-style Toolbar & Textarea */}
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div
            data-tour="editor-toolbar-format"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center rounded border border-slate-300 bg-white">
                <button
                  type="button"
                  title="Negrita (**texto**)"
                  onClick={() => wrapSelection('**', '**', 'texto en negrita')}
                  className="px-2 py-1 text-slate-700 hover:bg-slate-100"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Cursiva (*texto*)"
                  onClick={() => wrapSelection('*', '*', 'texto en cursiva')}
                  className="border-l border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Lista con viñetas"
                  onClick={() => prefixSelectedLines('bullet')}
                  className="border-l border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Lista numerada"
                  onClick={() => prefixSelectedLines('number')}
                  className="border-l border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                data-tour="btn-cita-apa"
                onClick={() => {
                  setEditingReference(null);
                  setCitationModalTab('insert');
                  setCitationModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded border border-[#527DA3]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#527DA3] hover:bg-[#527DA3]/5"
              >
                <Quote className="h-3.5 w-3.5" />
                Cita APA
              </button>

              <button
                type="button"
                onClick={handleWrapLongQuote}
                className="whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Cita larga
              </button>

              <button
                type="button"
                title="Insertar espacio en blanco entre párrafos o formatos"
                onClick={() => insertAtCursor('\n[[espacio]]\n')}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <MoveVertical className="h-3.5 w-3.5" />
                Espacio
              </button>

              {isChapterBodyNode(activeNode) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const baseCode = currentSectionDef.code || '';
                      if (baseCode) {
                        const existingH3 = (textValue.match(/^###\s+/gm) || []).length;
                        const prefix = `${baseCode}.`;
                        const childCustom = (project.customSections || []).filter((cs) =>
                          cs.code.trim().startsWith(prefix)
                        ).length;
                        insertAtCursor(`\n### ${baseCode}.${existingH3 + childCustom + 1}. Subtítulo\n`);
                      } else {
                        insertAtCursor('\n### Subtítulo nivel 3\n');
                      }
                    }}
                    className="whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Nivel 3
                  </button>
                  <button
                    type="button"
                    onClick={() => insertAtCursor('\n#### Subtítulo nivel 4. ')}
                    className="whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Nivel 4
                  </button>
                  {currentSectionDef.allowFiguresAndTables && (
                    <>
                      <button
                        type="button"
                        data-tour="btn-grafico-apa"
                        onClick={() => setChartModalOpen(true)}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#527DA3] hover:bg-slate-100"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        Gráfico APA
                      </button>
                      <button
                        type="button"
                        data-tour="btn-figura-apa"
                        onClick={() => {
                          setEditingFigure(null);
                          setPastedImageDataUrl('');
                          setFigureModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Figura
                      </button>
                      <button
                        type="button"
                        data-tour="btn-tabla-apa"
                        onClick={() => {
                          setEditingTable(null);
                          setTableModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <TableIcon className="h-3.5 w-3.5" />
                        Tabla APA
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
            <span className="font-mono-num text-xs text-slate-500">{wordCount} palabras</span>
          </div>

          <textarea
            ref={textareaRef}
            data-tour="editor-textarea"
            rows={17}
            value={textValue}
            onChange={(e) => setActiveTextValue(e.target.value)}
            onContextMenu={handleTextareaContextMenu}
            onPaste={handleTextareaPaste}
            placeholder="Redacta aquí como en Word. Haz clic derecho en cualquier punto para insertar citas APA, listas, gráficos o tablas, o presiona Ctrl+V con una captura copiada para insertarla como Figura APA."
            className="w-full resize-y border-0 p-5 text-[15px] leading-relaxed text-slate-900 focus:outline-none"
          />

          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-1.5 text-[11px] text-slate-500">
            Atajo inteligente: <strong>clic derecho</strong> en el cursor para agregar citas APA (y guardarlas en Referencias
            al instante) · <strong>Ctrl+V</strong> pega imágenes directamente como Figura APA.
          </div>
        </div>

        {/* Palabras clave manager on Resumen */}
        {activeNode === 'resumen' && (
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Palabras clave (3 a 5 términos en minúsculas)
              </span>
              <span className="font-mono-num text-xs text-slate-500">
                {project.preliminaries.palabrasClave.length} / 5
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {project.preliminaries.palabrasClave.map((kw, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-800"
                >
                  {kw}
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((p) => ({
                        ...p,
                        preliminaries: {
                          ...p.preliminaries,
                          palabrasClave: p.preliminaries.palabrasClave.filter((_, i) => i !== idx),
                        },
                      }))
                    }
                    className="text-slate-400 hover:text-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value.toLowerCase())}
                placeholder="Nueva palabra clave en minúscula..."
                className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs focus:border-[#527DA3] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = keywordInput.trim().toLowerCase();
                  if (!clean || project.preliminaries.palabrasClave.length >= 5) return;
                  updateProject((p) => ({
                    ...p,
                    preliminaries: {
                      ...p.preliminaries,
                      palabrasClave: [...p.preliminaries.palabrasClave, clean],
                    },
                  }));
                  setKeywordInput('');
                }}
                className="rounded-md bg-[#527DA3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                Agregar
              </button>
            </div>
          </div>
        )}

        {/* Attached Figures & Tables in this section */}
        {(sectionFigures.length > 0 || sectionTables.length > 0) && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sectionFigures.map((fig) => {
              const figNum = getNextFigureNumber(activeNode, fig);
              const figPage = paginated.figurePageMap[fig.id];
              return (
                <div key={fig.id} className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#527DA3]">
                        <span>Figura {figNum}</span>
                        {figPage && (
                          <button
                            type="button"
                            onClick={() =>
                              jumpToWordTarget(
                                activeNode,
                                `[data-figure-id="${fig.id}"]`,
                                `Ubicando Figura ${figNum} en Pág. ${figPage}`
                              )
                            }
                            title={`Ir a la página ${figPage}`}
                            className="inline-flex items-center gap-1 rounded border border-[#527DA3]/25 bg-[#527DA3]/5 px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#527DA3] transition hover:bg-[#527DA3] hover:text-white"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>Ver pág. {figPage}</span>
                          </button>
                        )}
                      </div>
                      <div className="text-xs italic text-slate-800">{fig.title}</div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFigure(fig);
                          setFigureModalOpen(true);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProject((p) => ({...p, figures: p.figures.filter((x) => x.id !== fig.id)}))
                        }
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {fig.imageDataUrl && (
                    <img
                      src={fig.imageDataUrl}
                      alt={fig.title}
                      className="h-28 w-full rounded border border-slate-100 object-contain bg-slate-50"
                    />
                  )}
                  <p className="text-[11px] text-slate-500">Fuente: {fig.sourceUrl}</p>
                </div>
              );
            })}

            {sectionTables.map((tab) => {
              const tabNum = getNextTableNumber(activeNode, tab);
              const tabPage = paginated.tablePageMap[tab.id];
              return (
                <div key={tab.id} className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#527DA3]">
                        <span>Tabla {tabNum}</span>
                        {tabPage && (
                          <button
                            type="button"
                            onClick={() =>
                              jumpToWordTarget(
                                activeNode,
                                `[data-table-id="${tab.id}"]`,
                                `Ubicando Tabla ${tabNum} en Pág. ${tabPage}`
                              )
                            }
                            title={`Ir a la página ${tabPage}`}
                            className="inline-flex items-center gap-1 rounded border border-[#527DA3]/25 bg-[#527DA3]/5 px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#527DA3] transition hover:bg-[#527DA3] hover:text-white"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>Ver pág. {tabPage}</span>
                          </button>
                        )}
                      </div>
                      <div className="text-xs italic text-slate-800">{tab.title}</div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTable(tab);
                          setTableModalOpen(true);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProject((p) => ({...p, tables: p.tables.filter((x) => x.id !== tab.id)}))
                        }
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {tab.headers.length} columnas · {tab.rows.length} filas
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderReferencesView = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Referencias Bibliográficas APA 7 ({sortedReferences.length})
          </h2>
          <p className="text-xs text-slate-500">
            Orden alfabético automático, sangría francesa de 1,27 cm y validación cruzada con las citas del texto.
          </p>
        </div>
        <button
          type="button"
          data-tour="btn-nueva-fuente"
          onClick={() => {
            setEditingReference(null);
            setCitationModalTab('reference');
            setCitationModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#527DA3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#446B8E]"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva fuente APA 7
        </button>
      </div>

      {sortedReferences.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No hay referencias registradas todavía. Agrega libros, artículos científicos, tesis o normativas técnicas.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {sortedReferences.map((ref) => {
            const runs = formatReferenceRuns(ref);
            const badUrl = isUnreliableUrl(ref.doiOrUrl) || /wikipedia/i.test(ref.title);
            const uncited = issues.some((i) => i.id === `apa-uncited-ref-${ref.id}`);
            const usage = referenceUsages[ref.id] || {totalCount: 0, locations: []};
            return (
              <div key={ref.id} className="flex items-start justify-between gap-4 p-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm leading-relaxed text-slate-900" style={{paddingLeft: '1.5rem', textIndent: '-1.5rem'}}>
                    {runs.map((r, i) => (
                      <span key={i} className={r.italic ? 'italic' : ''}>
                        {r.text}
                      </span>
                    ))}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="uppercase tracking-wider text-slate-400">{ref.type.replace('_', ' ')}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                        usage.totalCount > 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {usage.totalCount > 0
                        ? `Citada ${usage.totalCount} ${usage.totalCount === 1 ? 'vez' : 'veces'}`
                        : '0 citas registradas'}
                    </span>
                    {badUrl && (
                      <span className="font-semibold text-red-700">· Fuente no permitida (Wikipedia / escolar)</span>
                    )}
                    {uncited && usage.totalCount === 0 && (
                      <span className="font-medium text-amber-700">· No citada en los capítulos</span>
                    )}
                  </div>
                  {usage.locations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11px] font-medium text-slate-500">Ubicación en páginas:</span>
                      {usage.locations.map((loc, locIdx) => (
                        <button
                          key={`${loc.sectionId}-${loc.page}-${locIdx}`}
                          type="button"
                          onClick={() => {
                            setActiveNode(loc.sectionId);
                            setViewMode('word');
                            window.setTimeout(() => {
                              wordEditorRef.current?.scrollToSection(loc.sectionId, loc.snippet);
                            }, 110);
                            showToast(`Ubicando cita en Pág. ${loc.page} (${loc.sectionLabel})`);
                          }}
                          title={`Ir a ${loc.sectionLabel} (Pág. ${loc.page})`}
                          className="inline-flex items-center gap-1 rounded border border-[#527DA3]/25 bg-[#527DA3]/5 px-2 py-0.5 text-[11px] font-medium text-[#527DA3] transition hover:bg-[#527DA3] hover:text-white"
                        >
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>
                            Pág. {loc.page} · {loc.sectionLabel}
                            {loc.count > 1 ? ` (${loc.count})` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReference(ref);
                      setCitationModalTab('reference');
                      setCitationModalOpen(true);
                    }}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Editar fuente"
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
                    title="Eliminar fuente"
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

  const renderAuditView = () => (
    <div data-tour="tap-audit-panel" className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Páginas A4 estimadas</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900">
            {metrics.totalEstimatedPages}
            <span className="text-xs font-normal text-slate-400"> / 50 ref.</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Bases teóricas (2.2)</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900">
            {metrics.basesTeoricasPages}
            <span className="text-xs font-normal text-slate-400"> / 4,0 hojas</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Capítulo III (Desarrollo)</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900">
            {metrics.chapterPages[3]}
            <span className="text-xs font-normal text-slate-400"> / 10 págs.</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Fotos 3.4 Actividades</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900">
            {metrics.chapter3PhotosCount}
            <span className="text-xs font-normal text-slate-400"> / 10 máx.</span>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              Auditoría Normativa IESTPFFAA 2026
            </h2>
            <p className="text-xs text-slate-500">
              {errorCount} errores críticos · {warningCount} observaciones · {metrics.totalWords} palabras totales
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {issues.map((issue) => (
            <div key={issue.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
              <div className="flex items-start gap-3">
                {issue.severity === 'error' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                ) : issue.severity === 'warning' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    <span className="text-slate-400">{issue.category} · </span>
                    {issue.title}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{issue.detail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveNode(issue.targetNode);
                  setViewMode('word');
                  window.setTimeout(() => wordEditorRef.current?.scrollToSection(issue.targetNode), 90);
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Ir <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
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
              if (viewMode !== 'word' && viewMode !== 'editor' && viewMode !== 'split') {
                setViewMode('word');
                setSidebarOpen(true);
              } else {
                setSidebarOpen((v) => !v);
              }
            }}
            className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 shrink-0"
            aria-label={sidebarOpen ? 'Ocultar estructura' : 'Mostrar estructura'}
            title={sidebarOpen ? 'Ocultar índice de estructura' : 'Mostrar índice de estructura'}
            aria-expanded={sidebarOpen}
          >
            <Menu className="h-4 w-4" />
          </button>

            <button
              type="button"
              onClick={() => setShowLanding(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 transition"
              title="Volver a la pantalla de inicio (Landing Page)"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Inicio</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLanding(true)}
              className="flex items-center gap-1.5 sm:gap-2 shrink-0 hover:opacity-85 transition-opacity"
              title="Volver a la página de bienvenida (Landing)"
            >
              <img
                src={project.cover.customLogoDataUrl || OFFICIAL_IESTPFFAA_LOGO_URL}
                alt="Logo IESTPFFAA"
                className="h-7 w-7 sm:h-8 sm:w-8 object-contain select-none"
              />
              <span className="font-display text-xs sm:text-sm font-bold tracking-tight text-[#527DA3] whitespace-nowrap">
                AsistWord
              </span>
            </button>

          <button
            type="button"
            onClick={() => setProjectsModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 truncate max-w-[200px] rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">{project.name}</span>
          </button>

          {!isOnline && (
            <span
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-amber-700 shrink-0"
              title="Sin conexión (modo local)"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sin conexión (modo local)</span>
            </span>
          )}
        </div>

        {/* Center Mode Switcher */}
        <nav
          data-tour="tap-view-switcher"
          className="hidden md:flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5"
        >
          {[
            {id: 'word', label: 'Hoja Word A4', icon: FileText},
            {id: 'editor', label: 'Por secciones', icon: Edit3},
            {id: 'split', label: 'Dividido', icon: SplitSquareHorizontal},
            {id: 'preview', label: 'Vista A4', icon: Eye},
            {id: 'referencias', label: 'Citas APA', icon: BookOpen},
            {
              id: 'auditoria',
              label: errorCount > 0 ? `Auditoría (${errorCount})` : 'Auditoría',
              icon: ShieldCheck,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id as WorkspaceMode)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-semibold transition ${
                  active ? 'bg-white text-[#527DA3] shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
            onClick={() => setPdfImportModalOpen(true)}
            title="Importar TAP existente desde PDF (offline)"
            className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileUp className="h-3.5 w-3.5" />
            Importar PDF
          </button>

          <button
            type="button"
            onClick={() => setGuideMenuOpen(true)}
            title="Abrir guía interactiva"
            className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#C9DCEC] bg-[#EAF1F7] px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-[#355A7D] hover:bg-[#DFECF6] transition-colors"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Guía interactiva</span>
            <span className="sm:hidden">Guía</span>
          </button>

          <div data-tour="tap-word-topbar-export" className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-slate-300 bg-white px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isExportingPdf ? 'Generando...' : 'PDF'}</span>
              <span className="sm:hidden">{isExportingPdf ? '...' : 'PDF'}</span>
            </button>

            <button
              type="button"
              disabled={isExportingDocx}
              onClick={handleExportDocx}
              className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#527DA3] px-2 sm:px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#446B8E] disabled:opacity-50"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isExportingDocx ? 'Generando...' : 'Exportar .docx'}</span>
              <span className="sm:hidden">{isExportingDocx ? '...' : '.docx'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile mode tabs */}
      <div className="no-print shrink-0 flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2.5 py-1.5 md:hidden">
        {(
          [
            ['word', 'Hoja Word'],
            ['editor', 'Secciones'],
            ['preview', 'Vista A4'],
            ['referencias', 'Citas APA'],
            ['auditoria', `Auditoría (${errorCount})`],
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
          onClick={() => setProjectsModalOpen(true)}
          className="whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium text-slate-600"
        >
          Proyectos
        </button>
        <button
          type="button"
          onClick={() => setPdfImportModalOpen(true)}
          className="whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium text-slate-600"
        >
          Importar PDF
        </button>
      </div>

      {/* Main Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden print:overflow-visible">
        {/* Left Navigation Tree (collapsible via top-left hamburger) */}
        {(viewMode === 'word' || viewMode === 'editor' || viewMode === 'split') && sidebarOpen && (
          <>
            <div
              className="no-print fixed inset-0 top-14 z-20 bg-slate-900/30 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <aside
              data-tour="sidebar-nav-tree"
              className="no-print fixed inset-y-14 left-0 z-30 w-68 shrink-0 overflow-y-auto border-r border-slate-200 bg-white shadow-xl md:static md:h-full md:shadow-none"
            >
            <div className="border-b border-slate-100 px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Estructura IESTPFFAA 2026
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-tour="btn-add-section"
                    onClick={() => {
                      setEditingCustomSection(null);
                      setAddSectionChapter(2);
                      setAddSectionParentCode('');
                      setAddSectionModalOpen(true);
                    }}
                    title="Agregar nueva sección al índice"
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#527DA3] hover:bg-slate-100"
                  >
                    <Plus className="h-3 w-3" />
                    Sección
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Cerrar estructura"
                    className="md:hidden rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
                <span className="font-mono-num">{metrics.totalEstimatedPages} págs. A4</span>
                <span className="font-mono-num">{metrics.totalWords} pal.</span>
              </div>
            </div>

            <div className="space-y-3 p-3">
              {sectionGroups.map((groupName) => {
                const builtInItems = TAP_SECTIONS.filter((s) => s.group === groupName).map((s) => ({
                  id: s.id,
                  code: s.code || '',
                  label: s.label,
                  parentHeading: s.parentHeading || '',
                  isCustom: false as const,
                  customRef: null as TapCustomSection | null,
                }));
                const chapterNumMatch =
                  groupName === 'Capítulo I'
                    ? 1
                    : groupName === 'Capítulo II'
                      ? 2
                      : groupName === 'Capítulo III'
                        ? 3
                        : groupName === 'Capítulo IV'
                          ? 4
                          : groupName === 'Capítulo V'
                            ? 5
                            : null;
                const customItems = chapterNumMatch
                  ? (project.customSections || [])
                      .filter((cs) => cs.chapterNumber === chapterNumMatch)
                      .map((cs) => ({
                        id: cs.id,
                        code: cs.code,
                        label: cs.title,
                        parentHeading: '',
                        isCustom: true as const,
                        customRef: cs,
                      }))
                  : [];
                const items = [...builtInItems, ...customItems];
                if (chapterNumMatch) {
                  items.sort((a, b) => compareSectionCodes(a.code || '99', b.code || '99'));
                }

                const isGroupCollapsed = Boolean(collapsedSidebarGroups[groupName]);
                const groupPage = chapterNumMatch ? paginated.sectionPageMap[`cap_${chapterNumMatch}`] : '';

                const parentHeadingByPrefix = new Map<string, string>();
                for (const it of items) {
                  if (it.parentHeading) {
                    const m = it.parentHeading.match(/^(\d+(?:\.\d+)*)\b/);
                    if (m) parentHeadingByPrefix.set(m[1], it.parentHeading);
                  }
                }

                const resolveParentHeading = (it: (typeof items)[number]): string => {
                  if (it.parentHeading) return it.parentHeading;
                  if (!it.code) return '';
                  for (const [prefix, heading] of parentHeadingByPrefix.entries()) {
                    if (it.code.startsWith(`${prefix}.`)) return heading;
                  }
                  return '';
                };

                const renderedParents = new Set<string>();

                return (
                  <div key={groupName}>
                    <div className="flex items-center justify-between gap-1 px-1 pb-1">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedSidebarGroups((prev) => ({
                            ...prev,
                            [groupName]: !prev[groupName],
                          }))
                        }
                        aria-expanded={!isGroupCollapsed}
                        className="flex flex-1 min-w-0 items-center gap-1.5 rounded px-1 py-1 text-left transition hover:bg-slate-100"
                      >
                        {isGroupCollapsed ? (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                        <span className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {groupName}
                        </span>
                        {isGroupCollapsed && groupPage && (
                          <span className="ml-auto font-mono-num text-[10px] text-slate-400">{groupPage}</span>
                        )}
                      </button>
                      {chapterNumMatch && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomSection(null);
                            setAddSectionChapter(chapterNumMatch);
                            setAddSectionParentCode('');
                            setAddSectionModalOpen(true);
                          }}
                          title={`Agregar sección en ${groupName}`}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-[#527DA3]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {!isGroupCollapsed && (
                      <div className="space-y-0.5 pl-1">
                        {items.map((item) => {
                          const pHeading = resolveParentHeading(item);
                          const pKey = pHeading ? `${groupName}__${pHeading}` : '';
                          const showParentHeader = Boolean(pHeading && !renderedParents.has(pKey));
                          if (pHeading) renderedParents.add(pKey);

                          const isHiddenByRealParent = Boolean(
                            item.code &&
                              items.some(
                                (other) =>
                                  other.id !== item.id &&
                                  other.code &&
                                  item.code.startsWith(`${other.code}.`) &&
                                  collapsedSidebarParents[`item_${other.code}`]
                              )
                          );

                          const isParentCollapsed = Boolean(pKey && collapsedSidebarParents[pKey]);
                          const hasRealChildren = Boolean(
                            item.code && items.some((other) => other.id !== item.id && other.code.startsWith(`${item.code}.`))
                          );
                          const hasRealParent = Boolean(
                            item.code &&
                              items.some(
                                (other) => other.id !== item.id && other.code && item.code.startsWith(`${other.code}.`)
                              )
                          );
                          const isRealSelfCollapsed = Boolean(item.code && collapsedSidebarParents[`item_${item.code}`]);

                          const isActive = activeNode === item.id;
                          const count = issuesByNode[item.id] || 0;
                          const secPage = paginated.sectionPageMap[item.id];

                          return (
                            <React.Fragment key={item.id}>
                              {showParentHeader && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedSidebarParents((prev) => ({
                                      ...prev,
                                      [pKey]: !prev[pKey],
                                    }))
                                  }
                                  aria-expanded={!isParentCollapsed}
                                  className="mt-1 flex w-full items-center gap-1 rounded-md px-2 py-1 text-left text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                                >
                                  {isParentCollapsed ? (
                                    <ChevronRight className="h-3 w-3 shrink-0 text-slate-400" />
                                  ) : (
                                    <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                                  )}
                                  <span className="truncate">{pHeading}</span>
                                </button>
                              )}

                              {!isParentCollapsed && !isHiddenByRealParent && (
                                <div
                                  className={`group flex items-center gap-0.5 ${
                                    pHeading ? 'pl-3' : hasRealParent ? (hasRealChildren ? 'pl-3' : 'pl-5') : ''
                                  }`}
                                >
                                  {hasRealChildren && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setCollapsedSidebarParents((prev) => ({
                                          ...prev,
                                          [`item_${item.code}`]: !prev[`item_${item.code}`],
                                        }));
                                      }}
                                      aria-expanded={!isRealSelfCollapsed}
                                      title={isRealSelfCollapsed ? 'Expandir subsecciones' : 'Contraer subsecciones'}
                                      className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                    >
                                      {isRealSelfCollapsed ? (
                                        <ChevronRight className="h-3 w-3" />
                                      ) : (
                                        <ChevronDown className="h-3 w-3" />
                                      )}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveNode(item.id);
                                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                        setSidebarOpen(false);
                                      }
                                      if (viewMode === 'word') {
                                        wordEditorRef.current?.scrollToSection(item.id);
                                      } else if (viewMode === 'split') {
                                        setSplitScrollTrigger((n) => n + 1);
                                      }
                                    }}
                                    className={`flex flex-1 min-w-0 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                                      isActive
                                        ? 'bg-[#527DA3] font-semibold text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    <span className="truncate">
                                      {item.code ? `${item.code} ` : ''}
                                      {item.label}
                                    </span>
                                    <span className="flex shrink-0 items-center gap-1.5">
                                      {count > 0 && (
                                        <span
                                          className={`font-mono-num text-[10px] font-bold ${
                                            isActive ? 'text-amber-300' : 'text-amber-700'
                                          }`}
                                        >
                                          {count}
                                        </span>
                                      )}
                                      {secPage && (
                                        <span
                                          className={`font-mono-num text-[10px] tabular-nums ${
                                            isActive ? 'text-slate-200' : 'text-slate-400'
                                          }`}
                                        >
                                          {secPage}
                                        </span>
                                      )}
                                    </span>
                                  </button>
                                  {item.isCustom && item.customRef && (
                                    <div className="flex shrink-0 items-center opacity-80 group-hover:opacity-100">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingCustomSection(item.customRef);
                                          setAddSectionChapter(item.customRef!.chapterNumber);
                                          setAddSectionParentCode('');
                                          setAddSectionModalOpen(true);
                                        }}
                                        title="Renombrar sección"
                                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                      >
                                        <Edit3 className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const delId = item.id;
                                          updateProject((p) => ({
                                            ...p,
                                            customSections: (p.customSections || []).filter((cs) => cs.id !== delId),
                                            figures: p.figures.filter((f) => f.sectionId !== delId),
                                            tables: p.tables.filter((t) => t.sectionId !== delId),
                                          }));
                                          if (activeNode === delId) setActiveNode('indices');
                                          showToast('Sección personalizada eliminada del índice.');
                                        }}
                                        title="Eliminar sección personalizada"
                                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
          </>
        )}

        {/* Primary Content Area */}
        <main
          className={`no-print flex-1 min-h-0 min-w-0 ${
            viewMode === 'word'
              ? 'flex flex-col overflow-hidden bg-slate-200/80'
              : 'h-full overflow-y-auto p-4 sm:p-6'
          }`}
        >
          {viewMode === 'word' && (
            <div className="flex h-full min-h-0 flex-col overflow-hidden">
              {/* Pinned Word-Style Ribbon Toolbar (stays fixed at the top while scrolling A4 pages) */}
              <div
                data-tour="tap-word-ribbon"
                className="shrink-0 z-20 border-b border-slate-300 bg-white/95 px-2.5 sm:px-4 py-1.5 sm:py-2 backdrop-blur-xs shadow-xs"
              >
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center rounded border border-slate-300 bg-white overflow-hidden">
                      <button
                        type="button"
                        title="Negrita (Ctrl+B)"
                        aria-pressed={wordFormatState.bold}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => wordEditorRef.current?.toggleBold()}
                        className={`px-2.5 py-1 transition ${
                          wordFormatState.bold
                            ? 'bg-[#527DA3] text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Cursiva (Ctrl+I)"
                        aria-pressed={wordFormatState.italic}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => wordEditorRef.current?.toggleItalic()}
                        className={`border-l border-slate-200 px-2.5 py-1 transition ${
                          wordFormatState.italic
                            ? 'bg-[#527DA3] text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Lista con viñetas"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => wordEditorRef.current?.toggleList(false)}
                        className="border-l border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Lista numerada"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => wordEditorRef.current?.toggleList(true)}
                        className="border-l border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100"
                      >
                        <ListOrdered className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="hidden lg:inline text-[11px] text-slate-500">
                      Haz clic en la hoja para escribir · Clic derecho para insertar citas, gráficos, imágenes o tablas
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setWordZoom(getFitMobileZoom(0.92))}
                        className="sm:hidden rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#527DA3]"
                      >
                        Ajustar
                      </button>
                      {[0.75, 0.92, 1].map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => setWordZoom(z)}
                          className={`rounded border px-2 py-0.5 text-[11px] font-mono-num ${
                            wordZoom === z
                              ? 'border-[#527DA3] bg-[#527DA3] text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {Math.round(z * 100)}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Scrollable Direct-on-A4 Word Sheet Workspace */}
              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto px-2 py-4 sm:px-6 sm:py-6">
                <WordDocumentEditor
                  ref={wordEditorRef}
                  project={project}
                  paginated={paginated}
                  activeNode={activeNode}
                  zoom={wordZoom}
                  onSelectNode={(nodeId) => setActiveNode(nodeId)}
                  onUpdateSectionText={(secId, nextVal) => setTextById(secId, nextVal)}
                  onUpdateCoverTitle={(nextTitle) =>
                    updateProject((p) => ({...p, cover: {...p.cover, title: nextTitle}}))
                  }
                  onOpenCoverDrawer={() => setCoverModalOpen(true)}
                  onFormatStateChange={setWordFormatState}
                  onContextMenuRequest={(e, secId, hasSelection) => {
                    e.preventDefault();
                    setActiveNode(secId as SectionNodeId);
                    setModalTargetSectionId(secId);
                    setContextMenu({x: e.clientX, y: e.clientY, hasSelection});
                  }}
                  onClipboardImagePaste={(dataUrl, secId) => handleClipboardImageDataUrl(dataUrl, secId)}
                  onOpenFigureModal={(secId, fig) => {
                    setModalTargetSectionId(secId);
                    setEditingFigure(fig || null);
                    setPastedImageDataUrl('');
                    setFigureModalOpen(true);
                  }}
                  onDeleteFigure={(figId) => {
                    updateProject((p) => ({...p, figures: p.figures.filter((f) => f.id !== figId)}));
                    showToast('Figura eliminada.');
                  }}
                  onOpenChartModal={(secId) => {
                    setModalTargetSectionId(secId);
                    setChartModalOpen(true);
                  }}
                  onOpenTableModal={(secId, tab) => {
                    setModalTargetSectionId(secId);
                    setEditingTable(tab || null);
                    setTableModalOpen(true);
                  }}
                  onUpdateTable={(updatedTab) =>
                    updateProject((p) => ({
                      ...p,
                      tables: p.tables.map((t) => (t.id === updatedTab.id ? updatedTab : t)),
                    }))
                  }
                  onDeleteTable={(tabId) => {
                    updateProject((p) => ({...p, tables: p.tables.filter((t) => t.id !== tabId)}));
                    showToast('Tabla APA eliminada.');
                  }}
                  onOpenAddSection={(ch, parentCode) => {
                    setEditingCustomSection(null);
                    setAddSectionChapter(ch);
                    setAddSectionParentCode(parentCode || '');
                    setAddSectionModalOpen(true);
                  }}
                  onEditCustomSection={(cs) => {
                    setEditingCustomSection(cs);
                    setAddSectionChapter(cs.chapterNumber);
                    setAddSectionParentCode('');
                    setAddSectionModalOpen(true);
                  }}
                  onDeleteCustomSection={(delId) => {
                    updateProject((p) => ({
                      ...p,
                      customSections: (p.customSections || []).filter((cs) => cs.id !== delId),
                      figures: p.figures.filter((f) => f.sectionId !== delId),
                      tables: p.tables.filter((t) => t.sectionId !== delId),
                    }));
                    if (activeNode === delId) setActiveNode('indices');
                    showToast('Sección personalizada eliminada del índice.');
                  }}
                  onOpenAddReference={() => {
                    setEditingReference(null);
                    setCitationModalTab('reference');
                    setCitationModalOpen(true);
                  }}
                  onAddAppendix={() => {
                    const nextLetter = String.fromCharCode(65 + project.appendices.length);
                    updateProject((p) => ({
                      ...p,
                      appendices: [
                        ...p.appendices,
                        {
                          id: `app_${Date.now()}`,
                          letter: nextLetter,
                          title: `Instrumento o plano complementario ${nextLetter}`,
                          content: 'Descripción del anexo técnico adjunto.',
                        },
                      ],
                    }));
                    showToast(`Apéndice ${nextLetter} agregado.`);
                  }}
                  onUpdateAppendix={(updated) =>
                    updateProject((p) => ({
                      ...p,
                      appendices: p.appendices.map((a) => (a.id === updated.id ? updated : a)),
                    }))
                  }
                  onDeleteAppendix={(delId) =>
                    updateProject((p) => ({
                      ...p,
                      appendices: p.appendices
                        .filter((a) => a.id !== delId)
                        .map((a, idx) => ({...a, letter: String.fromCharCode(65 + idx)})),
                    }))
                  }
                />
              </div>
            </div>
          )}

          {viewMode === 'editor' && (
            <div className="mx-auto max-w-4xl space-y-4">
              {/* Concise Rule Header */}
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      {currentSectionDef.chapterTitle || currentSectionDef.group}
                      {currentSectionDef.parentHeading ? ` · ${currentSectionDef.parentHeading}` : ''}
                    </div>
                    <h1 className="font-display text-lg font-bold text-slate-900">
                      {currentSectionDef.code ? `${currentSectionDef.code} ` : ''}
                      {currentSectionDef.label}
                    </h1>
                  </div>
                  <div className="text-xs text-slate-500">Guardado automático en IndexedDB</div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{currentSectionDef.guideRule}</p>
              </div>

              {renderSectionEditor()}
            </div>
          )}

          {viewMode === 'split' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <h1 className="font-display text-base font-bold text-slate-900">
                    {currentSectionDef.code ? `${currentSectionDef.code} ` : ''}
                    {currentSectionDef.label}
                  </h1>
                  <p className="mt-1 text-xs text-slate-600">{currentSectionDef.guideRule}</p>
                </div>
                {renderSectionEditor()}
              </div>
              <div
                data-tour="tap-split-preview"
                className="flex flex-col rounded-lg border border-slate-200 bg-slate-200/70 max-h-[calc(100vh-7rem)] overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-slate-300/80 bg-slate-200/95 px-4 py-2.5 text-xs text-slate-700 shrink-0">
                  <span className="font-semibold">Vista previa A4 en vivo ({paginated.sheets.length} hojas)</span>
                  <div className="flex items-center gap-1">
                    {[0.55, 0.72, 0.9].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setPreviewZoom(z)}
                        className={`rounded px-2 py-0.5 font-mono-num ${
                          previewZoom === z ? 'bg-[#527DA3] text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        {Math.round(z * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
                <div ref={splitPreviewRef} className="flex-1 overflow-y-auto p-4">
                  <A4Preview
                    project={project}
                    paginated={paginated}
                    zoom={previewZoom}
                    highlightTag={activeNode}
                    autoScrollToHighlight
                    scrollTrigger={splitScrollTrigger}
                    scrollContainerRef={splitPreviewRef}
                  />
                </div>
              </div>
            </div>
          )}

          {viewMode === 'preview' && (
            <div className="mx-auto max-w-5xl">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 sm:px-4 py-3">
                <div className="text-xs text-slate-700">
                  <strong>Maquetación A4 IESTPFFAA:</strong> Márgenes 2,54 cm · Arial 12 · Interlineado 1.5 · Preliminares
                  ({metrics.prelimPages} págs. romanas) · Cuerpo ({metrics.bodyPages} págs. arábigas)
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(getFitMobileZoom(0.72))}
                    className="sm:hidden rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#527DA3]"
                  >
                    Ajustar
                  </button>
                  {[0.65, 0.8, 1].map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setPreviewZoom(z)}
                      className={`rounded border px-2.5 py-1 text-xs font-mono-num ${
                        previewZoom === z
                          ? 'border-[#527DA3] bg-[#527DA3] text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {Math.round(z * 100)}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-200/70 p-2.5 sm:p-6">
                <A4Preview project={project} paginated={paginated} zoom={previewZoom} />
              </div>
            </div>
          )}

          {viewMode === 'referencias' && <div className="mx-auto max-w-4xl">{renderReferencesView()}</div>}

          {viewMode === 'auditoria' && <div className="mx-auto max-w-4xl">{renderAuditView()}</div>}
        </main>
      </div>

      {/* Dedicated Print Root always available outside .no-print */}
      <div className="hidden print:block">
        <A4Preview project={project} paginated={paginated} zoom={1} />
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="no-print fixed bottom-4 right-4 z-50 rounded-md border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Floating Word-style Context Menu */}
      {(() => {
        const ctxTarget = viewMode === 'word' ? modalTargetSectionId || activeNode : activeNode;
        const ctxDef = getSectionDefById(ctxTarget);
        return (
          <EditorContextMenu
            position={contextMenu}
            isChapterBody={isChapterBodyNode(ctxTarget)}
            allowFiguresAndTables={Boolean(ctxDef.allowFiguresAndTables)}
            onClose={() => setContextMenu(null)}
            onOpenCitation={() => {
              setEditingReference(null);
              setCitationModalTab('insert');
              setCitationModalOpen(true);
            }}
            onBold={() => wrapSelection('**', '**', 'texto en negrita')}
            onItalic={() => wrapSelection('*', '*', 'texto en cursiva')}
            onBulletList={() => prefixSelectedLines('bullet')}
            onNumberedList={() => prefixSelectedLines('number')}
            onLongQuote={handleWrapLongQuote}
            onHeadingLevel3={() => {
              if (viewMode === 'word') wordEditorRef.current?.insertHeading3();
              else insertAtCursor('\n### Subtítulo nivel 3\n');
            }}
            onHeadingLevel4={() => {
              if (viewMode === 'word') wordEditorRef.current?.insertHeading4();
              else insertAtCursor('\n#### Subtítulo nivel 4. ');
            }}
            onOpenChart={() => {
              setModalTargetSectionId(ctxTarget);
              setChartModalOpen(true);
            }}
            onOpenFigure={() => {
              setModalTargetSectionId(ctxTarget);
              setEditingFigure(null);
              setPastedImageDataUrl('');
              setFigureModalOpen(true);
            }}
            onOpenTable={() => {
              setModalTargetSectionId(ctxTarget);
              setEditingTable(null);
              setTableModalOpen(true);
            }}
            onAddSection={() => {
              setEditingCustomSection(null);
              setAddSectionChapter((ctxDef.chapterNumber as 1 | 2 | 3 | 4 | 5) || 2);
              setAddSectionModalOpen(true);
            }}
            onCopy={() => void handleCopySelection()}
            onPasteText={() => void handlePasteTextFromClipboard()}
          />
        );
      })()}

      {/* Cover Data Modal (opened from Carátula inside Word view) */}
      {coverModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-slate-50 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Configurar Portada Oficial e Insignia IESTPFFAA
              </h3>
              <button
                type="button"
                onClick={() => setCoverModalOpen(false)}
                className="rounded-md bg-[#527DA3] px-3 py-1 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                Listo
              </button>
            </div>
            <div className="p-5">
              <CoverEditor
                cover={project.cover}
                onChange={handleCoverChange}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {citationModalOpen && (
        <CitationModal
          isOpen={citationModalOpen}
          references={sortedReferences}
          initialTab={citationModalTab}
          editingReference={editingReference}
          canInsertToEditor={canInsertTextHere || viewMode === 'word'}
          onClose={() => setCitationModalOpen(false)}
          onSaveReference={(ref) => {
            updateProject((p) => {
              const exists = p.references.some((r) => r.id === ref.id);
              return {
                ...p,
                references: exists
                  ? p.references.map((r) => (r.id === ref.id ? ref : r))
                  : [...p.references, ref],
              };
            });
            showToast('Referencia guardada en formato APA 7.');
          }}
          onInsertCitation={(snippet) => insertAtCursor(snippet)}
        />
      )}

      {(() => {
        const targetSec = viewMode === 'word' ? modalTargetSectionId || activeNode : activeNode;
        if (!isChapterBodyNode(targetSec)) return null;
        return (
          <>
            {figureModalOpen && (
              <FigureModal
                isOpen={figureModalOpen}
                sectionId={targetSec}
                editingFigure={editingFigure}
                initialImageDataUrl={pastedImageDataUrl}
                nextFigureNumber={getNextFigureNumber(targetSec, editingFigure)}
                currentCap3Photos={metrics.chapter3PhotosCount}
                onClose={() => {
                  setFigureModalOpen(false);
                  setPastedImageDataUrl('');
                }}
                onSave={(fig) => {
                  updateProject((p) => {
                    const exists = p.figures.some((f) => f.id === fig.id);
                    return {
                      ...p,
                      figures: exists ? p.figures.map((f) => (f.id === fig.id ? fig : f)) : [...p.figures, fig],
                    };
                  });
                  showToast('Figura APA 7 guardada e indexada automáticamente.');
                }}
                onCreateReference={(ref) => {
                  updateProject((p) => ({
                    ...p,
                    references: [...p.references, ref],
                  }));
                }}
              />
            )}

            {chartModalOpen && (
              <ChartModal
                isOpen={chartModalOpen}
                sectionId={targetSec}
                onClose={() => setChartModalOpen(false)}
                onSave={(fig) => {
                  updateProject((p) => ({
                    ...p,
                    figures: [...p.figures, fig],
                  }));
                  showToast('Gráfico estadístico APA guardado como Figura e indexado.');
                }}
              />
            )}

            {tableModalOpen && (
              <TableModal
                isOpen={tableModalOpen}
                sectionId={targetSec}
                editingTable={editingTable}
                nextTableNumber={getNextTableNumber(targetSec, editingTable)}
                onClose={() => setTableModalOpen(false)}
                onSave={(tab) => {
                  updateProject((p) => {
                    const exists = p.tables.some((t) => t.id === tab.id);
                    return {
                      ...p,
                      tables: exists ? p.tables.map((t) => (t.id === tab.id ? tab : t)) : [...p.tables, tab],
                    };
                  });
                  showToast('Tabla APA guardada e indexada.');
                }}
              />
            )}
          </>
        );
      })()}

      {addSectionModalOpen && (
        <AddSectionModal
          isOpen={addSectionModalOpen}
          initialChapter={addSectionChapter}
          parentCode={addSectionParentCode}
          editingSection={editingCustomSection}
          existingCustomSections={project.customSections || []}
          onClose={() => {
            setAddSectionModalOpen(false);
            setEditingCustomSection(null);
            setAddSectionParentCode('');
          }}
          onSave={(sec) => {
            updateProject((p) => {
              const list = p.customSections || [];
              const exists = list.some((cs) => cs.id === sec.id);
              return {
                ...p,
                customSections: exists ? list.map((cs) => (cs.id === sec.id ? sec : cs)) : [...list, sec],
              };
            });
            setActiveNode(sec.id);
            if (viewMode === 'word') {
              window.setTimeout(() => wordEditorRef.current?.scrollToSection(sec.id), 120);
            } else {
              setViewMode('editor');
            }
            showToast(editingCustomSection ? 'Sección actualizada.' : 'Nueva sección creada en el índice y en la hoja.');
          }}
        />
      )}

      {projectsModalOpen && (
        <ProjectManagerModal
          isOpen={projectsModalOpen}
          editorMode="tap"
          projects={projects}
          activeProjectId={project.id}
          onClose={() => setProjectsModalOpen(false)}
          onSelectProject={handleSelectProject}
          onCreateProject={handleCreateProject}
          onRenameProject={(id, nextName) => void handleRenameProject(id, nextName)}
          onDeleteProject={handleDeleteProject}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onOpenPdfImport={() => setPdfImportModalOpen(true)}
        />
      )}

      {pdfImportModalOpen && (
        <PdfImportModal
          isOpen={pdfImportModalOpen}
          onClose={() => setPdfImportModalOpen(false)}
          onImportProject={(imported) => void handleImportPdfProject(imported)}
        />
      )}

      {renderInteractiveGuideSystem('tap', false)}

      <ExportProgressModal
        isOpen={exportModal.isOpen}
        status={exportModal.status}
        fileType={exportModal.fileType}
        scopeLabel="TAP"
        errorMessage={exportModal.errorMessage}
        onClose={() => setExportModal((prev) => ({...prev, isOpen: false}))}
      />
    </div>
  );
}
