import {CHAPTER_BODY_KEYS, TAP_SECTIONS} from '../data/tapTemplate';
import {TapMetrics, TapProject, ValidationIssue} from '../types/tap';
import {extractReferenceAuthorSurnames, isUnreliableUrl} from './apaFormatter';
import {PaginatedDocumentResult} from './tapPaginator';

function countWords(text = ''): number {
  const clean = (text || '').replace(/\[\[\/?cita_larga\]\]/g, ' ').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

export function countNumberedOrLineItems(text: string): number {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return 0;
  const numbered = lines.filter((l) => /^(\d+[\.\)]|[-•])\s+/.test(l));
  return numbered.length > 0 ? numbered.length : lines.length;
}

export function extractTextCitations(text: string): {raw: string; snippet: string}[] {
  const results: {raw: string; snippet: string}[] = [];
  // Matches parenthetical citations containing a 4-digit year or "s. f."
  const parenRegex = /\(([^()]{2,90}?(?:19\d{2}|20\d{2}|s\.\s*f\.)[^()]{0,30})\)/g;
  let m: RegExpExecArray | null;
  while ((m = parenRegex.exec(text)) !== null) {
    const inside = m[1].trim();
    if (/comunicación personal/i.test(inside)) continue;
    if (/^(p\.|pp\.|ver apéndice|antes|después|\d{4})$/i.test(inside)) continue;
    if (/^\d{4}$/.test(inside)) continue;
    results.push({raw: m[0], snippet: inside});
  }

  // Matches narrative citations: "Apellido (2020)" or "Apellido y Apellido (2020)" or "Apellido et al. (2020)"
  const narrativeRegex = /([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+y\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+|\s+et\s+al\.)?)\s*\((19\d{2}|20\d{2}|s\.\s*f\.)\)/g;
  while ((m = narrativeRegex.exec(text)) !== null) {
    results.push({raw: m[0], snippet: `${m[1]} ${m[2]}`});
  }

  return results;
}

