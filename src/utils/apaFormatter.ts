import {CitationMode, ReferenceAuthor, TapReference} from '../types/tap';

export interface FormattedTextRun {
  text: string;
  italic?: boolean;
  bold?: boolean;
}

const UNRELIABLE_DOMAINS = [
  'wikipedia.org',
  'rincondelvago.com',
  'monografias.com',
  'buenastareas.com',
  'brainly.',
  'slideshare.net',
  'studocu.com',
  'coursehero.com',
  'elrincondelvago',
  'wikihow.com',
];

export function isUnreliableUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return UNRELIABLE_DOMAINS.some((domain) => lower.includes(domain));
}

export function formatSingleAuthorApa(author: ReferenceAuthor): string {
  const apellidos = author.apellidos.trim();
  const iniciales = author.iniciales.trim();
  if (!apellidos) return '';
  return iniciales ? `${apellidos}, ${iniciales}` : apellidos;
}

export function formatReferenceAuthors(ref: TapReference): string {
  if (ref.isCorporateAuthor) {
    return (ref.corporateName || '').trim() || 'Autor institucional';
  }
  const list = ref.authors.filter((a) => a.apellidos.trim().length > 0);
  if (list.length === 0) return 'Autor desconocido';
  if (list.length === 1) return formatSingleAuthorApa(list[0]);
  if (list.length <= 20) {
    const formatted = list.map(formatSingleAuthorApa);
    return `${formatted.slice(0, -1).join(', ')} y ${formatted[formatted.length - 1]}`;
  }
  const first19 = list.slice(0, 19).map(formatSingleAuthorApa);
  const last = formatSingleAuthorApa(list[list.length - 1]);
  return `${first19.join(', ')}, ... ${last}`;
}

export function getReferenceSortKey(ref: TapReference): string {
  if (ref.isCorporateAuthor) {
    return (ref.corporateName || ref.title || '').trim().toLocaleLowerCase('es');
  }
  const first = ref.authors.find((a) => a.apellidos.trim().length > 0);
  return (first?.apellidos || ref.title || '').trim().toLocaleLowerCase('es');
}

export function sortReferencesAlphabetically(references: TapReference[]): TapReference[] {
  return [...references].sort((a, b) => getReferenceSortKey(a).localeCompare(getReferenceSortKey(b), 'es'));
}

export function getInTextAuthorLabel(ref: TapReference, isFirstMention = true): string {
  if (ref.isCorporateAuthor) {
    const name = (ref.corporateName || 'Institución').trim();
    const abbr = (ref.corporateAbbr || '').trim();
    if (abbr && isFirstMention) return `${name} [${abbr}]`;
    return abbr || name;
  }
  const list = ref.authors.filter((a) => a.apellidos.trim().length > 0);
  if (list.length === 0) return 'Autor';
  if (list.length === 1) return list[0].apellidos.trim();
  if (list.length === 2) return `${list[0].apellidos.trim()} y ${list[1].apellidos.trim()}`;
  return `${list[0].apellidos.trim()} et al.`;
}

