import {CHAPTER_BODY_KEYS, CHAPTER_METADATA, compareSectionCodes, TAP_SECTIONS} from '../data/tapTemplate';
import {
  ChapterBodyKey,
  TapAppendix,
  TapAppendixImage,
  TapCustomSection,
  TapFigure,
  TapProject,
  TapReference,
  TapTable,
} from '../types/tap';
import {sortReferencesAlphabetically} from './apaFormatter';
import {InlineStyleRun, parseInlineStyleRuns} from './richTextParser';

export type PageNumberStyle = 'none' | 'roman' | 'arabic';

export type PaginatedBlock =
  | {type: 'cover'}
  | {type: 'blank'}
  | {type: 'spacer'}
  | {type: 'title_centered'; text: string; sizePt?: 12 | 14}
  | {type: 'chapter_title'; chapterHeading: string; chapterSubtitle: string; chapterNumber: number}
  | {type: 'heading_level_2'; text: string; spaceBefore?: boolean}
  | {type: 'heading_level_3'; text: string; spaceBefore?: boolean}
  | {type: 'paragraph'; text: string; indent: boolean; align: 'justify' | 'left'; spaceAfter?: boolean; continuedToNextPage?: boolean}
  | {type: 'list_item'; ordered: boolean; marker: string; text: string; spaceAfter?: boolean}
  | {type: 'heading_inline_p'; heading: string; text: string; continuedToNextPage?: boolean}
  | {type: 'long_quote'; text: string; continuedToNextPage?: boolean}
  | {type: 'keywords'; label: string; value: string}
  | {type: 'index_toc'; entries: {label: string; page: string; level: 1 | 2 | 3 | 4}[]}
  | {type: 'index_figures'; entries: {label: string; page: string}[]}
  | {type: 'index_tables'; entries: {label: string; page: string}[]}
  | {type: 'figure'; indexNumber: number; figure: TapFigure}
  | {type: 'table'; indexNumber: number; table: TapTable; isContinuation?: boolean; hasMoreRows?: boolean}
  | {type: 'reference_item'; ref: TapReference}
  | {type: 'appendix_header'; appendix: TapAppendix}
  | {type: 'appendix_image'; imageDataUrl: string; title: string; caption?: string};

export function getAppendixImages(app: TapAppendix): TapAppendixImage[] {
  if (app.images && app.images.length > 0) {
    return app.images;
  }
  if (app.imageDataUrl) {
    return [{id: `${app.id}_img0`, dataUrl: app.imageDataUrl}];
  }
  return [];
}

export interface PaginatedSheet {
  sheetIndex: number; // 1-based physical sheet count
  pageLabel: string; // "", "i", "ii", ..., "1", "2", ...
  numberStyle: PageNumberStyle;
  blocks: PaginatedBlock[];
  blockSectionIds: string[];
  sectionTags: string[];
}

export interface PaginatedDocumentResult {
  sheets: PaginatedSheet[];
  tocEntries: {label: string; page: string; level: 1 | 2 | 3 | 4}[];
  figureIndexEntries: {label: string; page: string; id: string; sectionId: string}[];
  tableIndexEntries: {label: string; page: string; id: string; sectionId: string}[];
  sectionPageMap: Record<string, string>;
  figurePageMap: Record<string, string>;
  tablePageMap: Record<string, string>;
  prelimPagesCount: number;
  bodyPagesCount: number;
  chapterPages: Record<1 | 2 | 3 | 4 | 5, number>;
  basesTeoricasPages: number;
  resultadosPages: number;
}

export interface UnifiedChapterItem {
  id: string;
  code: string;
  label: string;
  parentHeading?: string;
  level: 2 | 3 | 4;
  text: string;
  isCustom: boolean;
}

export function getUnifiedChapterItems(project: TapProject, chapterNum: 1 | 2 | 3 | 4 | 5): UnifiedChapterItem[] {
  const builtIn: UnifiedChapterItem[] = TAP_SECTIONS.filter((s) => s.chapterNumber === chapterNum).map((s) => ({
    id: s.id,
    code: s.code || '',
    label: s.label,
    parentHeading: s.parentHeading,
    level: s.parentHeading || (s.code && s.code.split('.').length >= 3) ? 3 : 2,
    text: project.sections[s.id as ChapterBodyKey] || '',
    isCustom: false,
  }));

  const custom: UnifiedChapterItem[] = (project.customSections || [])
    .filter((cs: TapCustomSection) => cs.chapterNumber === chapterNum)
    .map((cs: TapCustomSection) => {
      const depth = cs.code.split('.').length;
      const inferredLevel = depth >= 4 ? 4 : depth >= 3 ? 3 : 2;
      return {
        id: cs.id,
        code: cs.code.trim(),
        label: cs.title.trim(),
        level: cs.level || inferredLevel,
        text: cs.content || '',
        isCustom: true,
      };
    });

  const combined = [...builtIn, ...custom];
  combined.sort((a, b) => {
    const cmp = compareSectionCodes(a.code || '99', b.code || '99');
    if (cmp !== 0) return cmp;
    if (a.isCustom !== b.isCustom) return a.isCustom ? 1 : -1;
    return 0;
  });
  return combined;
}

export function toRomanLower(num: number): string {
  if (num <= 0) return '';
  const map: [number, string][] = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

// Printable A4 height with 2.54cm top/bottom margins: 24.62cm (~697.89pt).
// At Arial 12pt, 1.5 line-height (18pt/line) -> 38.77 lines/page; 38.5 fills down to the 2.54cm margin cleanly.
// Printable A4 width with 2.54cm left/right margins: 15.92cm (~601.7px at 96dpi; 596px gives safe subpixel margin).
const MAX_LINES_PER_PAGE = 38.5;
const PRINTABLE_WIDTH_PX = 596;
const FIRST_LINE_INDENT_PX = 48; // 1.27cm at 96dpi
const LIST_INDENT_PX = 71.8; // 1.9cm at 96dpi

let cachedMeasureCtx: CanvasRenderingContext2D | null | undefined;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (cachedMeasureCtx !== undefined) return cachedMeasureCtx;
  if (typeof document === 'undefined') {
    cachedMeasureCtx = null;
    return null;
  }
  const canvas = document.createElement('canvas');
  cachedMeasureCtx = canvas.getContext('2d');
  return cachedMeasureCtx;
}