export function evaluateTapCompliance(
  project: TapProject,
  paginated: PaginatedDocumentResult
): {issues: ValidationIssue[]; metrics: TapMetrics} {
  const issues: ValidationIssue[] = [];

  // 1. Carátula checks
  const titleTrimmed = project.cover.title.trim();
  const titleWords = countWords(titleTrimmed);
  if (!titleTrimmed) {
    issues.push({
      id: 'cover-title-empty',
      severity: 'error',
      category: 'Carátula',
      targetNode: 'caratula',
      title: 'Título del TAP vacío',
      detail: 'Ingresa el título oficial del Trabajo de Aplicación Profesional.',
    });
  } else {
    if (titleTrimmed.endsWith('.')) {
      issues.push({
        id: 'cover-title-dot',
        severity: 'error',
        category: 'Carátula',
        targetNode: 'caratula',
        title: 'El título termina en punto final',
        detail: 'La guía IESTPFFAA prohíbe punto final en el título de la carátula (se admiten comas o dos puntos).',
      });
    }
    if (/["“”«»']/.test(titleTrimmed)) {
      issues.push({
        id: 'cover-title-quotes',
        severity: 'error',
        category: 'Carátula',
        targetNode: 'caratula',
        title: 'El título contiene comillas',
        detail: 'Retira las comillas del título en la carátula según las normas del IESTPFFAA.',
      });
    }
    if (titleWords < 12 || titleWords > 24) {
      issues.push({
        id: 'cover-title-length',
        severity: 'warning',
        category: 'Carátula',
        targetNode: 'caratula',
        title: `Extensión del título (${titleWords} palabras)`,
        detail: 'La guía recomienda mantener el título entre 15 y 20 palabras precisas.',
      });
    }
  }

  for (const auth of project.cover.authors) {
    if (auth.apellidos && auth.apellidos !== auth.apellidos.toUpperCase()) {
      issues.push({
        id: `cover-author-case-${auth.id}`,
        severity: 'warning',
        category: 'Carátula',
        targetNode: 'caratula',
        title: 'Apellidos del autor sin mayúsculas',
        detail: `En carátula, "${auth.apellidos}" debe ir en MAYÚSCULAS y negrita.`,
      });
    }
  }

  if (project.cover.advisor.apellidos && project.cover.advisor.apellidos !== project.cover.advisor.apellidos.toUpperCase()) {
    issues.push({
      id: 'cover-advisor-case',
      severity: 'warning',
      category: 'Carátula',
      targetNode: 'caratula',
      title: 'Apellidos del asesor sin mayúsculas',
      detail: 'Los apellidos del asesor deben redactarse en MAYÚSCULAS y negrita.',
    });
  }

  // 2. Preliminares checks
  const agradSheetCount = paginated.sheets.filter((s) => s.sectionTags.includes('agradecimientos')).length;
  if (agradSheetCount > 1) {
    issues.push({
      id: 'prelim-agrad-length',
      severity: 'warning',
      category: 'Preliminares',
      targetNode: 'agradecimientos',
      title: `Agradecimientos excede 1 hoja (${agradSheetCount} págs.)`,
      detail: 'La guía establece un máximo de 1 página para Agradecimientos.',
    });
  }

  const resumenSheetCount = paginated.sheets.filter((s) => s.sectionTags.includes('resumen')).length;
  if (resumenSheetCount < 1 || countWords(project.preliminaries.resumen) < 180) {
    issues.push({
      id: 'prelim-resumen-short',
      severity: 'warning',
      category: 'Preliminares',
      targetNode: 'resumen',
      title: 'Resumen por debajo de 1 hoja completa',
      detail: 'El Resumen debe ocupar mínimo 1 página e incluir contexto, objetivos, metodología, resultados y conclusiones.',
    });
  }

  const kwCount = project.preliminaries.palabrasClave.length;
  if (kwCount < 3 || kwCount > 5) {
    issues.push({
      id: 'prelim-keywords-count',
      severity: 'error',
      category: 'Preliminares',
      targetNode: 'resumen',
      title: `Palabras clave: ${kwCount} registradas`,
      detail: 'Debes registrar entre 3 y 5 palabras clave en minúsculas separadas por coma.',
    });
  }

  if (/\b(figura\s+\d+|tabla\s+\d+|figure\s+\d+|table\s+\d+)\b/i.test(project.preliminaries.abstract)) {
    issues.push({
      id: 'prelim-abstract-media',
      severity: 'error',
      category: 'Preliminares',
      targetNode: 'abstract',
      title: 'Mención de figuras o tablas en Abstract',
      detail: 'El Abstract no debe contener gráficos, figuras ni tablas.',
    });
  }

  if (
    project.preliminaries.introduccion.trim().length > 0 &&
    !/l[ií]nea de investigaci[oó]n/i.test(project.preliminaries.introduccion) &&
    (!project.cover.lineaInvestigacion ||
      !project.preliminaries.introduccion.toLowerCase().includes(project.cover.lineaInvestigacion.toLowerCase()))
  ) {
    issues.push({
      id: 'prelim-intro-linea',
      severity: 'warning',
      category: 'Preliminares',
      targetNode: 'introduccion',
      title: 'Falta presentar la línea de investigación al inicio',
      detail: 'La Introducción debe iniciar indicando la línea de investigación del programa de estudios.',
    });
  }

  // 3. Chapter structure & quantitative checks
  const intlAnts = project.antecedents.filter((a) => a.scope === 'internacional');
  const natAnts = project.antecedents.filter((a) => a.scope === 'nacional');
  if (intlAnts.length < 2) {
    issues.push({
      id: 'cap2-intl-count',
      severity: 'error',
      category: 'Capítulos',
      targetNode: 'cap2_2_1_1',
      title: `Antecedentes internacionales (${intlAnts.length}/2)`,
      detail: 'Registra al menos 2 antecedentes internacionales en el punto 2.1.1.',
    });
  }
  if (natAnts.length < 2) {
    issues.push({
      id: 'cap2-nat-count',
      severity: 'error',
      category: 'Capítulos',
      targetNode: 'cap2_2_1_2',
      title: `Antecedentes nacionales (${natAnts.length}/2)`,
      detail: 'Registra al menos 2 antecedentes nacionales en el punto 2.1.2.',
    });
  }

  const tapYear = parseInt(project.cover.year, 10) || 2026;
  for (const ant of project.antecedents) {
    const y = parseInt(ant.year, 10);
    if (!Number.isNaN(y) && tapYear - y < 5) {
      issues.push({
        id: `cap2-ant-age-${ant.id}`,
        severity: 'warning',
        category: 'Capítulos',
        targetNode: ant.scope === 'internacional' ? 'cap2_2_1_1' : 'cap2_2_1_2',
        title: `Antigüedad del antecedente: ${ant.author} (${ant.year})`,
        detail: `La guía indica antigüedad mínima de 05 años respecto al año ${tapYear} (≤ ${tapYear - 5}). Verifica la vigencia aceptada por tu programa.`,
      });
    }
  }

  const specObjCount = countNumberedOrLineItems(project.sections.cap1_1_3_2);
  const conclCount = countNumberedOrLineItems(project.sections.cap5_5_1);
  if (specObjCount > 0 && specObjCount !== conclCount) {
    issues.push({
      id: 'cap5-parity-mismatch',
      severity: 'warning',
      category: 'Capítulos',
      targetNode: 'cap5_5_1',
      title: `Paridad Objetivos (${specObjCount}) vs. Conclusiones (${conclCount})`,
      detail: 'Las conclusiones deben responder en relación 1:1 a cada objetivo específico planteado en 1.3.2.',
    });
  }

  const ch3Photos = project.figures.filter((f) => f.sectionId === 'cap3_3_4').length;
  if (ch3Photos > 10) {
    issues.push({
      id: 'cap3-photo-limit',
      severity: 'error',
      category: 'Figuras y Tablas',
      targetNode: 'cap3_3_4',
      title: `Exceso de fotografías en Actividades (${ch3Photos}/10)`,
      detail: 'El apartado 3.4 Actividades admite un máximo de 10 fotografías.',
    });
  }

  if (paginated.basesTeoricasPages < 4) {
    issues.push({
      id: 'cap2-bases-pages',
      severity: 'info',
      category: 'Capítulos',
      targetNode: 'cap2_2_2',
      title: `Bases teóricas: ${paginated.basesTeoricasPages} / 4,0 págs. orientativas`,
      detail: 'La guía sugiere al menos 4 hojas completas de bases teóricas con citas APA 7.',
    });
  }

  if (paginated.chapterPages[3] < 10) {
    issues.push({
      id: 'cap3-pages-target',
      severity: 'info',
      category: 'Capítulos',
      targetNode: 'cap3_3_4',
      title: `Capítulo III: ${paginated.chapterPages[3]} / 10 págs. orientativas`,
      detail: 'El Desarrollo del trabajo tiene una referencia orientativa mínima de 10 hojas.',
    });
  }

  if (paginated.sheets.length < 50) {
    issues.push({
      id: 'doc-50-pages-target',
      severity: 'info',
      category: 'Capítulos',
      targetNode: 'cap3_3_4',
      title: `Extensión actual: ${paginated.sheets.length} / 50 págs. de referencia`,
      detail: 'La guía señala 50 páginas como mínimo orientativo total (incluyendo preliminares, figuras y referencias).',
    });
  }

  // 4. Figures & Tables checks
  for (const fig of project.figures) {
    if (!fig.sourceUrl.trim()) {
      issues.push({
        id: `fig-source-${fig.id}`,
        severity: 'error',
        category: 'Figuras y Tablas',
        targetNode: fig.sectionId,
        title: `Figura sin fuente/URL: "${fig.title}"`,
        detail: 'Toda figura requiere indicar obligatoriamente la Fuente o URL en su nota inferior.',
      });
    }
    if (!fig.note.trim()) {
      issues.push({
        id: `fig-note-${fig.id}`,
        severity: 'warning',
        category: 'Figuras y Tablas',
        targetNode: fig.sectionId,
        title: `Figura sin Nota explicativa: "${fig.title}"`,
        detail: 'Añade una breve Nota descriptiva en Arial 10 debajo de la figura.',
      });
    }
  }

  for (const tab of project.tables) {
    if (!tab.note.trim()) {
      issues.push({
        id: `tab-note-${tab.id}`,
        severity: 'warning',
        category: 'Figuras y Tablas',
        targetNode: tab.sectionId,
        title: `Tabla sin Nota explicativa: "${tab.title}"`,
        detail: 'Las tablas APA deben incluir "Nota." debajo del borde inferior.',
      });
    }
  }

  // 5. APA 7 Reference & Citation bidirectional sync + Wikipedia guard
  const allBodyText = [
    project.preliminaries.resumen,
    project.preliminaries.introduccion,
    ...CHAPTER_BODY_KEYS.map((k) => project.sections[k] || ''),
    ...(project.customSections || []).map((cs) => cs.content),
    ...project.figures.map((f) => `${f.note} ${f.sourceUrl}`),
    ...project.tables.map((t) => t.note),
  ].join('\n');

  if (/wikipedia\.org|rincondelvago|monografias\.com|buenastareas/i.test(allBodyText)) {
    issues.push({
      id: 'apa-wiki-text',
      severity: 'error',
      category: 'APA 7',
      targetNode: 'referencias',
      title: 'Fuente no verificable mencionada en el texto',
      detail: 'Se detectó una mención a Wikipedia u otro sitio no académico prohibido por la guía IESTPFFAA.',
    });
  }

  for (const ref of project.references) {
    if (isUnreliableUrl(ref.doiOrUrl) || isUnreliableUrl(ref.sourceName) || /wikipedia/i.test(ref.title)) {
      issues.push({
        id: `apa-wiki-ref-${ref.id}`,
        severity: 'error',
        category: 'APA 7',
        targetNode: 'referencias',
        title: `Fuente prohibida en Referencias: ${ref.title}`,
        detail: 'No se permite Wikipedia ni repositorios escolares no arbitrados. Reemplaza esta fuente.',
      });
    }
  }

  const foundCitations = extractTextCitations(allBodyText);
  const usedRefIds = new Set<string>();

  for (const cit of foundCitations) {
    const lowerCit = cit.snippet.toLowerCase();
    const matchedRef = project.references.find((ref) => {
      const yearOk = !ref.year || lowerCit.includes(ref.year.toLowerCase());
      const surnames = extractReferenceAuthorSurnames(ref);
      const authorOk = surnames.some((s) => s.length > 2 && lowerCit.includes(s));
      return yearOk && authorOk;
    });
    if (matchedRef) {
      usedRefIds.add(matchedRef.id);
    } else {
      issues.push({
        id: `apa-missing-ref-${cit.raw}`,
        severity: 'error',
        category: 'APA 7',
        targetNode: 'referencias',
        title: `Cita sin referencia bibliográfica: ${cit.raw}`,
        detail: 'Esta cita aparece en el texto pero no coincide con ninguna entrada en Referencias.',
      });
    }
  }

  for (const ref of project.references) {
    if (!usedRefIds.has(ref.id)) {
      // Fallback surname+year direct scan in case citation had "como se citó en" or multiple authors
      const surnames = extractReferenceAuthorSurnames(ref);
      const hasDirectHit =
        surnames.some((s) => s.length > 2 && allBodyText.toLowerCase().includes(s)) &&
        (!ref.year || allBodyText.includes(ref.year));
      if (!hasDirectHit) {
        issues.push({
          id: `apa-uncited-ref-${ref.id}`,
          severity: 'warning',
          category: 'APA 7',
          targetNode: 'referencias',
          title: `Referencia no citada en el texto: ${ref.title}`,
          detail: 'En APA 7 toda fuente listada en Referencias debe citarse al menos una vez en el cuerpo del documento.',
        });
      }
    }
  }

  // 6. Appendices mention check
  for (const app of project.appendices) {
    const regex = new RegExp(`ap[eé]ndice\\s+${app.letter}\\b`, 'i');
    if (!regex.test(allBodyText)) {
      issues.push({
        id: `appendix-unmentioned-${app.id}`,
        severity: 'error',
        category: 'Apéndices',
        targetNode: 'apendices',
        title: `Apéndice ${app.letter} no mencionado en el texto`,
        detail: `Incluye una referencia explícita como "(Ver apéndice ${app.letter})" dentro del capítulo correspondiente.`,
      });
    }
  }

  const totalWords =
    countWords(project.preliminaries.agradecimientos) +
    countWords(project.preliminaries.resumen) +
    countWords(project.preliminaries.abstract) +
    countWords(project.preliminaries.introduccion) +
    CHAPTER_BODY_KEYS.reduce((acc, k) => acc + countWords(project.sections[k] || ''), 0) +
    (project.customSections || []).reduce((acc, cs) => acc + countWords(cs.content), 0);

  return {
    issues,
    metrics: {
      totalEstimatedPages: paginated.sheets.length,
      prelimPages: paginated.prelimPagesCount,
      bodyPages: paginated.bodyPagesCount,
      chapterPages: paginated.chapterPages,
      basesTeoricasPages: paginated.basesTeoricasPages,
      resultadosPages: paginated.resultadosPages,
      totalWords,
      chapter3PhotosCount: ch3Photos,
      specificObjectivesCount: specObjCount,
      conclusionsCount: conclCount,
      internationalAntecedentsCount: intlAnts.length,
      nationalAntecedentsCount: natAnts.length,
    },
  };
}

export interface ReferenceUsageLocation {
  sectionId: string;
  sectionLabel: string;
  page: string;
  count: number;
  snippet: string;
}

export interface ReferenceUsageSummary {
  totalCount: number;
  locations: ReferenceUsageLocation[];
}

export function findReferenceUsages(
  project: TapProject,
  paginated: PaginatedDocumentResult
): Record<string, ReferenceUsageSummary> {
  const result: Record<string, ReferenceUsageSummary> = {};
  const locMap = new Map<string, Map<string, ReferenceUsageLocation>>();

  for (const ref of project.references) {
    result[ref.id] = {totalCount: 0, locations: []};
    locMap.set(ref.id, new Map());
  }

  const getSectionLabel = (sectionId: string): string => {
    if (sectionId === 'resumen') return 'Resumen';
    if (sectionId === 'abstract') return 'Abstract';
    if (sectionId === 'introduccion') return 'Introducción';
    if (sectionId === 'agradecimientos') return 'Agradecimientos';
    const builtIn = TAP_SECTIONS.find((s) => s.id === sectionId);
    if (builtIn) return builtIn.code ? `${builtIn.code} ${builtIn.label}` : builtIn.label;
    const custom = (project.customSections || []).find((cs) => cs.id === sectionId);
    if (custom) return custom.code ? `${custom.code} ${custom.title}` : custom.title;
    if (sectionId.startsWith('apendice_')) return `Apéndice ${sectionId.replace('apendice_', '')}`;
    return 'Documento';
  };

  for (const sheet of paginated.sheets) {
    const page = sheet.pageLabel || String(sheet.sheetIndex);
    sheet.blocks.forEach((block, idx) => {
      const sectionId = sheet.blockSectionIds?.[idx] || sheet.sectionTags[0] || '';
      if (!sectionId || sectionId === 'indices' || sectionId === 'referencias') return;

      let blockText = '';
      if (block.type === 'paragraph' || block.type === 'long_quote' || block.type === 'list_item') {
        blockText = block.text;
      } else if (block.type === 'heading_inline_p') {
        blockText = `${block.heading} ${block.text}`;
      } else if (block.type === 'figure') {
        blockText = `${block.figure.note} ${block.figure.sourceUrl}`;
      } else if (block.type === 'table') {
        blockText = block.table.note;
      }
      if (!blockText.trim()) return;

      const foundCitations = extractTextCitations(blockText);
      for (const cit of foundCitations) {
        const lowerCit = cit.snippet.toLowerCase();
        const matchedRef = project.references.find((ref) => {
          const yearOk = !ref.year || lowerCit.includes(ref.year.toLowerCase());
          const surnames = extractReferenceAuthorSurnames(ref);
          const authorOk = surnames.some((s) => s.length > 2 && lowerCit.includes(s));
          return yearOk && authorOk;
        });
        if (!matchedRef) continue;

        const summary = result[matchedRef.id];
        const refLocs = locMap.get(matchedRef.id);
        if (!summary || !refLocs) continue;

        summary.totalCount += 1;
        const key = `${sectionId}::${page}`;
        const existing = refLocs.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          const loc: ReferenceUsageLocation = {
            sectionId,
            sectionLabel: getSectionLabel(sectionId),
            page,
            count: 1,
            snippet: cit.raw,
          };
          refLocs.set(key, loc);
          summary.locations.push(loc);
        }
      }
    });
  }

  return result;
}
