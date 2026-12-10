import {TapProject} from '../types/tap';
import {CHAPTER_BODY_KEYS, createBlankTapProject, formatProjectDisplayName} from '../data/tapTemplate';
import {createDefaultPtapData} from '../data/ptapTemplate';

const DB_NAME = 'tap_craft_iestpffaa_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_META = 'meta';
const ACTIVE_PROJECT_META_KEY = 'active_project_id';

function normalizeProjectSections(sections: Partial<TapProject['sections']> | undefined): TapProject['sections'] {
  const base = {} as TapProject['sections'];
  for (const key of CHAPTER_BODY_KEYS) {
    base[key] = typeof sections?.[key] === 'string' ? sections[key]! : '';
  }
  return base;
}

function normalizePtapProject(p: TapProject): TapProject {
  const inferredType: 'tap' | 'ptap' =
    p.projectType === 'ptap' || Boolean(p.ptap) ? 'ptap' : 'tap';
  const normalized: TapProject = {
    ...p,
    projectType: inferredType,
    sections: normalizeProjectSections(p.sections),
    customSections: Array.isArray(p.customSections) ? p.customSections : [],
    antecedents: Array.isArray(p.antecedents) ? p.antecedents : [],
    figures: Array.isArray(p.figures) ? p.figures : [],
    tables: Array.isArray(p.tables) ? p.tables : [],
    references: Array.isArray(p.references) ? p.references : [],
    appendices: Array.isArray(p.appendices) ? p.appendices : [],
  };
  if (inferredType === 'ptap') {
    const defaults = createDefaultPtapData();
    const rawPtap = p.ptap;
    normalized.ptap = rawPtap
      ? {
          ...defaults,
          ...rawPtap,
          cronograma: {
            ...defaults.cronograma,
            ...(rawPtap.cronograma || {}),
            rows: Array.isArray(rawPtap.cronograma?.rows)
              ? rawPtap.cronograma.rows
              : defaults.cronograma.rows,
            semesterLabels:
              Array.isArray(rawPtap.cronograma?.semesterLabels) &&
              rawPtap.cronograma.semesterLabels.length === 3
                ? rawPtap.cronograma.semesterLabels
                : defaults.cronograma.semesterLabels,
          },
          presupuesto: {
            ...defaults.presupuesto,
            ...(rawPtap.presupuesto || {}),
            materiales: Array.isArray(rawPtap.presupuesto?.materiales)
              ? rawPtap.presupuesto.materiales
              : defaults.presupuesto.materiales,
            servicios: Array.isArray(rawPtap.presupuesto?.servicios)
              ? rawPtap.presupuesto.servicios
              : defaults.presupuesto.servicios,
          },
          anexos: {
            ...defaults.anexos,
            ...(rawPtap.anexos || {}),
          },
        }
      : defaults;
  }

  const rawName = (normalized.name || '').trim();
  const isLegacyPlaceholder =
    !rawName ||
    /^(Mi PTAP|Mi TAP|TAP Modelo IESTPFFAA 2026|Nuevo Proyecto TAP|PTAP\s+\d|TAP\s+\d)/i.test(rawName);
  if (isLegacyPlaceholder) {
    const titleForName =
      inferredType === 'ptap' ? normalized.ptap?.title : normalized.cover.title;
    normalized.name = formatProjectDisplayName(inferredType, titleForName);
  }

  return normalized;
}

function openTapDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        const projectStore = db.createObjectStore(STORE_PROJECTS, {keyPath: 'id'});
        projectStore.createIndex('updatedAt', 'updatedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, {keyPath: 'key'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir IndexedDB'));
  });
}

export async function listTapProjects(): Promise<TapProject[]> {
  const db = await openTapDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const store = tx.objectStore(STORE_PROJECTS);
    const req = store.getAll();
    req.onsuccess = () => {
      const rawItems = (req.result as TapProject[]) || [];
      const items = rawItems.map((p) => normalizePtapProject(p));
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveTapProject(project: TapProject): Promise<TapProject> {
  const updated: TapProject = {
    ...project,
    updatedAt: Date.now(),
  };
  const db = await openTapDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put(updated);
    tx.oncomplete = () => resolve(updated);
    tx.onerror = () => reject(tx.error ?? new Error('Error al guardar proyecto en IndexedDB'));
  });
}

export async function deleteTapProject(projectId: string): Promise<void> {
  const db = await openTapDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(projectId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getActiveProjectId(): Promise<string | null> {
  const db = await openTapDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(ACTIVE_PROJECT_META_KEY);
    req.onsuccess = () => {
      const row = req.result as {key: string; value: string} | undefined;
      resolve(row?.value ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function setActiveProjectId(projectId: string): Promise<void> {
  const db = await openTapDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({key: ACTIVE_PROJECT_META_KEY, value: projectId});
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function bootstrapTapWorkspace(): Promise<{
  projects: TapProject[];
  activeProject: TapProject;
}> {
  let projects = await listTapProjects();
  if (projects.length === 0) {
    const initial = createBlankTapProject();
    await saveTapProject(initial);
    await setActiveProjectId(initial.id);
    projects = [initial];
    return {projects, activeProject: initial};
  }
  const activeId = await getActiveProjectId();
  const activeProject = projects.find((p) => p.id === activeId) ?? projects[0];
  if (activeProject.id !== activeId) {
    await setActiveProjectId(activeProject.id);
  }
  return {projects, activeProject};
}

export function exportProjectAsJson(project: TapProject): string {
  return JSON.stringify(
    {
      schema: 'tap-craft-iestpffaa-2026-v1',
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2
  );
}

export function parseImportedProjectJson(rawJson: string): TapProject {
  const parsed = JSON.parse(rawJson);
  const candidate = parsed?.project ?? parsed;
  if (!candidate || (!candidate.ptap && (!candidate.cover || !candidate.sections || !candidate.preliminaries))) {
    throw new Error('El archivo JSON no corresponde a un respaldo válido de AsistWord.');
  }
  const now = Date.now();
  const isPtap = candidate.projectType === 'ptap' || Boolean(candidate.ptap);
  const base = createBlankTapProject();
  const rawTitle = isPtap
    ? candidate.ptap?.title || candidate.name
    : candidate.cover?.title || candidate.name;
  const displayName = candidate.name
    ? formatProjectDisplayName(isPtap ? 'ptap' : 'tap', `${candidate.name} (Respaldo)`)
    : formatProjectDisplayName(isPtap ? 'ptap' : 'tap', `${rawTitle || 'Importado'} (Respaldo)`);
  return normalizePtapProject({
    ...base,
    ...candidate,
    id: `${isPtap ? 'ptap' : 'tap'}_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: displayName,
    createdAt: now,
    updatedAt: now,
  });
}
