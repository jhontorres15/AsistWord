import React, {useEffect, useState} from 'react';
import {
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Info,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {formatProjectDisplayName} from '../data/tapTemplate';
import {TapProject} from '../types/tap';
import {OFFICIAL_IESTPFFAA_LOGO_URL} from './IestpffaaEmblem';
import {PWAInstallButton} from './PWAInstallButton';
import capibaraStickerFooter from '../assets/images/capibara_sticker_footer_1796931492071.jpg';
import capibaraEstrellaGithub from '../assets/images/capibara_estrella_github_1796931956684.jpg';

interface LandingPageProps {
  projects: TapProject[];
  activeProjectId: string;
  isOnline: boolean;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, isPtap?: boolean) => void;
  onRenameProject: (id: string, nextName: string) => void;
  onDeleteProject: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onOpenEditor: () => void;
  onOpenGuide: () => void;
  showToast: (msg: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  projects,
  activeProjectId,
  isOnline,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onExportJson,
  onImportJson,
  onOpenEditor,
  onOpenGuide,
  showToast,
}) => {
  const [importError, setImportError] = useState('');
  const [copiedContact, setCopiedContact] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const {isInstalled} = usePWAInstall();
  const [memoryStats, setMemoryStats] = useState<{
    storageMb: string | null;
    ramMb: string | null;
  }>({storageMb: null, ramMb: null});

  useEffect(() => {
    if (!isInstalled) return;
    let cancelled = false;

    const measureUsage = async () => {
      let storageMb: string | null = null;
      let ramMb: string | null = null;

      try {
        if (navigator.storage?.estimate) {
          const est = await navigator.storage.estimate();
          if (typeof est.usage === 'number') {
            const mb = est.usage / (1024 * 1024);
            storageMb = mb < 0.1 ? `${Math.max(1, Math.round(est.usage / 1024))} KB` : `${mb.toFixed(2)} MB`;
          }
        }
      } catch {
        storageMb = null;
      }

      try {
        const perfMem = (performance as unknown as {memory?: {usedJSHeapSize?: number}}).memory;
        if (typeof perfMem?.usedJSHeapSize === 'number') {
          ramMb = `${(perfMem.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`;
        }
      } catch {
        ramMb = null;
      }

      if (!cancelled) {
        setMemoryStats({storageMb, ramMb});
      }
    };

    void measureUsage();
    return () => {
      cancelled = true;
    };
  }, [isInstalled, projects.length, activeProjectId]);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result === 'string') {
          onImportJson(reader.result);
          setImportError('');
          showToast('Respaldo JSON importado con éxito');
        }
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const copyContactInfo = () => {
    navigator.clipboard.writeText('capitan.zigart@gmail.com / WhatsApp: jhonny_to');
    setCopiedContact(true);
    showToast('Contacto copiado al portapapeles');
    setTimeout(() => setCopiedContact(false), 3000);
  };

  const handleDeleteWithConfirm = (p: TapProject) => {
    if (
      window.confirm(
        `¿Estás seguro de eliminar el proyecto "${p.name}"? Esta acción borrará permanentemente sus borradores de este navegador.`
      )
    ) {
      onDeleteProject(p.id);
      showToast('Proyecto eliminado.');
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col font-sans antialiased">
      {/* Top Header / Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs text-slate-800 shadow-xs border-b border-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:flex-nowrap sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={OFFICIAL_IESTPFFAA_LOGO_URL}
              alt="IESTPFFAA Logo"
              className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 object-contain bg-white rounded p-0.5 border border-slate-200"
            />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate">
                AsistWord
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500">
                Redactor y Formateador Oficial PTAP y TAP
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              {isOnline ? 'Modo Offline y PWA listos' : 'Modo Avión / Sin Red activo'}
            </div>
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C9DCEC] bg-[#EAF1F7] px-2.5 py-1.5 sm:px-3 text-xs font-semibold text-[#355A7D] hover:bg-[#DFECF6] transition-colors"
            >
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Guía interactiva</span>
              <span className="sm:hidden">Guía</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="flex-1 mx-auto max-w-7xl w-full px-3 py-5 sm:px-6 sm:py-8 space-y-7 sm:space-y-10">
        {/* 1. Portada y bienvenida directa */}
        <div className="rounded-2xl bg-[#EDF3F9] text-slate-900 p-5 sm:p-8 md:p-12 shadow-md shadow-slate-200/80 border border-[#D4E2F0] relative overflow-hidden">
          <div className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_top_right,rgba(82,125,163,0.09),transparent_60%)] pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-3 sm:space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Asistente de Redacción PTAP y TAP — AsistWord
            </h2>
            <p className="text-xs sm:text-base text-slate-700 leading-relaxed">
              Automatiza el formato oficial (papel A4, márgenes de 2,54 cm, Arial 12, interlineado 1,5, texto justificado, sangría de 1,27 cm, citas APA y referencias con sangría francesa) y exporta directo a Word{' '}
              <code className="bg-white/90 border border-[#D4E2F0] px-1.5 py-0.5 rounded text-[#355A7D] font-mono text-xs">
                .docx
              </code>{' '}
              y PDF sin pelear con Word.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PWAInstallButton variant="landing" />
            </div>
          </div>
        </div>

        {/* 2. Selección principal: PTAP y TAP */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">Selecciona tu modalidad de proyecto</h3>
              <p className="text-xs text-slate-600">
                Elige entre Perfil de Titulación (PTAP) o Trabajo de Aplicación Profesional (TAP).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* PTAP Card */}
            <div className="group rounded-xl border border-slate-200/90 bg-white p-6 shadow-md shadow-slate-200/80 hover:shadow-lg transition-all flex flex-col justify-between border-l-4 border-l-[#6B93B8]">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-[#EAF1F7] px-2.5 py-1 text-xs font-bold text-[#355A7D] uppercase tracking-wide border border-[#D4E2F0]">
                    Perfil de Titulación
                  </span>
                  <span className="text-xs font-medium text-slate-500">PTAP 2026</span>
                </div>
                <h4 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#446B8E] transition-colors">
                  PTAP — Perfil de Proyecto
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enfocado en armar el perfil oficial de titulación (secciones 1 al 11): título, problema, objetivos, justificación, descripción técnica, cronograma (Tabla Oficial o imagen MS Project), presupuesto, referencias APA y anexos.
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Cronograma interactivo (Tabla IESTPFFAA o MS Project)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Carta de Autorización, Declaración Jurada y exportación .docx</span>
                  </li>
                </ul>
              </div>
              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => {
                    onCreateProject('', true);
                    onOpenEditor();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#5E88AF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4E769B] transition-colors shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Iniciar Nuevo PTAP
                </button>
              </div>
            </div>

            {/* TAP Card */}
            <div className="group rounded-xl border border-slate-200/90 bg-white p-6 shadow-md shadow-slate-200/80 hover:shadow-lg transition-all flex flex-col justify-between border-l-4 border-l-[#527DA3]">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-[#EAF1F7] px-2.5 py-1 text-xs font-bold text-[#355A7D] uppercase tracking-wide border border-[#D4E2F0]">
                    Trabajo Completo
                  </span>
                  <span className="text-xs font-medium text-slate-500">TAP 5 Capítulos</span>
                </div>
                <h4 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#446B8E] transition-colors">
                  TAP — Trabajo de Aplicación Profesional
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Desarrolla el trabajo completo de 5 capítulos con gestión de tablas, figuras, hasta 4 niveles jerárquicos (ej. 3.4.3.6), citas en texto, referencias con sangría francesa y exportación directa .docx.
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>5 Capítulos oficiales + Apéndices y Referencias</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>Paginación romana y arábiga automatizada</span>
                  </li>
                </ul>
              </div>
              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => {
                    onCreateProject('', false);
                    onOpenEditor();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#527DA3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#446B8E] transition-colors shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Iniciar Nuevo TAP (5 Capítulos)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Access to Recent Projects & JSON Backup */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Projects List */}
          <div className="lg:col-span-2 rounded-xl border border-slate-200/90 bg-white p-6 shadow-md shadow-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-[#527DA3]" />
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Borradores Recientes en este Navegador
                </h3>
              </div>
              <span className="text-xs text-slate-500">{projects.length} proyectos guardados</span>
            </div>

            <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto rounded-lg border border-slate-200">
              {projects.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No hay proyectos previos. Crea uno arriba para comenzar.
                </div>
              ) : (
                projects.map((p) => {
                  const isActive = p.id === activeProjectId;
                  const isPtap = p.projectType === 'ptap' || Boolean(p.ptap);
                  const isEditing = editingId === p.id;
                  const saveInlineRename = () => {
                    const trimmed = editingValue.trim();
                    if (trimmed) {
                      onRenameProject(p.id, formatProjectDisplayName(isPtap ? 'ptap' : 'tap', trimmed));
                      showToast('Nombre del proyecto actualizado.');
                    }
                    setEditingId(null);
                  };
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between px-3.5 sm:px-4 py-3 hover:bg-slate-50/80 transition-colors gap-2.5 sm:gap-3"
                    >
                      <div className="min-w-0 flex-1 sm:pr-3">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 mb-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveInlineRename();
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="flex-1 min-w-0 rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#527DA3] focus:outline-none"
                              placeholder="Nombre del proyecto..."
                            />
                            <button
                              type="button"
                              onClick={saveInlineRename}
                              className="rounded bg-emerald-700 p-1.5 text-white hover:bg-emerald-800"
                              title="Guardar nombre"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded border border-slate-300 p-1.5 text-slate-500 hover:bg-slate-100"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-bold text-slate-900" title={p.name}>
                              {p.name}
                            </span>
                            {isActive && (
                              <span className="shrink-0 text-[10px] font-bold text-[#355A7D] bg-[#EAF1F7] px-1.5 py-0.5 rounded border border-[#C9DCEC]">
                                Activo
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-500">
                          {isPtap ? 'Modalidad PTAP' : 'Modalidad TAP'} · Actualizado:{' '}
                          {new Date(p.updatedAt).toLocaleString('es-PE')}
                        </p>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditingValue(p.name.replace(/^(PTAP|TAP)\s*[-—:]\s*/i, ''));
                            }}
                            className="rounded p-1.5 text-slate-400 hover:text-[#446B8E] hover:bg-[#EAF1F7] transition-colors"
                            title="Cambiar nombre del proyecto"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(p.id);
                            onOpenEditor();
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 sm:py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Abrir Editor
                        </button>
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteWithConfirm(p)}
                            className="rounded p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Eliminar modelo"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Backup & Portability Box */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-md shadow-slate-200/80 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Download className="h-4 w-4 text-[#527DA3]" />
                <h3 className="font-display text-sm font-bold text-slate-900">Respaldo y Portabilidad JSON</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Exporta todo tu proyecto (incluyendo textos, custom indices, tablas, referencias e imágenes en Base64) a un archivo{' '}
                <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">.json</code> para llevarlo a otra PC.
              </p>
              {importError && <p className="text-xs font-medium text-red-600">{importError}</p>}
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={onExportJson}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-[#527DA3]" />
                Exportar Respaldo (.json)
              </button>
              <label className="w-full inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <Upload className="h-3.5 w-3.5 text-[#527DA3]" />
                Importar Respaldo (.json)
                <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
              </label>
            </div>
          </div>
        </div>

        {/* 3. Reglas y avisos breves (sin saturar) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200/90 bg-white p-6 space-y-2 shadow-md shadow-slate-200/80">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
              <Info className="h-4 w-4 text-[#527DA3] shrink-0" />
              <span>Qué resuelve y qué no esta herramienta</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong>Resuelve:</strong> Estructura oficial, márgenes, paginación, formato Arial 12, interlineado 1,5, sangría francesa en referencias y exportación limpia a Word{' '}
              <code className="font-mono text-[11px]">.docx</code> y PDF. <br />
              <strong>No resuelve:</strong> El contenido académico, la investigación de campo, la redacción técnica y la aprobación final siguen siendo responsabilidad del estudiante y del asesor/jurado.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-6 space-y-2 shadow-md shadow-slate-200/80">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
              <ShieldCheck className="h-4 w-4 text-[#527DA3] shrink-0" />
              <span>Recordatorio importante de Respaldo</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Los datos se guardan de forma local en la base de datos IndexedDB de tu navegador. Antes de cerrar sesión en equipos compartidos, asegúrate de descargar tu archivo{' '}
              <code className="font-mono text-[11px]">.docx</code> y tu respaldo{' '}
              <code className="font-mono text-[11px]">.json</code> en tu USB o carpeta de documentos.
            </p>
          </div>
        </div>
      </main>

      {/* 4. Footer with Author, Contact, and Humorous Slogan */}
      <footer className="mt-auto bg-[#EDF3F9] text-slate-700 border-t border-[#D4E2F0]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
            <div className="space-y-1">
              <div className="flex items-center justify-center md:justify-start gap-2 text-slate-900 font-display font-bold text-sm">
                <img
                  src={OFFICIAL_IESTPFFAA_LOGO_URL}
                  alt="Logo"
                  className="h-5 w-5 object-contain bg-white rounded border border-slate-300"
                />
                <span>Instituto de Educación Superior Tecnológico Público de las Fuerzas Armadas</span>
              </div>
              <p className="text-xs text-slate-600">
                Desarrollado con dedicación para los estudiantes del programa de{' '}
                <strong className="text-slate-900">Análisis de Sistemas</strong> (Sede Rímac, 2026).
              </p>
            </div>

            <div className="flex flex-col items-center md:items-end gap-2">
              <div className="text-xs text-slate-800 flex items-center gap-2">
                <span>Soporte técnico y consultas:</span>
                <button
                  type="button"
                  onClick={copyContactInfo}
                  className="inline-flex items-center gap-1 rounded bg-white border border-[#C9DCEC] px-2.5 py-1 text-xs font-semibold text-[#355A7D] hover:bg-[#EAF1F7] transition-colors"
                >
                  <Copy className="h-3 w-3" />
                  {copiedContact ? '¡Copiado!' : 'Copiar contacto'}
                </button>
              </div>
              <p className="text-[11px] text-slate-600">Correo: capitan.zigart@gmail.com / WhatsApp: jhonny_to</p>
            </div>
          </div>

          <div className="border-t border-[#D4E2F0] pt-6 flex flex-col lg:flex-row items-center justify-between text-xs text-slate-600 gap-6">
            <div className="flex flex-col items-center lg:items-start gap-1.5">
              <p>© 2026 AsistWord IESTPFFAA. Todos los derechos reservados.</p>
              {isInstalled && (memoryStats.storageMb || memoryStats.ramMb) && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <HardDrive className="h-3.5 w-3.5 text-[#527DA3]" />
                  <span>
                    Memoria usada por la app instalada:{' '}
                    {memoryStats.storageMb ? `${memoryStats.storageMb} en almacenamiento local` : ''}
                    {memoryStats.storageMb && memoryStats.ramMb ? ' · ' : ''}
                    {memoryStats.ramMb ? `${memoryStats.ramMb} en RAM` : ''}
                  </span>
                </p>
              )}
            </div>

            <div className="flex w-full lg:w-auto flex-col sm:flex-row flex-wrap items-center justify-center gap-4 sm:gap-5">
              {/* Segundo capibara pidiendo estrella en GitHub */}
              <div className="flex w-full sm:w-auto items-center justify-center gap-2.5 sm:gap-3">
                <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rotate-2 overflow-hidden rounded-2xl border-2 border-slate-900 bg-amber-50 shadow-[3px_3px_0px_#0f172a] transition-transform hover:rotate-0">
                  <img
                    src={capibaraEstrellaGithub}
                    alt="Capibara invitando a dar estrella en GitHub"
                    className="h-full w-full object-cover select-none"
                  />
                </div>
                <div className="relative flex-1 sm:flex-none max-w-[260px] rounded-2xl border-2 border-slate-900 bg-amber-50 px-3 py-2 sm:px-3.5 shadow-[3px_3px_0px_#0f172a]">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[9px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-slate-900 bg-amber-50"
                  />
                  <p className="text-[11px] font-bold leading-snug text-slate-900">
                    Si te gusta el proyecto, ¡no te olvides de darle una estrella a mi repositorio!
                  </p>
                  <a
                    href="https://github.com/jhontorres15?tab=repositories"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-900 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-900 transition hover:bg-amber-100"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    <span>GitHub: @jhontorres15</span>
                    <ExternalLink className="h-3 w-3 text-slate-500" />
                  </a>
                </div>
              </div>

              {/* Capibara frase oficial */}
              <div className="flex w-full sm:w-auto items-center justify-center gap-2.5 sm:gap-3">
                <div className="relative flex-1 sm:flex-none rounded-2xl border-2 border-slate-900 bg-white px-3 py-2 sm:px-3.5 shadow-[3px_3px_0px_#0f172a]">
                  <p className="font-mono text-[11px] sm:text-xs font-bold tracking-tight text-slate-900 text-center sm:text-left">
                    "Válida hasta que me largue del IESTPFFAA"
                  </p>
                  <span
                    aria-hidden="true"
                    className="absolute -right-[9px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-r-2 border-t-2 border-slate-900 bg-white"
                  />
                </div>
                <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 -rotate-2 overflow-hidden rounded-2xl border-2 border-slate-900 bg-sky-100 shadow-[3px_3px_0px_#0f172a] transition-transform hover:rotate-0">
                  <img
                    src={capibaraStickerFooter}
                    alt="Capibara IESTPFFAA diciendo la frase oficial"
                    className="h-full w-full object-cover select-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