export function formatReferenceRuns(ref: TapReference): FormattedTextRun[] {
  const runs: FormattedTextRun[] = [];
  const authorStr = formatReferenceAuthors(ref);
  const dateStr = (ref.fullDate || ref.year || 's. f.').trim();
  const title = (ref.title || 'Sin título').trim().replace(/\.$/, '');
  const source = (ref.sourceName || '').trim();
  const url = (ref.doiOrUrl || '').trim();

  runs.push({text: `${authorStr}. (${dateStr}). `});

  const detailParts: string[] = [];
  if (ref.edition?.trim()) detailParts.push(ref.edition.trim());
  if (ref.chapter?.trim()) detailParts.push(ref.chapter.trim());
  if (ref.translator?.trim()) detailParts.push(`${ref.translator.trim()}, trad.`);
  if (ref.supplement?.trim()) detailParts.push(ref.supplement.trim());
  const bracketDetails = detailParts.length > 0 ? ` (${detailParts.join('; ')})` : '';

  switch (ref.type) {
    case 'libro': {
      runs.push({text: `${title}`, italic: true});
      runs.push({text: `${bracketDetails}.`});
      if (source) runs.push({text: ` ${source}.`});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'libro_electronico': {
      runs.push({text: `${title}`, italic: true});
      runs.push({text: `${bracketDetails}.`});
      if (source) runs.push({text: ` ${source}.`});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'articulo': {
      runs.push({text: `${title}${bracketDetails}. `});
      if (source) {
        runs.push({text: source, italic: true});
      }
      if (ref.volume) {
        runs.push({text: `, ${ref.volume}`, italic: true});
      }
      if (ref.issue) {
        runs.push({text: `(${ref.issue})`});
      }
      if (ref.pages) {
        runs.push({text: `, ${ref.pages}`});
      }
      runs.push({text: '.'});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'periodico': {
      runs.push({text: `${title}. `});
      if (source) runs.push({text: `${source}.`, italic: true});
      if (ref.pages) {
        const cleanP = ref.pages.trim();
        const pPrefix = /[-–,]/.test(cleanP) ? 'pp.' : 'p.';
        runs.push({text: ` ${pPrefix} ${cleanP}.`});
      }
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'tesis': {
      runs.push({text: `${title}`, italic: true});
      const bracketParts = [ref.thesisDegree || 'Tesis', source].filter(Boolean).join(', ');
      runs.push({text: ` [${bracketParts}].`});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'web': {
      runs.push({text: `${title}.`, italic: true});
      if (source) runs.push({text: ` ${source}.`});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'video': {
      runs.push({text: `${title} `, italic: true});
      runs.push({text: `[Video].`});
      if (source) runs.push({text: ` ${source}.`});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
    case 'ley': {
      runs.push({text: `${title}.`, italic: true});
      const jurisdiction = ref.lawJurisdiction || source;
      if (jurisdiction) runs.push({text: ` ${jurisdiction}.`});
      if (url) runs.push({text: ` ${url}`});
      break;
    }
  }

  return runs;
}

export function formatReferencePlainText(ref: TapReference): string {
  return formatReferenceRuns(ref)
    .map((r) => r.text)
    .join('');
}

export function buildInTextCitation(params: {
  ref?: TapReference;
  mode: CitationMode;
  quoteText?: string;
  pageNumber?: string;
  secondaryAuthorText?: string;
  personalContactName?: string;
  personalContactDate?: string;
}): string {
  const {ref, mode, quoteText, pageNumber, secondaryAuthorText, personalContactName, personalContactDate} = params;

  if (mode === 'comunicacion_personal') {
    const contact = (personalContactName || 'N. Apellido').trim();
    const date = (personalContactDate || '15 de marzo de 2026').trim();
    return `(${contact}, comunicación personal, ${date})`;
  }

  if (!ref) return '';

  const authorLabel = getInTextAuthorLabel(ref, true);
  const year = (ref.year || 's. f.').trim();
  const cleanPage = pageNumber ? pageNumber.trim().replace(/^(p\.|pp\.)\s*/i, '') : '';
  const pagePrefix = /[-–,]/.test(cleanPage) ? 'pp.' : 'p.';
  const pageSuffix = cleanPage ? `, ${pagePrefix} ${cleanPage}` : '';
  const secondaryPrefix = secondaryAuthorText && secondaryAuthorText.trim()
    ? `${secondaryAuthorText.trim()}, como se citó en `
    : '';

  switch (mode) {
    case 'parentetico_parafraseo':
      return `(${secondaryPrefix}${authorLabel}, ${year})`;
    case 'narrativo_parafraseo':
      return secondaryPrefix
        ? `${secondaryAuthorText?.trim()} (como se citó en ${authorLabel}, ${year})`
        : `${authorLabel} (${year})`;
    case 'cita_corta_parentetica': {
      const cleanQuote = (quoteText || 'Texto textual menor a 40 palabras').trim().replace(/^["«]|["»]$/g, '');
      return `"${cleanQuote}" (${secondaryPrefix}${authorLabel}, ${year}${pageSuffix}).`;
    }
    case 'cita_corta_narrativa': {
      const cleanQuote = (quoteText || 'Texto textual menor a 40 palabras').trim().replace(/^["«]|["»]$/g, '');
      const loc = pageSuffix ? ` (${pageSuffix.replace(/^,\s*/, '')})` : '';
      return `${authorLabel} (${year}) afirmó que "${cleanQuote}"${loc}.`;
    }
    case 'cita_larga_bloque': {
      const cleanQuote = (quoteText || 'Cita textual de 40 o más palabras redactada en bloque independiente sin comillas y con sangría izquierda de 1,27 cm.').trim();
      const normalizedEnd = /[.!?]$/.test(cleanQuote) ? cleanQuote : `${cleanQuote}.`;
      return `[[cita_larga]]${normalizedEnd} (${secondaryPrefix}${authorLabel}, ${year}${pageSuffix})[[/cita_larga]]`;
    }
  }
}

export function extractReferenceAuthorSurnames(ref: TapReference): string[] {
  if (ref.isCorporateAuthor) {
    const keys: string[] = [];
    if (ref.corporateName) keys.push(ref.corporateName.trim().toLowerCase());
    if (ref.corporateAbbr) keys.push(ref.corporateAbbr.trim().toLowerCase());
    return keys;
  }
  return ref.authors
    .map((a) => a.apellidos.trim().toLowerCase())
    .filter(Boolean);
}