function measureTextWidthPx(text: string, bold = false, italic = false, sizePt = 12): number {
  const ctx = getMeasureCtx();
  if (!ctx) {
    const avgChar = (sizePt / 12) * (bold ? 7.35 : 6.95);
    return text.length * avgChar;
  }
  const pxSize = Math.round((sizePt * 96) / 72 * 10) / 10;
  ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${pxSize}px Arial, Helvetica, sans-serif`;
  return ctx.measureText(text).width;
}

interface WrappedToken {
  text: string;
  bold?: boolean;
  italic?: boolean;
  isSpace: boolean;
  width: number;
}

function wrapRunsToLines(
  runs: InlineStyleRun[],
  firstLineMaxWidthPx: number,
  nextLineMaxWidthPx: number,
  sizePt = 12
): WrappedToken[][] {
  const tokens: WrappedToken[] = [];
  for (const run of runs) {
    const parts = run.text.match(/\S+|\s+/g) || [];
    for (const part of parts) {
      const isSpace = /^\s+$/.test(part);
      const clean = isSpace ? ' ' : part;
      tokens.push({
        text: clean,
        bold: run.bold,
        italic: run.italic,
        isSpace,
        width: measureTextWidthPx(clean, Boolean(run.bold), Boolean(run.italic), sizePt),
      });
    }
  }

  const lines: WrappedToken[][] = [];
  let currentLine: WrappedToken[] = [];
  let currentW = 0;

  for (const tok of tokens) {
    if (currentLine.length === 0 && tok.isSpace) continue;
    const limit = lines.length === 0 ? firstLineMaxWidthPx : nextLineMaxWidthPx;
    if (currentLine.length > 0 && !tok.isSpace && currentW + tok.width > limit) {
      while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [];
      currentW = 0;
    }
    if (currentLine.length === 0 && tok.isSpace) continue;
    currentLine.push(tok);
    currentW += tok.width;
  }
  while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
    currentLine.pop();
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines;
}

function serializeWrappedLines(lines: WrappedToken[][]): string {
  const mergedRuns: InlineStyleRun[] = [];
  const pushRun = (text: string, bold?: boolean, italic?: boolean) => {
    if (!text) return;
    const last = mergedRuns[mergedRuns.length - 1];
    if (last && Boolean(last.bold) === Boolean(bold) && Boolean(last.italic) === Boolean(italic)) {
      last.text += text;
    } else {
      mergedRuns.push({text, bold, italic});
    }
  };

  lines.forEach((line, lIdx) => {
    if (lIdx > 0) {
      pushRun(' ');
    }
    for (const tok of line) {
      if (tok.isSpace) {
        pushRun(' ');
      } else {
        pushRun(tok.text, tok.bold, tok.italic);
      }
    }
  });

  return mergedRuns
    .map((r) => {
      if (!r.bold && !r.italic) return r.text;
      const lead = r.text.match(/^\s*/)?.[0] || '';
      const trail = r.text.match(/\s*$/)?.[0] || '';
      const core = r.text.trim();
      if (!core) return r.text;
      if (r.bold && r.italic) return `${lead}***${core}***${trail}`;
      if (r.bold) return `${lead}**${core}**${trail}`;
      return `${lead}*${core}*${trail}`;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

export function wrapTocEntryLines(label: string, page: string, level: 1 | 2 | 3 | 4 = 1): string[] {
  const clean = (label || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  const leftIndentPx = level === 1 ? 0 : level === 2 ? 18 : level === 3 ? 36 : 54;
  const pageWidthPx = measureTextWidthPx(page || '88', false, false, 12);
  const rightReservePx = Math.max(54, pageWidthPx + 32);
  const maxWidthPx = Math.max(140, PRINTABLE_WIDTH_PX - leftIndentPx - rightReservePx);

  if (measureTextWidthPx(clean, false, false, 12) <= maxWidthPx) {
    return [clean];
  }

  const wrapped = wrapRunsToLines([{text: clean}], maxWidthPx, maxWidthPx, 12);
  const lines = wrapped
    .map((lineTokens) => lineTokens.map((t) => t.text).join('').trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : [clean];
}

function estimateWrappedLinesCount(
  text: string,
  firstIndentPx = 0,
  nextIndentPx = 0,
  bold = false,
  italic = false,
  sizePt = 12
): number {
  const clean = text.trim();
  if (!clean) return 0;
  const runs = bold || italic ? [{text: clean, bold, italic}] : parseInlineStyleRuns(clean);
  const lines = wrapRunsToLines(
    runs,
    Math.max(80, PRINTABLE_WIDTH_PX - firstIndentPx),
    Math.max(80, PRINTABLE_WIDTH_PX - nextIndentPx),
    sizePt
  );
  return Math.max(1, lines.length);
}

export function extractLeadingSectionCode(headingText: string): string {
  const m = headingText.trim().match(/^(\d+(?:\.\d+)*)/);
  return m ? m[1] : '';
}

export function shouldAddSectionGap(prevCode: string | null | undefined, nextCode: string | null | undefined): boolean {
  if (!prevCode || !nextCode) return false;
  const cleanPrev = prevCode.trim().replace(/\.$/, '');
  const cleanNext = nextCode.trim().replace(/\.$/, '');
  if (!cleanPrev || !cleanNext) return false;
  if (cleanNext.startsWith(`${cleanPrev}.`)) return false;
  return true;
}

function measureCellLineCount(text: string, colWidthPx: number, bold = false): number {
  const clean = (text || '').trim();
  if (!clean) return 1;
  const wrapped = wrapRunsToLines([{text: clean, bold}], Math.max(48, colWidthPx), Math.max(48, colWidthPx), 11);
  return Math.max(1, wrapped.length);
}

function estimateTableRowLines(cells: string[], colWidthPx: number, bold = false): number {
  const maxLines = Math.max(1, ...cells.map((c) => measureCellLineCount(c, colWidthPx, bold)));
  // 11pt * 1.35 = 14.85pt per text line + ~8.5pt vertical cell padding
  return (maxLines * 14.85 + 8.5) / 18;
}

function computeTableMetrics(table: TapTable) {
  const colCount = Math.max(1, table.headers.length);
  const colWidthPx = Math.max(48, (PRINTABLE_WIDTH_PX - colCount * 16) / colCount);
  const titleLines = estimateWrappedLinesCount(table.title || 'Tabla', 0, 0, false, true, 11);
  const headerRowLines = estimateTableRowLines(table.headers, colWidthPx, true);
  const boldSet = new Set(table.boldRows || []);
  const rowLineWeights = table.rows.map((r, ri) => estimateTableRowLines(r, colWidthPx, boldSet.has(ri)));
  const noteLines = table.note.trim()
    ? estimateWrappedLinesCount(`Nota. ${table.note}`, 0, 0, false, false, 10) * (13 / 18) + 4 / 18
    : 0;
  // marginTop 10pt + marginBottom 10pt = ~1.11 lines
  const primaryOverhead = 1.0 + titleLines * (14.85 / 18) + 6 / 18 + headerRowLines + 1.15;
  const continuationOverhead = 1.0 + 4 / 18 + headerRowLines + 1.15;
  return {
    primaryOverhead,
    continuationOverhead,
    rowLineWeights,
    noteLines,
  };
}

function estimateBlockLines(block: PaginatedBlock): number {
  switch (block.type) {
    case 'cover':
    case 'blank':
      return MAX_LINES_PER_PAGE;
    case 'spacer':
      return 1;
    case 'title_centered': {
      const sz = block.sizePt ?? 12;
      const lines = estimateWrappedLinesCount(block.text, 0, 0, true, false, sz);
      return lines * (sz / 12) + 12 / 18;
    }
    case 'chapter_title':
      return MAX_LINES_PER_PAGE;
    case 'heading_level_2': {
      const lines = estimateWrappedLinesCount(block.text, 0, 0, true, false, 12);
      return lines + ((block.spaceBefore ? 18 : 4) + 4) / 18;
    }
    case 'heading_level_3': {
      const lines = estimateWrappedLinesCount(block.text, 0, 0, true, true, 12);
      return lines + ((block.spaceBefore ? 18 : 4) + 4) / 18;
    }
    case 'paragraph': {
      const lines = estimateWrappedLinesCount(block.text, block.indent ? FIRST_LINE_INDENT_PX : 0, 0);
      return lines + (block.spaceAfter ? 12 / 18 : 0);
    }
    case 'list_item': {
      const lines = estimateWrappedLinesCount(block.text, LIST_INDENT_PX, LIST_INDENT_PX);
      return lines + (block.spaceAfter ? 12 / 18 : 0);
    }
    case 'heading_inline_p': {
      const lines = estimateWrappedLinesCount(`${block.heading} ${block.text}`, FIRST_LINE_INDENT_PX, 0);
      return lines;
    }
    case 'long_quote': {
      const lines = estimateWrappedLinesCount(block.text, FIRST_LINE_INDENT_PX, FIRST_LINE_INDENT_PX);
      return lines;
    }
    case 'keywords': {
      const lines = estimateWrappedLinesCount(`${block.label} ${block.value}`, 0, 0);
      return lines + 12 / 18;
    }
    case 'index_toc':
      return Math.max(4, block.entries.length * 1.15);
    case 'index_figures':
      return Math.max(3, block.entries.length * 1.15);
    case 'index_tables':
      return Math.max(3, block.entries.length * 1.15);
    case 'figure':
      return block.figure.imageDataUrl ? 15 : 4.5;
    case 'table': {
      const m = computeTableMetrics(block.table);
      const base = block.isContinuation ? m.continuationOverhead : m.primaryOverhead;
      const rowsTotal = m.rowLineWeights.reduce((acc, v) => acc + v, 0);
      const noteW = block.hasMoreRows ? 0 : m.noteLines;
      return base + rowsTotal + noteW;
    }
    case 'reference_item': {
      const refText = `${refAuthorEstimate(block.ref)} (${block.ref.year}). ${block.ref.title}. ${block.ref.sourceName || ''}`;
      const lines = estimateWrappedLinesCount(refText, FIRST_LINE_INDENT_PX, FIRST_LINE_INDENT_PX);
      return lines + 14 / 18;
    }
    case 'appendix_header':
      return 3;
    case 'appendix_image':
      return block.caption ? 17.2 : 15.8;
  }
}

function refAuthorEstimate(ref: TapReference): string {
  if (ref.isCorporateAuthor) return ref.corporateName || '';
  return ref.authors.map((a) => `${a.apellidos} ${a.iniciales}`).join(', ');
}

export function parseSectionParagraphBlocks(
  rawText: string,
  options: {
    firstLineNoIndent?: boolean;
    defaultAlign?: 'justify' | 'left';
    itemGap?: boolean;
    parentSectionCode?: string;
  } = {}
): PaginatedBlock[] {
  const blocks: PaginatedBlock[] = [];
  const quoteRegex = /\[\[cita_larga\]\]([\s\S]*?)\[\[\/cita_larga\]\]/g;
  const segments: {kind: 'text' | 'quote'; content: string}[] = [];

  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = quoteRegex.exec(rawText)) !== null) {
    if (match.index > lastIdx) {
      segments.push({kind: 'text', content: rawText.slice(lastIdx, match.index)});
    }
    segments.push({kind: 'quote', content: match[1].trim()});
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < rawText.length) {
    segments.push({kind: 'text', content: rawText.slice(lastIdx)});
  }

  let isFirstParagraph = true;
  let lastHeadingCode: string | null = options.parentSectionCode || null;
  for (const seg of segments) {
    if (seg.kind === 'quote') {
      if (seg.content) {
        blocks.push({type: 'long_quote', text: seg.content});
        isFirstParagraph = false;
      }
      continue;
    }

    const lines = seg.content.split(/\r?\n/);
    let consecutiveEmpty = 0;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        consecutiveEmpty++;
        continue;
      }
      if (blocks.length > 0 && consecutiveEmpty >= 2 && line !== '[[espacio]]') {
        blocks.push({type: 'spacer'});
      }
      consecutiveEmpty = 0;

      if (line === '[[espacio]]') {
        blocks.push({type: 'spacer'});
        isFirstParagraph = false;
      } else if (line.startsWith('#### ')) {
        const rest = line.slice(5).trim();
        const dotIdx = rest.indexOf('.');
        if (dotIdx > 0 && dotIdx < 60) {
          blocks.push({
            type: 'heading_inline_p',
            heading: rest.slice(0, dotIdx + 1),
            text: rest.slice(dotIdx + 1).trim(),
          });
        } else {
          blocks.push({type: 'heading_inline_p', heading: rest, text: ''});
        }
        isFirstParagraph = false;
      } else if (line.startsWith('### ')) {
        const headingTxt = line.slice(4).trim();
        const hCode = extractLeadingSectionCode(headingTxt);
        const spaceBefore = shouldAddSectionGap(lastHeadingCode, hCode);
        blocks.push({type: 'heading_level_3', text: headingTxt, spaceBefore});
        if (hCode) lastHeadingCode = hCode;
        isFirstParagraph = false;
      } else if (
        /^([1-5]\.\d+\.\d+(?:\.\d+)?)\.?\s+(.{2,110})$/.test(line) &&
        !line.replace(/^([1-5]\.\d+\.\d+(?:\.\d+)?)\.?\s+/, '').includes('. ')
      ) {
        const hCode = extractLeadingSectionCode(line);
        const spaceBefore = shouldAddSectionGap(lastHeadingCode, hCode);
        blocks.push({type: 'heading_level_3', text: line, spaceBefore});
        if (hCode) lastHeadingCode = hCode;
        isFirstParagraph = false;
      } else if (/^[-•]\s+/.test(line)) {
        blocks.push({
          type: 'list_item',
          ordered: false,
          marker: '•',
          text: line.replace(/^[-•]\s+/, '').trim(),
          spaceAfter: Boolean(options.itemGap),
        });
        isFirstParagraph = false;
      } else if (/^\d+[\.\)]\s+/.test(line)) {
        const ordMatch = line.match(/^(\d+[\.\)])\s+(.*)$/);
        if (ordMatch) {
          blocks.push({
            type: 'list_item',
            ordered: true,
            marker: ordMatch[1],
            text: ordMatch[2].trim(),
            spaceAfter: Boolean(options.itemGap),
          });
        }
        isFirstParagraph = false;
      } else {
        const noIndent = options.firstLineNoIndent && isFirstParagraph;
        blocks.push({
          type: 'paragraph',
          text: line,
          indent: !noIndent,
          align: noIndent ? options.defaultAlign ?? 'left' : 'justify',
          spaceAfter: Boolean(options.itemGap),
        });
        isFirstParagraph = false;
      }
    }
  }

  if (options.itemGap && blocks.length > 0) {
    const last = blocks[blocks.length - 1];
    if (last.type === 'paragraph' || last.type === 'list_item') {
      last.spaceAfter = false;
    }
  }
  return blocks;
}

function paginateBlockStream(
  stream: {block: PaginatedBlock; tocKey?: string; figNum?: number; tabNum?: number; sectionKey?: string}[],
  startPhysicalIndex: number,
  numberStyle: PageNumberStyle,
  startPageCounter: number
): {
  sheets: PaginatedSheet[];
  tocPositions: Map<string, string>;
  figPositions: Map<number, string>;
  tabPositions: Map<number, string>;
  sectionLineWeights: Map<string, number>;
  nextPhysicalIndex: number;
  nextPageCounter: number;
} {
  const sheets: PaginatedSheet[] = [];
  const tocPositions = new Map<string, string>();
  const figPositions = new Map<number, string>();
  const tabPositions = new Map<number, string>();
  const sectionLineWeights = new Map<string, number>();

  let currentBlocks: PaginatedBlock[] = [];
  let currentBlockSectionIds: string[] = [];
  let currentTags: string[] = [];
  let usedLines = 0;
  let physicalIdx = startPhysicalIndex;
  let counter = startPageCounter;

  const flushSheet = () => {
    if (currentBlocks.length === 0) return;
    const label = numberStyle === 'roman' ? toRomanLower(counter) : numberStyle === 'arabic' ? String(counter) : '';
    sheets.push({
      sheetIndex: physicalIdx,
      pageLabel: label,
      numberStyle,
      blocks: currentBlocks,
      blockSectionIds: currentBlockSectionIds,
      sectionTags: Array.from(new Set(currentTags)),
    });
    physicalIdx += 1;
    counter += 1;
    currentBlocks = [];
    currentBlockSectionIds = [];
    currentTags = [];
    usedLines = 0;
  };

  const pushBlockToSheet = (
    block: PaginatedBlock,
    est: number,
    meta: {tocKey?: string; figNum?: number; tabNum?: number; sectionKey?: string},
    isPrimaryChunk: boolean
  ) => {
    const pageLabel = numberStyle === 'roman' ? toRomanLower(counter) : numberStyle === 'arabic' ? String(counter) : '';
    if (isPrimaryChunk) {
      if (meta.tocKey) tocPositions.set(meta.tocKey, pageLabel);
      if (meta.figNum !== undefined) figPositions.set(meta.figNum, pageLabel);
      if (meta.tabNum !== undefined) tabPositions.set(meta.tabNum, pageLabel);
    }
    if (meta.sectionKey) {
      currentTags.push(meta.sectionKey);
      sectionLineWeights.set(meta.sectionKey, (sectionLineWeights.get(meta.sectionKey) || 0) + est);
    }
    currentBlocks.push(block);
    currentBlockSectionIds.push(meta.sectionKey || '');
    usedLines += est;
  };

  for (const item of stream) {
    // Splittable prose paragraphs & long quotes fill down to the 2.54cm bottom margin cleanly
    if (item.block.type === 'paragraph' || item.block.type === 'long_quote') {
      let remaining: Extract<PaginatedBlock, {type: 'paragraph' | 'long_quote'}> = item.block;
      let isPrimary = true;

      while (true) {
        const firstIndentPx =
          remaining.type === 'long_quote'
            ? FIRST_LINE_INDENT_PX
            : remaining.indent
              ? FIRST_LINE_INDENT_PX
              : 0;
        const nextIndentPx = remaining.type === 'long_quote' ? FIRST_LINE_INDENT_PX : 0;
        const wrappedLines = wrapRunsToLines(
          parseInlineStyleRuns(remaining.text),
          Math.max(80, PRINTABLE_WIDTH_PX - firstIndentPx),
          Math.max(80, PRINTABLE_WIDTH_PX - nextIndentPx),
          12
        );
        const lineCount = Math.max(1, wrappedLines.length);
        const afterGap = remaining.type === 'paragraph' && remaining.spaceAfter ? 12 / 18 : 0;
        const totalEst = lineCount + afterGap;

        if (usedLines + totalEst <= MAX_LINES_PER_PAGE) {
          pushBlockToSheet(remaining, totalEst, item, isPrimary);
          break;
        }

        const availLines = Math.floor(MAX_LINES_PER_PAGE - usedLines);
        if (availLines >= 2 && lineCount >= 3) {
          let take = availLines;
          if (lineCount - take === 1 && take >= 3) {
            take = availLines - 1;
          }
          if (take >= 2 && take < lineCount) {
            const part1Text = serializeWrappedLines(wrappedLines.slice(0, take));
            const part2Text = serializeWrappedLines(wrappedLines.slice(take));
            const part1Block: PaginatedBlock =
              remaining.type === 'paragraph'
                ? {...remaining, text: part1Text, continuedToNextPage: true, spaceAfter: false}
                : {...remaining, text: part1Text, continuedToNextPage: true};
            pushBlockToSheet(part1Block, take, item, isPrimary);
            flushSheet();
            isPrimary = false;
            remaining =
              remaining.type === 'paragraph'
                ? {...remaining, text: part2Text, indent: false}
                : {...remaining, text: part2Text};
            continue;
          }
        }

        if (usedLines > 0) {
          flushSheet();
          continue;
        }

        const takeMax = Math.max(1, Math.floor(MAX_LINES_PER_PAGE));
        if (lineCount > takeMax) {
          const part1Text = serializeWrappedLines(wrappedLines.slice(0, takeMax));
          const part2Text = serializeWrappedLines(wrappedLines.slice(takeMax));
          const part1Block: PaginatedBlock =
            remaining.type === 'paragraph'
              ? {...remaining, text: part1Text, continuedToNextPage: true, spaceAfter: false}
              : {...remaining, text: part1Text, continuedToNextPage: true};
          pushBlockToSheet(part1Block, takeMax, item, isPrimary);
          flushSheet();
          isPrimary = false;
          remaining =
            remaining.type === 'paragraph'
              ? {...remaining, text: part2Text, indent: false}
              : {...remaining, text: part2Text};
          continue;
        }

        pushBlockToSheet(remaining, totalEst, item, isPrimary);
        break;
      }
      continue;
    }

    // Splittable APA tables: stay whole when fitting on 1 page; split cleanly with repeated headers across pages when longer
    if (item.block.type === 'table') {
      const tableBlock = item.block;
      const m = computeTableMetrics(tableBlock.table);
      const allRows = tableBlock.table.rows;
      const totalRowsWeight = m.rowLineWeights.reduce((acc, v) => acc + v, 0);
      const wholeTableWeight = m.primaryOverhead + totalRowsWeight + m.noteLines;

      if (usedLines + wholeTableWeight <= MAX_LINES_PER_PAGE) {
        pushBlockToSheet(tableBlock, wholeTableWeight, item, true);
        continue;
      }

      if (usedLines > 0 && wholeTableWeight <= MAX_LINES_PER_PAGE) {
        flushSheet();
        pushBlockToSheet(tableBlock, wholeTableWeight, item, true);
        continue;
      }

      let rowIdx = 0;
      let isPrimary = true;
      const totalRows = allRows.length;

      if (totalRows === 0) {
        if (usedLines > 0 && usedLines + wholeTableWeight > MAX_LINES_PER_PAGE) {
          flushSheet();
        }
        pushBlockToSheet(tableBlock, wholeTableWeight, item, true);
        continue;
      }

      while (rowIdx < totalRows) {
        const overhead = isPrimary ? m.primaryOverhead : m.continuationOverhead;
        const firstRowW = m.rowLineWeights[rowIdx] || 1.3;
        const secondRowW = rowIdx + 1 < totalRows ? m.rowLineWeights[rowIdx + 1] || 1.3 : 0;
        const minNeededHere =
          rowIdx + 1 < totalRows ? overhead + firstRowW + secondRowW : overhead + firstRowW + m.noteLines;

        if (usedLines > 0 && usedLines + minNeededHere > MAX_LINES_PER_PAGE) {
          flushSheet();
          continue;
        }

        const avail = MAX_LINES_PER_PAGE - usedLines;
        let usedInChunk = overhead;
        let endIdx = rowIdx;

        while (endIdx < totalRows) {
          const rw = m.rowLineWeights[endIdx] || 1.3;
          const isFinalRow = endIdx === totalRows - 1;
          const extraNote = isFinalRow ? m.noteLines : 0;
          if (endIdx > rowIdx && usedInChunk + rw + extraNote > avail) {
            break;
          }
          usedInChunk += rw;
          if (isFinalRow) usedInChunk += extraNote;
          endIdx++;
          if (usedInChunk > avail && endIdx === rowIdx + 1) {
            break;
          }
        }

        if (endIdx === rowIdx) {
          usedInChunk += m.rowLineWeights[rowIdx] || 1.3;
          endIdx = rowIdx + 1;
        }

        const hasMoreRows = endIdx < totalRows;
        const chunkBoldRows = (tableBlock.table.boldRows || [])
          .filter((r) => r >= rowIdx && r < endIdx)
          .map((r) => r - rowIdx);
        const chunkBlock: PaginatedBlock = {
          type: 'table',
          indexNumber: tableBlock.indexNumber,
          table: {
            ...tableBlock.table,
            rows: allRows.slice(rowIdx, endIdx),
            boldRows: chunkBoldRows.length > 0 ? chunkBoldRows : undefined,
          },
          isContinuation: !isPrimary,
          hasMoreRows,
        };
        pushBlockToSheet(chunkBlock, usedInChunk, item, isPrimary);
        rowIdx = endIdx;
        if (hasMoreRows) {
          flushSheet();
          isPrimary = false;
        }
      }
      continue;
    }

    const est = estimateBlockLines(item.block);
    // Keep headings paired with at least ~1.5 lines of following content
    const minTrailingRoom =
      item.block.type === 'heading_level_2' || item.block.type === 'heading_level_3' ? 1.5 : 0;
    if (usedLines > 0 && usedLines + est + minTrailingRoom > MAX_LINES_PER_PAGE) {
      flushSheet();
    }
    pushBlockToSheet(item.block, est, item, true);
  }

  flushSheet();

  return {
    sheets,
    tocPositions,
    figPositions,
    tabPositions,
    sectionLineWeights,
    nextPhysicalIndex: physicalIdx,
    nextPageCounter: counter,
  };
}

function chunkIndexEntries<T extends {label: string; page?: string; level?: 1 | 2 | 3 | 4}>(
  entries: T[],
  firstPageMaxLines = 31,
  contPageMaxLines = 35
): T[][] {
  if (entries.length === 0) return [[]];
  const chunks: T[][] = [];
  let current: T[] = [];
  let used = 0;
  let limit = firstPageMaxLines;

  for (const entry of entries) {
    const wrappedLines = wrapTocEntryLines(entry.label, entry.page || '88', entry.level ?? 1);
    const lineWeight = wrappedLines.length + 0.08;
    if (current.length > 0 && used + lineWeight > limit) {
      chunks.push(current);
      current = [];
      used = 0;
      limit = contPageMaxLines;
    }
    current.push(entry);
    used += lineWeight;
  }
  if (current.length > 0 || chunks.length === 0) {
    chunks.push(current);
  }
  return chunks;
}

function runPaginationPass(
  project: TapProject,
  indexSheetCounts: {toc: number; tabs: number; figs: number}
): {
  result: PaginatedDocumentResult;
  neededCounts: {toc: number; tabs: number; figs: number};
} {
  const allSheets: PaginatedSheet[] = [];
  const sectionPageMap: Record<string, string> = {caratula: 'i'};
  const figurePageMap: Record<string, string> = {};
  const tablePageMap: Record<string, string> = {};

  // 1. Carátula (Sheet 1, no visible number; counted as i)
  allSheets.push({
    sheetIndex: 1,
    pageLabel: '',
    numberStyle: 'none',
    blocks: [{type: 'cover'}],
    blockSectionIds: ['caratula'],
    sectionTags: ['caratula'],
  });

  // 2. Página en blanco (Sheet 2, no visible number; counted as ii)
  allSheets.push({
    sheetIndex: 2,
    pageLabel: '',
    numberStyle: 'none',
    blocks: [{type: 'blank'}],
    blockSectionIds: ['blank'],
    sectionTags: ['blank'],
  });

  // 3. Preliminaries (numbering starts from Carátula i & Blank ii, visible Roman starts at iii)
  let physicalIdx = 3;
  let romanCounter = 3;
  const prelimPageMap = new Map<string, string>();

  // Agradecimientos
  const agradBlocks: {block: PaginatedBlock; tocKey?: string; sectionKey?: string}[] = [
    {block: {type: 'title_centered', text: 'Agradecimientos', sizePt: 12}, tocKey: 'Agradecimientos', sectionKey: 'agradecimientos'},
    ...parseSectionParagraphBlocks(project.preliminaries.agradecimientos).map((b) => ({block: b, sectionKey: 'agradecimientos'})),
  ];
  const agradRes = paginateBlockStream(agradBlocks, physicalIdx, 'roman', romanCounter);
  allSheets.push(...agradRes.sheets);
  agradRes.tocPositions.forEach((v, k) => prelimPageMap.set(k, v));
  sectionPageMap.agradecimientos = prelimPageMap.get('Agradecimientos') || toRomanLower(romanCounter);
  physicalIdx = agradRes.nextPhysicalIndex;
  romanCounter = agradRes.nextPageCounter;

  const hasFigs = project.figures.length > 0;
  const hasTabs = project.tables.length > 0;

  // Allocate multi-page placeholders for Índice, Índice de tablas, Índice de figuras
  const indiceSheetIndices: number[] = [];
  const tocCount = Math.max(1, indexSheetCounts.toc);
  for (let i = 0; i < tocCount; i++) {
    const pLabel = toRomanLower(romanCounter);
    if (i === 0) {
      prelimPageMap.set('Índice', pLabel);
      sectionPageMap.indices = pLabel;
    }
    indiceSheetIndices.push(allSheets.length);
    allSheets.push({
      sheetIndex: physicalIdx++,
      pageLabel: pLabel,
      numberStyle: 'roman',
      blocks:
        i === 0
          ? [{type: 'title_centered', text: 'Índice', sizePt: 12}, {type: 'index_toc', entries: []}]
          : [{type: 'index_toc', entries: []}],
      blockSectionIds: i === 0 ? ['indices', 'indices'] : ['indices'],
      sectionTags: ['indices'],
    });
    romanCounter++;
  }

  const indiceTabsSheetIndices: number[] = [];
  if (hasTabs) {
    const tabsCount = Math.max(1, indexSheetCounts.tabs);
    for (let i = 0; i < tabsCount; i++) {
      const pLabel = toRomanLower(romanCounter);
      if (i === 0) prelimPageMap.set('Índice de tablas', pLabel);
      indiceTabsSheetIndices.push(allSheets.length);
      allSheets.push({
        sheetIndex: physicalIdx++,
        pageLabel: pLabel,
        numberStyle: 'roman',
        blocks:
          i === 0
            ? [{type: 'title_centered', text: 'Índice de tablas', sizePt: 12}, {type: 'index_tables', entries: []}]
            : [{type: 'index_tables', entries: []}],
        blockSectionIds: i === 0 ? ['indices', 'indices'] : ['indices'],
        sectionTags: ['indices'],
      });
      romanCounter++;
    }
  }

  const indiceFigsSheetIndices: number[] = [];
  if (hasFigs) {
    const figsCount = Math.max(1, indexSheetCounts.figs);
    for (let i = 0; i < figsCount; i++) {
      const pLabel = toRomanLower(romanCounter);
      if (i === 0) prelimPageMap.set('Índice de figuras', pLabel);
      indiceFigsSheetIndices.push(allSheets.length);
      allSheets.push({
        sheetIndex: physicalIdx++,
        pageLabel: pLabel,
        numberStyle: 'roman',
        blocks:
          i === 0
            ? [{type: 'title_centered', text: 'Índice de figuras', sizePt: 12}, {type: 'index_figures', entries: []}]
            : [{type: 'index_figures', entries: []}],
        blockSectionIds: i === 0 ? ['indices', 'indices'] : ['indices'],
        sectionTags: ['indices'],
      });
      romanCounter++;
    }
  }

  // Resumen
  const resumenBlocks: {block: PaginatedBlock; tocKey?: string; sectionKey?: string}[] = [
    {block: {type: 'title_centered', text: 'Resumen', sizePt: 12}, tocKey: 'Resumen', sectionKey: 'resumen'},
    ...parseSectionParagraphBlocks(project.preliminaries.resumen).map((b) => ({
      block: b,
      sectionKey: 'resumen',
    })),
  ];
  if (project.preliminaries.palabrasClave.length > 0) {
    resumenBlocks.push({
      block: {
        type: 'keywords',
        label: 'Palabras clave:',
        value: project.preliminaries.palabrasClave.join(', '),
      },
      sectionKey: 'resumen',
    });
  }
  const resumenRes = paginateBlockStream(resumenBlocks, physicalIdx, 'roman', romanCounter);
  allSheets.push(...resumenRes.sheets);
  resumenRes.tocPositions.forEach((v, k) => prelimPageMap.set(k, v));
  sectionPageMap.resumen = prelimPageMap.get('Resumen') || '';
  physicalIdx = resumenRes.nextPhysicalIndex;
  romanCounter = resumenRes.nextPageCounter;

  // Abstract
  const abstractBlocks: {block: PaginatedBlock; tocKey?: string; sectionKey?: string}[] = [
    {block: {type: 'title_centered', text: 'Abstract', sizePt: 12}, tocKey: 'Abstract', sectionKey: 'abstract'},
    ...parseSectionParagraphBlocks(project.preliminaries.abstract).map((b) => ({
      block: b,
      sectionKey: 'abstract',
    })),
  ];
  if (project.preliminaries.palabrasClave.length > 0) {
    abstractBlocks.push({
      block: {
        type: 'keywords',
        label: 'Keywords:',
        value: project.preliminaries.palabrasClave.map((k) => k.toLowerCase()).join(', '),
      },
      sectionKey: 'abstract',
    });
  }
  const abstractRes = paginateBlockStream(abstractBlocks, physicalIdx, 'roman', romanCounter);
  allSheets.push(...abstractRes.sheets);
  abstractRes.tocPositions.forEach((v, k) => prelimPageMap.set(k, v));
  sectionPageMap.abstract = prelimPageMap.get('Abstract') || '';
  physicalIdx = abstractRes.nextPhysicalIndex;
  romanCounter = abstractRes.nextPageCounter;

  // Introducción
  const introBlocks: {block: PaginatedBlock; tocKey?: string; sectionKey?: string}[] = [
    {block: {type: 'title_centered', text: 'Introducción', sizePt: 12}, tocKey: 'Introducción', sectionKey: 'introduccion'},
    ...parseSectionParagraphBlocks(project.preliminaries.introduccion).map((b) => ({block: b, sectionKey: 'introduccion'})),
  ];
  const introRes = paginateBlockStream(introBlocks, physicalIdx, 'roman', romanCounter);
  allSheets.push(...introRes.sheets);
  introRes.tocPositions.forEach((v, k) => prelimPageMap.set(k, v));
  sectionPageMap.introduccion = prelimPageMap.get('Introducción') || '';
  physicalIdx = introRes.nextPhysicalIndex;
  romanCounter = introRes.nextPageCounter;

  const prelimPagesCount = romanCounter - 1;

  // 4. Chapters I - V (Correlative Arabic numerals continuing from Preliminaries)
  const bodyStartArabic = romanCounter;
  let arabicCounter = bodyStartArabic;
  let globalFigIdx = 1;
  let globalTabIdx = 1;
  const chapterTocMap = new Map<string, string>();
  const figureIndexEntries: {label: string; page: string; id: string; sectionId: string}[] = [];
  const tableIndexEntries: {label: string; page: string; id: string; sectionId: string}[] = [];
  const chapterPages: Record<1 | 2 | 3 | 4 | 5, number> = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
  const sectionLineWeights = new Map<string, number>();

  const figNumberMap = new Map<string, number>();
  const tabNumberMap = new Map<string, number>();
  const inlineSubheadingsByItem = new Map<string, {key: string; label: string}[]>();

  for (const chapterNum of [1, 2, 3, 4, 5] as const) {
    const meta = CHAPTER_METADATA[chapterNum];
    const unifiedItems = getUnifiedChapterItems(project, chapterNum);

    const stream: {block: PaginatedBlock; tocKey?: string; figNum?: number; tabNum?: number; sectionKey?: string}[] = [
      {
        block: {
          type: 'chapter_title',
          chapterHeading: meta.chapterHeading,
          chapterSubtitle: meta.chapterSubtitle,
          chapterNumber: chapterNum,
        },
        tocKey: `ch_${chapterNum}`,
        sectionKey: `cap_${chapterNum}`,
      },
    ];

    let lastParentHeading = '';
    let prevSectionCode: string | null = null;

    for (const item of unifiedItems) {
      const bodyKey = item.id;
      if (item.parentHeading && item.parentHeading !== lastParentHeading) {
        const parentCode = extractLeadingSectionCode(item.parentHeading);
        const parentGap = shouldAddSectionGap(prevSectionCode, parentCode);
        stream.push({
          block: {type: 'heading_level_2', text: item.parentHeading, spaceBefore: parentGap},
          tocKey: `parent_${chapterNum}_${item.parentHeading}`,
          sectionKey: bodyKey,
        });
        lastParentHeading = item.parentHeading;
        if (parentCode) prevSectionCode = parentCode;
      }

      const fullLabel = `${item.code ? `${item.code} ` : ''}${item.label}`;
      const itemGapBefore = shouldAddSectionGap(prevSectionCode, item.code);
      if (item.level === 3) {
        stream.push({
          block: {type: 'heading_level_3', text: fullLabel, spaceBefore: itemGapBefore},
          tocKey: `item_${bodyKey}`,
          sectionKey: bodyKey,
        });
      } else {
        stream.push({
          block: {type: 'heading_level_2', text: fullLabel, spaceBefore: itemGapBefore},
          tocKey: `item_${bodyKey}`,
          sectionKey: bodyKey,
        });
      }
      if (item.code) prevSectionCode = item.code;

      const pBlocks = parseSectionParagraphBlocks(item.text, {
        itemGap: bodyKey === 'cap1_1_2_2' || bodyKey === 'cap1_1_3_2',
        parentSectionCode: item.code,
      });
      const inlineSubs: {key: string; label: string}[] = [];
      let subCounter = 0;
      for (const pb of pBlocks) {
        if (pb.type === 'heading_level_3') {
          const subKey = `${bodyKey}::sub::${subCounter++}`;
          inlineSubs.push({key: subKey, label: pb.text});
          stream.push({block: pb, tocKey: subKey, sectionKey: bodyKey});
        } else {
          stream.push({block: pb, sectionKey: bodyKey});
        }
      }
      if (inlineSubs.length > 0) {
        inlineSubheadingsByItem.set(bodyKey, inlineSubs);
      }

      const secFigs = project.figures.filter((f) => f.sectionId === bodyKey);
      for (const fig of secFigs) {
        const fNum = globalFigIdx++;
        figNumberMap.set(fig.id, fNum);
        stream.push({
          block: {type: 'figure', indexNumber: fNum, figure: fig},
          figNum: fNum,
          sectionKey: bodyKey,
        });
      }

      const secTabs = project.tables.filter((t) => t.sectionId === bodyKey);
      for (const tab of secTabs) {
        const tNum = globalTabIdx++;
        tabNumberMap.set(tab.id, tNum);
        stream.push({
          block: {type: 'table', indexNumber: tNum, table: tab},
          tabNum: tNum,
          sectionKey: bodyKey,
        });
      }
    }

    const chRes = paginateBlockStream(stream, physicalIdx, 'arabic', arabicCounter);
    allSheets.push(...chRes.sheets);
    chapterPages[chapterNum] = chRes.sheets.length;
    chRes.tocPositions.forEach((v, k) => chapterTocMap.set(k, v));
    chRes.sectionLineWeights.forEach((w, k) => sectionLineWeights.set(k, (sectionLineWeights.get(k) || 0) + w));

    sectionPageMap[`cap_${chapterNum}`] = chRes.tocPositions.get(`ch_${chapterNum}`) || '';
    for (const item of unifiedItems) {
      sectionPageMap[item.id] = chRes.tocPositions.get(`item_${item.id}`) || '';
    }

    for (const fig of project.figures) {
      const fNum = figNumberMap.get(fig.id);
      if (fNum !== undefined && chRes.figPositions.has(fNum)) {
        const fPage = chRes.figPositions.get(fNum)!;
        figurePageMap[fig.id] = fPage;
        figureIndexEntries.push({
          id: fig.id,
          sectionId: fig.sectionId,
          label: `Figura ${fNum}. ${fig.title}`,
          page: fPage,
        });
      }
    }
    for (const tab of project.tables) {
      const tNum = tabNumberMap.get(tab.id);
      if (tNum !== undefined && chRes.tabPositions.has(tNum)) {
        const tPage = chRes.tabPositions.get(tNum)!;
        tablePageMap[tab.id] = tPage;
        tableIndexEntries.push({
          id: tab.id,
          sectionId: tab.sectionId,
          label: `Tabla ${tNum}. ${tab.title}`,
          page: tPage,
        });
      }
    }

    physicalIdx = chRes.nextPhysicalIndex;
    arabicCounter = chRes.nextPageCounter;
  }

  // 5. Referencias (new page after Chapter V)
  const sortedRefs = sortReferencesAlphabetically(project.references);
  const refStream: {block: PaginatedBlock; tocKey?: string; sectionKey?: string}[] = [
    {block: {type: 'title_centered', text: 'Referencias', sizePt: 12}, tocKey: 'referencias', sectionKey: 'referencias'},
    ...sortedRefs.map((ref) => ({
      block: {type: 'reference_item', ref} as PaginatedBlock,
      sectionKey: 'referencias',
    })),
  ];
  const refRes = paginateBlockStream(refStream, physicalIdx, 'arabic', arabicCounter);
  allSheets.push(...refRes.sheets);
  refRes.tocPositions.forEach((v, k) => chapterTocMap.set(k, v));
  sectionPageMap.referencias = refRes.tocPositions.get('referencias') || '';
  physicalIdx = refRes.nextPhysicalIndex;
  arabicCounter = refRes.nextPageCounter;

  // 6. Apéndices (each appendix starts on a new page after Referencias; supports multiple images/sheets per appendix)
  for (const app of project.appendices) {
    const appStream: {block: PaginatedBlock; tocKey?: string; sectionKey?: string}[] = [
      {
        block: {type: 'appendix_header', appendix: app},
        tocKey: `app_${app.id}`,
        sectionKey: `apendice_${app.letter}`,
      },
      ...parseSectionParagraphBlocks(app.content).map((b) => ({block: b, sectionKey: `apendice_${app.letter}`})),
    ];
    for (const img of getAppendixImages(app)) {
      appStream.push({
        block: {
          type: 'appendix_image',
          imageDataUrl: img.dataUrl,
          title: img.caption || app.title,
          caption: img.caption,
        },
        sectionKey: `apendice_${app.letter}`,
      });
    }
    const appRes = paginateBlockStream(appStream, physicalIdx, 'arabic', arabicCounter);
    allSheets.push(...appRes.sheets);
    appRes.tocPositions.forEach((v, k) => chapterTocMap.set(k, v));
    if (!sectionPageMap.apendices) {
      sectionPageMap.apendices = appRes.tocPositions.get(`app_${app.id}`) || '';
    }
    physicalIdx = appRes.nextPhysicalIndex;
    arabicCounter = appRes.nextPageCounter;
  }

  // Assemble TOC entries in exact document order
  const tocEntries: {label: string; page: string; level: 1 | 2 | 3 | 4}[] = [
    {label: 'Carátula', page: 'i', level: 1},
  ];
  for (const title of [
    'Agradecimientos',
    'Índice',
    ...(hasTabs ? ['Índice de tablas'] : []),
    ...(hasFigs ? ['Índice de figuras'] : []),
    'Resumen',
    'Abstract',
    'Introducción',
  ]) {
    tocEntries.push({label: title, page: prelimPageMap.get(title) || '', level: 1});
  }
  for (const chapterNum of [1, 2, 3, 4, 5] as const) {
    const chDefs = TAP_SECTIONS.filter((s) => s.chapterNumber === chapterNum);
    const chTitle = chDefs[0]?.chapterTitle || '';
    tocEntries.push({label: chTitle, page: chapterTocMap.get(`ch_${chapterNum}`) || '', level: 1});
    const unifiedItems = getUnifiedChapterItems(project, chapterNum);
    let lastParent = '';
    for (const item of unifiedItems) {
      if (item.parentHeading && item.parentHeading !== lastParent) {
        tocEntries.push({
          label: item.parentHeading,
          page: chapterTocMap.get(`parent_${chapterNum}_${item.parentHeading}`) || '',
          level: 2,
        });
        lastParent = item.parentHeading;
      }
      const fullLabel = `${item.code ? `${item.code} ` : ''}${item.label}`;
      tocEntries.push({
        label: fullLabel,
        page: chapterTocMap.get(`item_${item.id}`) || '',
        level: item.level as 1 | 2 | 3 | 4,
      });
      const inlineSubs = inlineSubheadingsByItem.get(item.id);
      if (inlineSubs) {
        for (const sub of inlineSubs) {
          tocEntries.push({
            label: sub.label,
            page: chapterTocMap.get(sub.key) || '',
            level: 3,
          });
        }
      }
    }
  }
  tocEntries.push({label: 'Referencias', page: chapterTocMap.get('referencias') || '', level: 1});
  for (const app of project.appendices) {
    const appLabel = `Apéndice ${app.letter}. ${app.title}`;
    tocEntries.push({label: appLabel, page: chapterTocMap.get(`app_${app.id}`) || '', level: 1});
  }

  // Split indices into A4 sheets and inject chunks
  const tocChunks = chunkIndexEntries(tocEntries);
  const tabChunks = hasTabs ? chunkIndexEntries(tableIndexEntries) : [];
  const figChunks = hasFigs ? chunkIndexEntries(figureIndexEntries) : [];

  for (let i = 0; i < indiceSheetIndices.length; i++) {
    const sheetIdx = indiceSheetIndices[i];
    const chunk = tocChunks[i] || [];
    allSheets[sheetIdx].blocks =
      i === 0
        ? [{type: 'title_centered', text: 'Índice', sizePt: 12}, {type: 'index_toc', entries: chunk}]
        : [{type: 'index_toc', entries: chunk}];
  }
  for (let i = 0; i < indiceTabsSheetIndices.length; i++) {
    const sheetIdx = indiceTabsSheetIndices[i];
    const chunk = tabChunks[i] || [];
    allSheets[sheetIdx].blocks =
      i === 0
        ? [{type: 'title_centered', text: 'Índice de tablas', sizePt: 12}, {type: 'index_tables', entries: chunk}]
        : [{type: 'index_tables', entries: chunk}];
  }
  for (let i = 0; i < indiceFigsSheetIndices.length; i++) {
    const sheetIdx = indiceFigsSheetIndices[i];
    const chunk = figChunks[i] || [];
    allSheets[sheetIdx].blocks =
      i === 0
        ? [{type: 'title_centered', text: 'Índice de figuras', sizePt: 12}, {type: 'index_figures', entries: chunk}]
        : [{type: 'index_figures', entries: chunk}];
  }

  const basesExtraWeight = (project.customSections || [])
    .filter((cs) => cs.chapterNumber === 2 && cs.code.startsWith('2.2'))
    .reduce((acc, cs) => acc + (sectionLineWeights.get(cs.id) || 0), 0);

  return {
    result: {
      sheets: allSheets,
      tocEntries,
      figureIndexEntries,
      tableIndexEntries,
      sectionPageMap,
      figurePageMap,
      tablePageMap,
      prelimPagesCount,
      bodyPagesCount: arabicCounter - bodyStartArabic,
      chapterPages,
      basesTeoricasPages: Number((((sectionLineWeights.get('cap2_2_2') || 0) + basesExtraWeight) / MAX_LINES_PER_PAGE).toFixed(1)),
      resultadosPages: Number(((sectionLineWeights.get('cap4_4_1') || 0) / MAX_LINES_PER_PAGE).toFixed(1)),
    },
    neededCounts: {
      toc: tocChunks.length,
      tabs: tabChunks.length,
      figs: figChunks.length,
    },
  };
}

export function paginateTapDocument(project: TapProject): PaginatedDocumentResult {
  void CHAPTER_BODY_KEYS;
  let counts = {
    toc: 1,
    tabs: project.tables.length > 0 ? 1 : 0,
    figs: project.figures.length > 0 ? 1 : 0,
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    const pass = runPaginationPass(project, counts);
    if (
      pass.neededCounts.toc === counts.toc &&
      pass.neededCounts.tabs === counts.tabs &&
      pass.neededCounts.figs === counts.figs
    ) {
      return pass.result;
    }
    counts = pass.neededCounts;
  }

  return runPaginationPass(project, counts).result;
}
