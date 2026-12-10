import React, {useState} from 'react';
import {Check, CheckSquare, Download, FileUp, FolderOpen, Pencil, Plus, Trash2, Upload, X} from 'lucide-react';
import {formatProjectDisplayName} from '../data/tapTemplate';
import {TapProject} from '../types/tap';

interface ProjectManagerModalProps {
  isOpen: boolean;
  editorMode?: 'ptap' | 'tap';
  projects: TapProject[];
  activeProjectId: string;
  onClose: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, isPtap?: boolean) => void;
  onRenameProject: (id: string, nextName: string) => void;
  onDeleteProject: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onOpenPdfImport: () => void;
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  isOpen,
  editorMode,
  projects,
  activeProjectId,
  onClose,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onDeleteProject,
  onExportJson,
  onImportJson,
  onOpenPdfImport,
}) => {
  const [newName, setNewName] = useState('');
  const [importError, setImportError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  if (!isOpen) return null;

  const filteredProjects = projects.filter((p) => {
    const isPtap = p.projectType === 'ptap' || Boolean(p.ptap);
    if (editorMode === 'ptap') return isPtap;
    if (editorMode === 'tap') return !isPtap;
    return true;
  });

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result === 'string') {
          onImportJson(reader.result);
          setImportError('');
          onClose();
        }
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const commitRename = (p: TapProject) => {
    const isPtap = p.projectType === 'ptap' || Boolean(p.ptap);
    const trimmed = editingValue.trim();
    if (trimmed) {
      onRenameProject(p.id, formatProjectDisplayName(isPtap ? 'ptap' : 'tap', trimmed));
    }
    setEditingId(null);
  };

  const handleDeleteWithConfirm = (p: TapProject) => {
    if (
      window.confirm(
        `¿Estás seguro de eliminar el proyecto "${p.name}"? Esta acción borrará permanentemente su borrador de este navegador.`
      )
    ) {
      onDeleteProject(p.id);
    }
  };

  const modeLabel = editorMode === 'ptap' ? 'PTAP' : editorMode === 'tap' ? 'TAP' : 'PTAP o TAP';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {editorMode === 'ptap'
                ? 'Proyectos PTAP guardados (IndexedDB)'
                : editorMode === 'tap'
                ? 'Proyectos TAP guardados (IndexedDB)'
                : 'Proyectos locales (IndexedDB) y Respaldos'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={`Título o nombre del nuevo proyecto ${modeLabel}...`}
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#527DA3] focus:outline-none"
            />
            {editorMode !== 'tap' && (
              <button
                type="button"
                onClick={() => {
                  onCreateProject(newName.trim(), true);
                  setNewName('');
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#5E88AF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4E769B]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo PTAP
              </button>
            )}
            {editorMode !== 'ptap' && (
              <button
                type="button"
                onClick={() => {
                  onCreateProject(newName.trim(), false);
                  setNewName('');
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#527DA3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#446B8E]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo TAP
              </button>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {editorMode === 'ptap'
                ? `Proyectos PTAP en este navegador (${filteredProjects.length})`
                : editorMode === 'tap'
                ? `Proyectos TAP en este navegador (${filteredProjects.length})`
                : `Guardados en este navegador (${filteredProjects.length})`}
            </div>
            <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
              {filteredProjects.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  Aún no tienes otros proyectos {modeLabel} guardados. Crea uno arriba.
                </div>
              ) : (
                filteredProjects.map((p) => {
                  const isActive = p.id === activeProjectId;
                  const isPtap = p.projectType === 'ptap' || Boolean(p.ptap);
                  const isEditing = editingId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 ${
                        isActive ? 'bg-[#527DA3]/5' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 mb-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(p);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#527DA3] focus:outline-none"
                              placeholder="Nombre del proyecto..."
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(p)}
                              className="rounded bg-emerald-700 p-1 text-white hover:bg-emerald-800"
                              title="Guardar nombre"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded border border-slate-300 p-1 text-slate-500 hover:bg-slate-100"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900" title={p.name}>
                              {p.name}
                            </span>
                            {isActive && (
                              <span className="shrink-0 text-[11px] font-semibold text-[#527DA3]">· Activo</span>
                            )}
                          </div>
                        )}
                        <p className="truncate text-xs text-slate-500">
                          {isPtap ? 'PTAP' : 'TAP'} · {isPtap ? p.ptap?.programaEstudios || p.cover.program : p.cover.program} · Actualizado{' '}
                          {new Date(p.updatedAt).toLocaleString('es-PE')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditingValue(p.name.replace(/^(PTAP|TAP)\s*[-—:]\s*/i, ''));
                            }}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Cambiar nombre del proyecto"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProject(p.id);
                              onClose();
                            }}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Abrir
                          </button>
                        )}
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteWithConfirm(p)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Eliminar proyecto"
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

          <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-900">Portabilidad y respaldo JSON offline</div>
            <p className="text-xs text-slate-600">
              Exporta tu proyecto completo (incluyendo imágenes y referencias) a un archivo JSON para trasladarlo a otra
              PC sin internet.
            </p>
            {importError && <p className="text-xs font-medium text-red-700">{importError}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar respaldo (.json)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" />
                Importar respaldo (.json)
                <input type="file" accept=".json,application/json" onChange={handleImport} className="hidden" />
              </label>
              {editorMode !== 'ptap' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPdfImport();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#527DA3]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#527DA3] hover:bg-[#527DA3]/5"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  Importar TAP desde PDF (.pdf)
                </button>
              )}
            </div>
          </div>

          <div className="rounded-md border border-slate-200 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <CheckSquare className="h-4 w-4 text-[#527DA3]" />
              Requisitos oficiales de entrega final (Guía IESTPFFAA, p. 49)
            </div>
            <ul className="space-y-1 text-xs text-slate-600">
              <li>• Reporte oficial de similitud Turnitin ≤ 25 % e índice de contenido IA de 0 %.</li>
              <li>• 2 ejemplares físicos empastados en percalina azul con letras doradas.</li>
              <li>• 1 versión digital en PDF entregada a la Dirección de Investigación e Innovación Tecnológica.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
