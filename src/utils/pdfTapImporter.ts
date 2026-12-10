import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {createBlankTapProject, formatProjectDisplayName} from '../data/tapTemplate';
import {
  ChapterBodyKey,
  ReferenceAuthor,
  ReferenceType,
  TapAntecedentEntry,
  TapAppendix,
  TapAuthor,
  TapCustomSection,
  TapFigure,
  TapProject,
  TapReference,
  TapTable,
} from '../types/tap';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfImportStats {
  pagesRead: number;
  sectionsPopulated: number;
  customSectionsCreated: number;
  figuresExtracted: number;
  tablesExtracted: number;
  referencesExtracted: number;
  appendicesExtracted: number;
  isScannedLikely: boolean;
}

export interface PdfImportResult {
  project: TapProject;
  stats: PdfImportStats;
}

interface PdfTextSpan {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
}

interface PdfLine {
  text: string;
  spans: PdfTextSpan[];
  x: number;
  y: number;
  fontSize: number;
  pageNum: number;
  pageHeight: number;
}

interface PdfExtractedImage {
  pageNum: number;
  yPdf: number;
  width: number;
  height: number;
  dataUrl: string;
}

const BUILTIN_CODE_TO_KEY: Record<string, ChapterBodyKey> = {
  '1.1': 'cap1_1_1',
  '1.2': 'cap1_1_2',
  '1.2.1': 'cap1_1_2_1',
  '1.2.2': 'cap1_1_2_2',
  '1.3': 'cap1_1_3',
  '1.3.1': 'cap1_1_3_1',
  '1.3.2': 'cap1_1_3_2',
  '1.4': 'cap1_1_4',
  '1.5': 'cap1_1_5',
  '2.1': 'cap2_2_1',
  '2.1.1': 'cap2_2_1_1',
  '2.1.2': 'cap2_2_1_2',
  '2.2': 'cap2_2_2',
  '3.1': 'cap3_3_1',
  '3.2': 'cap3_3_2',
  '3.3': 'cap3_3_3',
  '3.4': 'cap3_3_4',
  '4.1': 'cap4_4_1',
  '5.1': 'cap5_5_1',
  '5.2': 'cap5_5_2',
};

const CHAPTER_SUBTITLES = [
  'determinacion del problema',
  'marco teorico',
  'desarrollo del trabajo',
  'discusion de resultados',
  'conclusiones y recomendaciones',
];

function normalizeAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isRunningPageNumberLine(line: PdfLine): boolean {
  const t = line.text.trim();
  if (!/^([ivxlcdm]+|\d{1,3})$/i.test(t)) return false;
  const nearTop = line.y > line.pageHeight - 58;
  const nearBottom = line.y < 52;
  return nearTop || nearBottom;
}

async function extractPageLines(page: pdfjsLib.PDFPageProxy, pageNum: number): Promise<PdfLine[]> {
  const viewport = page.getViewport({scale: 1});
  const textContent = await page.getTextContent();
  const spans: PdfTextSpan[] = [];

  for (const rawItem of textContent.items) {
    if (!('str' in rawItem) || !rawItem.str) continue;
    const tr = rawItem.transform;
    const x = tr[4] ?? 0;
    const y = tr[5] ?? 0;
    const fontSize = Math.max(8, Math.hypot(tr[0] ?? 12, tr[1] ?? 0));
    spans.push({
      str: rawItem.str,
      x,
      y,
      width: rawItem.width ?? 0,
      fontSize,
    });
  }

  // Group into visual rows by Y tolerance (~3.2pt)
  const rows: PdfTextSpan[][] = [];
  spans.sort((a, b) => b.y - a.y || a.x - b.x);
  for (const sp of spans) {
    const targetRow = rows.find((r) => Math.abs(r[0].y - sp.y) <= 3.2);
    if (targetRow) targetRow.push(sp);
    else rows.push([sp]);
  }

  const lines: PdfLine[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let combined = '';
    let prevEndX = -Infinity;
    for (const sp of row) {
      if (!sp.str) continue;
      if (combined.length > 0 && prevEndX > -Infinity) {
        const gap = sp.x - prevEndX;
        const needsSpace =
          gap > Math.max(1.5, sp.fontSize * 0.16) &&
          !combined.endsWith(' ') &&
          !sp.str.startsWith(' ');
        if (needsSpace) combined += ' ';
      }
      combined += sp.str;
      prevEndX = sp.x + Math.max(sp.width, sp.str.length * sp.fontSize * 0.35);
    }
    const clean = combined.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const avgY = row.reduce((acc, s) => acc + s.y, 0) / row.length;
    const avgSize = row.reduce((acc, s) => acc + s.fontSize, 0) / row.length;
    const lineObj: PdfLine = {
      text: clean,
      spans: row,
      x: row[0].x,
      y: avgY,
      fontSize: avgSize,
      pageNum,
      pageHeight: viewport.height,
    };
    if (!isRunningPageNumberLine(lineObj)) {
      lines.push(lineObj);
    }
  }

  lines.sort((a, b) => b.y - a.y);
  return lines;
}

function getObjectWithTimeout(
  objs: pdfjsLib.PDFPageProxy['objs'],
  name: string,
  timeoutMs = 150
): Promise<unknown> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);
    try {
      objs.get(name, (data: unknown) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(data);
        }
      });
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

function imageObjectToDataUrl(rawImg: unknown): {dataUrl: string; width: number; height: number} | null {
  if (!rawImg || typeof rawImg !== 'object') return null;
  const img = rawImg as {
    width?: number;
    height?: number;
    kind?: number;
    data?: Uint8ClampedArray | Uint8Array;
    bitmap?: ImageBitmap;
  };
  const width = img.width || img.bitmap?.width || 0;
  const height = img.height || img.bitmap?.height || 0;
  if (width < 70 || height < 50) return null;

  const maxW = 1050;
  const scale = width > maxW ? maxW / width : 1;
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return null;

  if (img.bitmap) {
    srcCtx.drawImage(img.bitmap, 0, 0);
  } else if (img.data && img.data.length > 0) {
    const rgba = new Uint8ClampedArray(width * height * 4);
    const totalPx = width * height;
    if (img.kind === pdfjsLib.ImageKind.RGBA_32BPP || img.data.length === totalPx * 4) {
      rgba.set(img.data.subarray(0, totalPx * 4));
    } else if (img.kind === pdfjsLib.ImageKind.RGB_24BPP || img.data.length === totalPx * 3) {
      for (let i = 0, j = 0; i < totalPx; i++, j += 3) {
        rgba[i * 4] = img.data[j];
        rgba[i * 4 + 1] = img.data[j + 1];
        rgba[i * 4 + 2] = img.data[j + 2];
        rgba[i * 4 + 3] = 255;
      }
    } else if (img.kind === pdfjsLib.ImageKind.GRAYSCALE_1BPP) {
      return null;
    } else {
      // Attempt 1-byte grayscale fallback
      if (img.data.length === totalPx) {
        for (let i = 0; i < totalPx; i++) {
          const g = img.data[i];
          rgba[i * 4] = g;
          rgba[i * 4 + 1] = g;
          rgba[i * 4 + 2] = g;
          rgba[i * 4 + 3] = 255;
        }
      } else {
        return null;
      }
    }
    const imageData = new ImageData(rgba, width, height);
    srcCtx.putImageData(imageData, 0, 0);
  } else {
    return null;
  }

  let finalCanvas = srcCanvas;
  if (scale < 1) {
    finalCanvas = document.createElement('canvas');
    finalCanvas.width = outW;
    finalCanvas.height = outH;
    const fCtx = finalCanvas.getContext('2d');
    if (fCtx) {
      fCtx.imageSmoothingEnabled = true;
      fCtx.imageSmoothingQuality = 'high';
      fCtx.drawImage(srcCanvas, 0, 0, outW, outH);
    }
  }

  return {
    dataUrl: finalCanvas.toDataURL('image/png'),
    width: outW,
    height: outH,
  };
}

function multiplyCtm(m1: number[], m2: number[]): number[] {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

async function extractPageImages(page: pdfjsLib.PDFPageProxy, pageNum: number): Promise<PdfExtractedImage[]> {
  const results: PdfExtractedImage[] = [];
  const seenNames = new Set<string>();
  try {
    const opList = await page.getOperatorList();
    let ctm = [1, 0, 0, 1, 0, 0];
    const stack: number[][] = [];

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];
      if (fn === pdfjsLib.OPS.save) {
        stack.push([...ctm]);
      } else if (fn === pdfjsLib.OPS.restore) {
        ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === pdfjsLib.OPS.transform && Array.isArray(args) && args.length >= 6) {
        ctm = multiplyCtm(ctm, args as number[]);
      } else if (fn === pdfjsLib.OPS.paintImageXObject && Array.isArray(args) && typeof args[0] === 'string') {
        const imgName = args[0];
        if (seenNames.has(`${imgName}-${Math.round(ctm[5])}`)) continue;
        seenNames.add(`${imgName}-${Math.round(ctm[5])}`);
        const obj = await getObjectWithTimeout(page.objs, imgName);
        const converted = imageObjectToDataUrl(obj);
        if (converted) {
          results.push({
            pageNum,
            yPdf: ctm[5] + ctm[3] * 0.5,
            width: converted.width,
            height: converted.height,
            dataUrl: converted.dataUrl,
          });
        }
      } else if (fn === pdfjsLib.OPS.paintInlineImageXObject && Array.isArray(args) && args[0]) {
        const converted = imageObjectToDataUrl(args[0]);
        if (converted) {
          results.push({
            pageNum,
            yPdf: ctm[5] + ctm[3] * 0.5,
            width: converted.width,
            height: converted.height,
            dataUrl: converted.dataUrl,
          });
        }
      }
    }
  } catch {
    // Graceful fallback if operator list fails
  }
  return results;
}

async function cropPageRegionAsPng(
  page: pdfjsLib.PDFPageProxy,
  yTopPdf: number,
  yBottomPdf: number
): Promise<string | null> {
  try {
    const scale = 1.6;
    const viewport = page.getViewport({scale});
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = Math.round(viewport.width);
    fullCanvas.height = Math.round(viewport.height);
    const ctx = fullCanvas.getContext('2d');
    if (!ctx) return null;

    await page.render({canvasContext: ctx, viewport, canvas: fullCanvas}).promise;

    const topPx = Math.max(0, Math.round((viewport.height / scale - yTopPdf) * scale));
    const botPx = Math.min(fullCanvas.height, Math.round((viewport.height / scale - yBottomPdf) * scale));
    const cropH = botPx - topPx;
    if (cropH < 45) return null;

    const marginX = Math.round(54 * scale);
    const cropW = Math.max(120, fullCanvas.width - marginX * 2);
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = cropW;
    cropCanvas.height = cropH;
    const cropCtx = cropCanvas.getContext('2d');
    if (!cropCtx) return null;

    cropCtx.drawImage(fullCanvas, marginX, topPx, cropW, cropH, 0, 0, cropW, cropH);
    return cropCanvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

function parsePersonNameLine(raw: string): {apellidos: string; nombres: string} {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.includes(',')) {
    const [sur, nom] = clean.split(',').map((p) => p.trim());
    return {
      apellidos: (sur || '').toUpperCase(),
      nombres: nom || '',
    };
  }
  const tokens = clean.split(/\s+/);
  const upperWords: string[] = [];
  const otherWords: string[] = [];
  for (const tok of tokens) {
    if (otherWords.length === 0 && tok === tok.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(tok)) {
      upperWords.push(tok);
    } else {
      otherWords.push(tok);
    }
  }
  if (upperWords.length > 0 && otherWords.length > 0) {
    return {apellidos: upperWords.join(' '), nombres: otherWords.join(' ')};
  }
  if (tokens.length >= 3) {
    return {
      apellidos: tokens.slice(0, 2).join(' ').toUpperCase(),
      nombres: tokens.slice(2).join(' '),
    };
  }
  return {apellidos: clean.toUpperCase(), nombres: ''};
}

function parseCoverLines(page1Lines: PdfLine[], project: TapProject) {
  const texts = page1Lines.map((l) => l.text.trim()).filter(Boolean);
  if (texts.length === 0) return;

  const findIdx = (re: RegExp) => texts.findIndex((t) => re.test(t));

  const tapIdx = findIdx(/^TRABAJO DE APLICACI[ÓO]N PROFESIONAL/i);
  const paraIdx = findIdx(/^PARA (OBTENER|OPTAR)/i);
  const presIdx = findIdx(/^PRESENTADO POR\s*:?/i);
  const asesIdx = findIdx(/^ASESOR\s*:?/i);

  if (tapIdx > 0) {
    const inst = texts.slice(0, tapIdx);
    if (inst[0]) project.cover.institutionLine1 = inst[0];
    if (inst[1]) project.cover.institutionLine2 = inst.slice(1).join(' ');
  }

  if (tapIdx >= 0 && paraIdx > tapIdx) {
    const titleStr = texts
      .slice(tapIdx + 1, paraIdx)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.$/, '')
      .toUpperCase();
    if (titleStr) {
      project.cover.title = titleStr;
      project.name = formatProjectDisplayName('tap', titleStr);
    }
  }

  if (paraIdx >= 0) {
    const endProg = presIdx > paraIdx ? presIdx : texts.length;
    const progJoined = texts.slice(paraIdx, endProg).join(' ');
    const progMatch = progJoined.match(/T[ÍI]TULO PROFESIONAL T[ÉE]CNICO EN\s+(.+)$/i);
    if (progMatch && progMatch[1]) {
      project.cover.program = progMatch[1].trim().toUpperCase();
    }
  }

  if (presIdx >= 0) {
    const endAuthors = asesIdx > presIdx ? asesIdx : texts.length;
    const authorLines = texts.slice(presIdx + 1, endAuthors).filter((t) => !/^20\d{2}$/.test(t));
    if (authorLines.length > 0) {
      const parsedAuthors: TapAuthor[] = authorLines.map((al, i) => {
        const parsed = parsePersonNameLine(al);
        return {
          id: `auth_imp_${i + 1}`,
          apellidos: parsed.apellidos || 'APELLIDOS',
          nombres: parsed.nombres || 'Nombres',
        };
      });
      project.cover.authors = parsedAuthors;
    }
  }

  if (asesIdx >= 0) {
    const afterAses = texts.slice(asesIdx + 1);
    const yearLine = [...afterAses].reverse().find((t) => /\b(20\d{2})\b/.test(t));
    if (yearLine) {
      const ym = yearLine.match(/\b(20\d{2})\b/);
      if (ym) project.cover.year = ym[1];
    }
    const advCandidates = afterAses.filter((t) => !/^(LIMA\s*[-–]\s*PER[ÚU]|20\d{2})$/i.test(t));
    if (advCandidates.length > 0) {
      let rawAdv = advCandidates[0].trim();
      let grado = '';
      const gradoMatch = rawAdv.match(/^(Ing\.|Mg\.|Dr\.|Dra\.|Lic\.|Mtro\.|Msc\.|Bach\.|Técn\.)\s+(.+)$/i);
      if (gradoMatch) {
        grado = gradoMatch[1];
        rawAdv = gradoMatch[2];
      }
      const parsedAdv = parsePersonNameLine(rawAdv);
      project.cover.advisor = {
        grado,
        apellidos: parsedAdv.apellidos || 'APELLIDOS',
        nombres: parsedAdv.nombres || '',
      };
    }
  }
}

function parseReferenceString(rawRef: string, index: number): TapReference {
  const clean = rawRef.replace(/\s+/g, ' ').trim();
  const urlMatch = clean.match(/(https?:\/\/\S+|doi:\s*\S+)/i);
  const doiOrUrl = urlMatch ? urlMatch[1].replace(/[.,;]+$/, '') : undefined;
  const withoutUrl = urlMatch ? clean.replace(urlMatch[0], '').trim() : clean;

  const yearMatch = withoutUrl.match(/\((19\d{2}|20\d{2}|s\.\s*f\.)(?:,\s*([^)]+))?\)\.\s*/i);
  const year = yearMatch ? yearMatch[1] : '2020';
  const fullDate = yearMatch?.[2] ? `${year}, ${yearMatch[2]}` : undefined;

  let authorPart = withoutUrl;
  let restPart = '';
  if (yearMatch && yearMatch.index !== undefined) {
    authorPart = withoutUrl.slice(0, yearMatch.index).trim().replace(/[.,]+$/, '');
    restPart = withoutUrl.slice(yearMatch.index + yearMatch[0].length).trim();
  }

  // Parse authors vs corporate author
  const hasCommaInitials = /,\s*[A-ZÁÉÍÓÚÑ]\./.test(authorPart);
  let isCorporateAuthor = false;
  let corporateName: string | undefined;
  let authors: ReferenceAuthor[] = [];

  if (hasCommaInitials) {
    // Split multiple authors like "Apellido, N. A. y Apellido2, M." or "Apellido, N., y Apellido2, M."
    const chunks = authorPart
      .replace(/,\s+y\s+/gi, ' | ')
      .replace(/\s+y\s+/gi, ' | ')
      .replace(/\s*&\s*/g, ' | ')
      .split(/\s*\|\s*/);
    const expanded: string[] = [];
    for (const ch of chunks) {
      // Also split "Apellido, A. B., Apellido2, C. D."
      const sub = ch.split(/(?<=\.)\s*,\s*(?=[A-ZÁÉÍÓÚÑ])/);
      expanded.push(...sub);
    }
    authors = expanded
      .map((item) => {
        const commaIdx = item.indexOf(',');
        if (commaIdx === -1) return {apellidos: item.trim(), iniciales: ''};
        return {
          apellidos: item.slice(0, commaIdx).trim(),
          iniciales: item.slice(commaIdx + 1).trim(),
        };
      })
      .filter((a) => a.apellidos);
  } else if (authorPart) {
    isCorporateAuthor = true;
    corporateName = authorPart;
  }

  let type: ReferenceType = 'libro';
  if (/tesis|trabajo de aplicaci[oó]n|disertaci[oó]n/i.test(restPart)) type = 'tesis';
  else if (/ley|decreto|resoluci[oó]n|norma|reglamento/i.test(clean)) type = 'ley';
  else if (/youtube|video/i.test(clean)) type = 'video';
  else if (/\d+\(\d+\)/.test(restPart) || /doi\.org/i.test(clean)) type = 'articulo';
  else if (doiOrUrl && fullDate) type = 'web';
  else if (doiOrUrl) type = 'libro_electronico';

  // Split title and source from restPart
  const dotIdx = restPart.indexOf('. ');
  const title = (dotIdx > 0 ? restPart.slice(0, dotIdx) : restPart || clean).replace(/\.$/, '').trim();
  const sourcePart = dotIdx > 0 ? restPart.slice(dotIdx + 2).replace(/\.$/, '').trim() : '';

  let sourceName = sourcePart;
  let volume: string | undefined;
  let issue: string | undefined;
  let pages: string | undefined;
  const artMatch = sourcePart.match(/^([^,]+),\s*(\d+)(?:\((\d+)\))?(?:,\s*(\d+\s*[-–]\s*\d+))?/);
  if (artMatch && type === 'articulo') {
    sourceName = artMatch[1].trim();
    volume = artMatch[2];
    issue = artMatch[3];
    pages = artMatch[4];
  }

  return {
    id: `ref_imp_${Date.now()}_${index}`,
    type,
    isCorporateAuthor,
    corporateName,
    authors: authors.length > 0 ? authors : [{apellidos: corporateName || 'Autor', iniciales: ''}],
    year,
    fullDate,
    title: title || 'Título de referencia importada',
    sourceName: sourceName || undefined,
    volume,
    issue,
    pages,
    doiOrUrl,
    createdAt: Date.now(),
  };
}

function mergeLinesToParagraphs(lines: PdfLine[]): string {
  if (lines.length === 0) return '';
  const minX = Math.min(...lines.map((l) => l.x));
  const out: string[] = [];
  let buf = '';

  for (let i = 0; i < lines.length; i++) {
    const cur = lines[i];
    const prev = i > 0 ? lines[i - 1] : null;
    const t = cur.text.trim();
    if (!t) continue;

    if (t === '[[espacio]]') {
      if (buf) {
        out.push(buf);
        buf = '';
      }
      out.push('[[espacio]]');
      continue;
    }

    const isListOrQuestion =
      /^(\d+[\.\)]\s+|[-•]\s+|¿|####\s+|###\s+)/.test(t) ||
      /^(Justificaci[oó]n\s+\w+\.|Palabras clave:|Keywords:)/i.test(t);

    const samePage = prev && prev.pageNum === cur.pageNum;
    const verticalGap = samePage ? prev.y - cur.y : 0;
    const hasBigGap = Boolean(samePage && verticalGap > Math.max(25, cur.fontSize * 2.15));
    const hasIndent = cur.x > minX + 14;
    const prevEndedSentence = Boolean(buf && /[.?!:»"]$/.test(buf));
    const startsNewParagraph =
      !buf ||
      isListOrQuestion ||
      hasBigGap ||
      (hasIndent && (prevEndedSentence || !samePage));

    if (startsNewParagraph) {
      if (buf) out.push(buf);
      buf = t;
    } else {
      if (buf.endsWith('-') && /^[a-záéíóúñ]/i.test(t)) {
        buf = buf.slice(0, -1) + t;
      } else {
        buf += ` ${t}`;
      }
    }
  }
  if (buf) out.push(buf);

  return out
    .map((p) => {
      const mJust = p.match(/^(Justificaci[oó]n\s+(?:social|t[ée]cnica|metodol[oó]gica|institucional|econ[oó]mica|operativa)\.)\s*(.+)$/i);
      if (mJust) {
        return `#### ${mJust[1]} ${mJust[2]}`;
      }
      return p;
    })
    .join('\n\n')
    .trim();
}

function parseTableFromLines(rowsLines: PdfLine[]): {headers: string[]; rows: string[][]} | null {
  if (rowsLines.length < 2) return null;

  const parseRowCells = (line: PdfLine): {x: number; text: string}[] => {
    const cells: {x: number; text: string}[] = [];
    let curX = 0;
    let curText = '';
    let prevEnd = -Infinity;
    for (const sp of line.spans) {
      if (!sp.str) continue;
      const gap = sp.x - prevEnd;
      if (curText && prevEnd > -Infinity && gap > Math.max(12, sp.fontSize * 1.15)) {
        cells.push({x: curX, text: curText.trim()});
        curX = sp.x;
        curText = sp.str;
      } else {
        if (!curText) curX = sp.x;
        if (curText && gap > 1.5 && !curText.endsWith(' ') && !sp.str.startsWith(' ')) curText += ' ';
        curText += sp.str;
      }
      prevEnd = sp.x + Math.max(sp.width, sp.str.length * sp.fontSize * 0.38);
    }
    if (curText.trim()) cells.push({x: curX, text: curText.trim()});
    return cells;
  };

  const parsedRows = rowsLines.map(parseRowCells).filter((r) => r.length > 0);
  const maxCols = Math.max(...parsedRows.map((r) => r.length));
  if (maxCols < 2) return null;

  // Find representative column X anchors from the header / widest row
  const headerIdx = parsedRows.findIndex((r) => r.length === maxCols);
  const anchors = parsedRows[headerIdx >= 0 ? headerIdx : 0].map((c) => c.x);

  const normalizeRow = (cells: {x: number; text: string}[]): string[] => {
    const out = new Array(anchors.length).fill('');
    for (const c of cells) {
      let bestIdx = 0;
      let bestDist = Infinity;
      anchors.forEach((ax, idx) => {
        const d = Math.abs(c.x - ax);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      out[bestIdx] = out[bestIdx] ? `${out[bestIdx]} ${c.text}` : c.text;
    }
    return out;
  };

  const headers = normalizeRow(parsedRows[0]).map((h, i) => h || `Columna ${i + 1}`);
  const dataRows: string[][] = [];
  for (let i = 1; i < parsedRows.length; i++) {
    const row = normalizeRow(parsedRows[i]);
    // If first column is empty and it looks like a wrapped continuation of previous row, merge
    if (!row[0] && dataRows.length > 0 && row.filter(Boolean).length === 1) {
      const prev = dataRows[dataRows.length - 1];
      row.forEach((cell, idx) => {
        if (cell) prev[idx] = `${prev[idx]} ${cell}`.trim();
      });
    } else {
      dataRows.push(row);
    }
  }

  return {headers, rows: dataRows};
}

function extractAntecedentsFromSection(
  text: string,
  scope: 'internacional' | 'nacional',
  startIndex: number
): TapAntecedentEntry[] {
  if (!text.trim()) return [];
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim().length > 20);
  const found: TapAntecedentEntry[] = [];
  const citeRe = /([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+y\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+|\s+et\s+al\.)?)\s*\((19\d{2}|20\d{2})\)/;

  paragraphs.forEach((para, idx) => {
    const m = para.match(citeRe);
    if (!m) return;
    const author = m[1].trim();
    const year = m[2];
    if (found.some((a) => a.author === author && a.year === year)) return;
    found.push({
      id: `ant_imp_${scope}_${startIndex + idx}`,
      scope,
      author,
      year,
      countryOrCity: scope === 'internacional' ? 'Extranjero' : 'Perú',
      institution: 'Importado desde PDF',
      title: para.slice(0, 110).replace(/\s+/g, ' ').trim(),
    });
  });

  return found;
}

export async function importTapFromPdfFile(
  file: File,
  onProgress?: (current: number, total: number, stage: string) => void
): Promise<PdfImportResult> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({data: new Uint8Array(buffer)});
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const pageLinesMap = new Map<number, PdfLine[]>();
  const pageImagesMap = new Map<number, PdfExtractedImage[]>();
  const pagesCache = new Map<number, pdfjsLib.PDFPageProxy>();
  let totalChars = 0;

  for (let p = 1; p <= numPages; p++) {
    onProgress?.(p, numPages, `Leyendo página ${p} de ${numPages}...`);
    const page = await pdfDoc.getPage(p);
    pagesCache.set(p, page);
    const lines = await extractPageLines(page, p);
    pageLinesMap.set(p, lines);
    totalChars += lines.reduce((acc, l) => acc + l.text.length, 0);

    // Extract images on pages after cover (page 1 is the institutional emblem cover)
    if (p > 1) {
      const imgs = await extractPageImages(page, p);
      if (imgs.length > 0) pageImagesMap.set(p, imgs);
    }
  }

  const baseName = file.name.replace(/\.pdf$/i, '').trim() || 'TAP Importado';
  const project = createBlankTapProject(baseName);
  // Clear template defaults so only extracted content populates the project
  project.preliminaries = {
    agradecimientos: '',
    resumen: '',
    palabrasClave: [],
    abstract: '',
    introduccion: '',
  };
  (Object.keys(project.sections) as ChapterBodyKey[]).forEach((k) => {
    project.sections[k] = '';
  });
  project.customSections = [];
  project.antecedents = [];
  project.figures = [];
  project.tables = [];
  project.references = [];
  project.appendices = [];

  const isScannedLikely = totalChars < 180;
  const page1Lines = pageLinesMap.get(1) || [];
  parseCoverLines(page1Lines, project);

  // Flatten lines from page 2 onwards
  const bodyLines: PdfLine[] = [];
  for (let p = 2; p <= numPages; p++) {
    bodyLines.push(...(pageLinesMap.get(p) || []));
  }

  type TargetState =
    | {kind: 'none'}
    | {kind: 'skip_index'}
    | {kind: 'prelim'; key: 'agradecimientos' | 'resumen' | 'abstract' | 'introduccion'}
    | {kind: 'section'; key: ChapterBodyKey}
    | {kind: 'custom'; id: string}
    | {kind: 'references'}
    | {kind: 'appendix'; id: string};

  let target: TargetState = {kind: 'none'};
  let targetLines: PdfLine[] = [];
  const customSectionOrderMap = new Map<string, number>();
  const usedImageKeys = new Set<string>();
  const refLinesRaw: PdfLine[] = [];
  let pendingChapterHeader = false;
  let figureSeq = 0;
  let tableSeq = 0;

  const commitTargetBuffer = () => {
    if (targetLines.length === 0) return;

    if (target.kind === 'prelim') {
      const joined = mergeLinesToParagraphs(targetLines);
      if (target.key === 'resumen') {
        const kwMatch = joined.match(/Palabras\s+clave:\s*([^\n]+)/i);
        if (kwMatch) {
          project.preliminaries.palabrasClave = kwMatch[1]
            .split(/[,;]/)
            .map((k) => k.trim().toLowerCase().replace(/\.$/, ''))
            .filter(Boolean)
            .slice(0, 5);
        }
        project.preliminaries.resumen = joined.replace(/\n*Palabras\s+clave:\s*[^\n]+/gi, '').trim();
      } else if (target.key === 'abstract') {
        const kwMatch = joined.match(/Keywords:\s*([^\n]+)/i);
        if (kwMatch && project.preliminaries.palabrasClave.length === 0) {
          project.preliminaries.palabrasClave = kwMatch[1]
            .split(/[,;]/)
            .map((k) => k.trim().toLowerCase().replace(/\.$/, ''))
            .filter(Boolean)
            .slice(0, 5);
        }
        project.preliminaries.abstract = joined.replace(/\n*Keywords:\s*[^\n]+/gi, '').trim();
      } else {
        project.preliminaries[target.key] = joined;
      }
    } else if (target.kind === 'section') {
      const joined = mergeLinesToParagraphs(targetLines);
      project.sections[target.key] = project.sections[target.key]
        ? `${project.sections[target.key]}\n\n${joined}`
        : joined;
    } else if (target.kind === 'custom') {
      const targetId = target.id;
      const joined = mergeLinesToParagraphs(targetLines);
      const cs = project.customSections.find((c) => c.id === targetId);
      if (cs) cs.content = cs.content ? `${cs.content}\n\n${joined}` : joined;
    } else if (target.kind === 'appendix') {
      const targetId = target.id;
      const joined = mergeLinesToParagraphs(targetLines);
      const app = project.appendices.find((a) => a.id === targetId);
      if (app) app.content = app.content ? `${app.content}\n\n${joined}` : joined;
    }

    targetLines = [];
  };

  const getCurrentSectionId = (): string => {
    if (target.kind === 'section') return target.key;
    if (target.kind === 'custom') return target.id;
    return 'cap3_3_4';
  };

  for (let idx = 0; idx < bodyLines.length; idx++) {
    const line = bodyLines[idx];
    const t = line.text.trim();
    const norm = normalizeAccents(t);

    // 1. Detect References heading
    if (/^(referencias|referencias bibliograficas|bibliografia)$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'references'};
      pendingChapterHeader = false;
      continue;
    }

    // 2. Detect Appendix heading
    const appMatch = t.match(/^Ap[ée]ndice\s+([A-Z])(?:\s*[.:-]\s*(.+))?$/i);
    if (appMatch) {
      commitTargetBuffer();
      const letter = appMatch[1].toUpperCase();
      let title = (appMatch[2] || '').trim();
      if (!title && idx + 1 < bodyLines.length && bodyLines[idx + 1].pageNum === line.pageNum) {
        const nextLine = bodyLines[idx + 1].text.trim();
        if (nextLine.length <= 140 && !/^[A-ZÁÉÍÓÚÑ].+\.$/.test(nextLine)) {
          title = nextLine;
          idx++;
        }
      }
      const appId = `app_imp_${letter}_${Date.now()}`;
      const pageImgs = (pageImagesMap.get(line.pageNum) || []).filter(
        (im) => !usedImageKeys.has(`${im.pageNum}:${Math.round(im.yPdf)}`)
      );
      const appImgs = pageImgs.map((im, i) => {
        usedImageKeys.add(`${im.pageNum}:${Math.round(im.yPdf)}`);
        return {
          id: `${appId}_img_${i}_${Date.now()}`,
          dataUrl: im.dataUrl,
        };
      });
      const newApp: TapAppendix = {
        id: appId,
        letter,
        title: title || `Anexo técnico ${letter}`,
        content: '',
        imageDataUrl: appImgs[0]?.dataUrl,
        images: appImgs,
      };
      project.appendices.push(newApp);
      target = {kind: 'appendix', id: appId};
      pendingChapterHeader = false;
      continue;
    }

    if (target.kind === 'appendix') {
      const targetAppId = target.id;
      const extraImgs = (pageImagesMap.get(line.pageNum) || []).filter(
        (im) => !usedImageKeys.has(`${im.pageNum}:${Math.round(im.yPdf)}`)
      );
      if (extraImgs.length > 0) {
        const curApp = project.appendices.find((a) => a.id === targetAppId);
        if (curApp) {
          curApp.images = curApp.images || [];
          extraImgs.forEach((im, i) => {
            usedImageKeys.add(`${im.pageNum}:${Math.round(im.yPdf)}`);
            curApp.images!.push({
              id: `${curApp.id}_img_p${line.pageNum}_${i}`,
              dataUrl: im.dataUrl,
            });
          });
          if (!curApp.imageDataUrl && curApp.images.length > 0) {
            curApp.imageDataUrl = curApp.images[0].dataUrl;
          }
        }
      }
    }

    if (target.kind === 'references') {
      refLinesRaw.push(line);
      continue;
    }

    // 3. Detect Index pages to skip & regenerate cleanly
    if (/^(indice|indice general|indice de tablas|indice de figuras|tabla de contenido)$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'skip_index'};
      pendingChapterHeader = false;
      continue;
    }

    // 4. Detect Preliminaries headings
    if (/^agradecimientos?$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'prelim', key: 'agradecimientos'};
      pendingChapterHeader = false;
      continue;
    }
    if (/^resumen$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'prelim', key: 'resumen'};
      pendingChapterHeader = false;
      continue;
    }
    if (/^abstract$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'prelim', key: 'abstract'};
      pendingChapterHeader = false;
      continue;
    }
    if (/^introduccion$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'prelim', key: 'introduccion'};
      pendingChapterHeader = false;
      continue;
    }

    // 5. Skip standalone Chapter cover lines
    if (/^capitulo\s+[ivx]+(?:\s*[:.-]\s*.*)?$/i.test(norm)) {
      commitTargetBuffer();
      target = {kind: 'none'};
      pendingChapterHeader = true;
      continue;
    }
    if (pendingChapterHeader && CHAPTER_SUBTITLES.includes(norm)) {
      pendingChapterHeader = false;
      continue;
    }
    pendingChapterHeader = false;

    // 6. Detect numbered chapter section headings (e.g., 1.1, 1.2.1, 1.4.1, 2.2.1)
    const secMatch = t.match(/^([1-5]\.\d+(?:\.\d+)*)\.?\s+(.+)$/);
    if (secMatch && secMatch[2].length <= 125 && !secMatch[2].includes('. ')) {
      const code = secMatch[1].replace(/\.$/, '');
      const title = secMatch[2].replace(/\.$/, '').trim();

      const builtInKey = BUILTIN_CODE_TO_KEY[code];
      if (builtInKey) {
        commitTargetBuffer();
        target = {kind: 'section', key: builtInKey};
        continue;
      }

      const chNum = parseInt(code.split('.')[0], 10) as 1 | 2 | 3 | 4 | 5;
      const depth = code.split('.').length;
      const customId = `custom_imp_${code.replace(/\./g, '_')}`;
      let existing = project.customSections.find((cs) => cs.id === customId);
      if (!existing) {
        const order = (customSectionOrderMap.get(String(chNum)) || 0) + 1;
        customSectionOrderMap.set(String(chNum), order);
        existing = {
          id: customId,
          chapterNumber: chNum,
          code,
          title,
          level: depth >= 3 ? 3 : 2,
          content: '',
          order,
        };
        project.customSections.push(existing);
      }
      commitTargetBuffer();
      target = {kind: 'custom', id: existing.id};
      continue;
    }

    // While skipping old static index pages, ignore everything until a real section heading
    if (target.kind === 'skip_index' || target.kind === 'none') {
      continue;
    }

    // 7. Detect Figura N + title + image + Nota.
    const figMatch = t.match(/^Figura\s+(\d+)(?:\s*[.:]\s*(.+))?$/i);
    if (figMatch && (target.kind === 'section' || target.kind === 'custom')) {
      figureSeq++;
      const sectionId = getCurrentSectionId();
      let figTitle = (figMatch[2] || '').trim();
      let scanIdx = idx + 1;
      if (!figTitle) {
        const titleParts: string[] = [];
        while (scanIdx < bodyLines.length && scanIdx <= idx + 3) {
          const cand = bodyLines[scanIdx].text.trim();
          if (/^(Nota\.|Fuente:|Figura\s+\d+|Tabla\s+\d+|[1-5]\.\d+)/i.test(cand)) break;
          titleParts.push(cand);
          scanIdx++;
          if (cand.length < 70 && scanIdx < bodyLines.length && /^Nota\./i.test(bodyLines[scanIdx].text.trim())) {
            break;
          }
        }
        figTitle = titleParts.join(' ').trim() || `Figura ${figMatch[1]}`;
      }
      const titleBottomY = (bodyLines[Math.max(idx, scanIdx - 1)]?.y ?? line.y) - 6;

      let noteStr = 'Elaboración propia.';
      let sourceStr = 'Elaboración propia';
      let noteIdx = -1;
      for (let k = scanIdx; k < Math.min(bodyLines.length, scanIdx + 8); k++) {
        const nt = bodyLines[k].text.trim();
        if (/^Nota\./i.test(nt)) {
          noteIdx = k;
          const noteLines: string[] = [nt.replace(/^Nota\.\s*/i, '')];
          let nk = k + 1;
          while (nk < bodyLines.length && nk <= k + 3) {
            const nextNt = bodyLines[nk].text.trim();
            if (/^(Figura\s+\d+|Tabla\s+\d+|[1-5]\.\d+|Cap[ií]tulo)/i.test(nextNt)) break;
            if (bodyLines[nk].fontSize > 11.2 && !/^Fuente:/i.test(nextNt)) break;
            noteLines.push(nextNt);
            nk++;
          }
          const fullNote = noteLines.join(' ').trim();
          const srcMatch = fullNote.match(/Fuente:\s*(.+)$/i);
          if (srcMatch) {
            sourceStr = srcMatch[1].trim();
            noteStr = fullNote.slice(0, srcMatch.index).trim() || 'Elaboración propia.';
          } else {
            noteStr = fullNote || 'Elaboración propia.';
          }
          idx = nk - 1;
          break;
        }
      }
      if (noteIdx === -1) {
        idx = scanIdx - 1;
      }

      // Match extracted embedded image on the figure's page(s), or crop from page canvas
      const candidatePages = Array.from(
        new Set([line.pageNum, noteIdx >= 0 ? bodyLines[noteIdx].pageNum : line.pageNum])
      );
      let imageDataUrl = '';
      for (const pNum of candidatePages) {
        const imgs = (pageImagesMap.get(pNum) || []).filter(
          (im) => !usedImageKeys.has(`${im.pageNum}:${Math.round(im.yPdf)}`)
        );
        if (imgs.length > 0) {
          imgs.sort((a, b) => Math.abs(line.y - a.yPdf) - Math.abs(line.y - b.yPdf));
          const chosen = imgs[0];
          usedImageKeys.add(`${chosen.pageNum}:${Math.round(chosen.yPdf)}`);
          imageDataUrl = chosen.dataUrl;
          break;
        }
      }

      if (!imageDataUrl && noteIdx >= 0 && bodyLines[noteIdx].pageNum === line.pageNum) {
        const pageProxy = pagesCache.get(line.pageNum);
        if (pageProxy) {
          const topY = titleBottomY;
          const botY = bodyLines[noteIdx].y + 10;
          if (topY - botY > 40) {
            const cropped = await cropPageRegionAsPng(pageProxy, topY, botY);
            if (cropped) imageDataUrl = cropped;
          }
        }
      }

      const fig: TapFigure = {
        id: `fig_imp_${Date.now()}_${figureSeq}`,
        sectionId,
        title: figTitle,
        note: noteStr,
        sourceUrl: sourceStr,
        imageDataUrl,
        createdAt: Date.now(),
      };
      project.figures.push(fig);
      continue;
    }

    // 8. Detect Tabla N + title + rows + Nota.
    const tabMatch = t.match(/^Tabla\s+(\d+)(?:\s*[.:]\s*(.+))?$/i);
    if (tabMatch && (target.kind === 'section' || target.kind === 'custom')) {
      tableSeq++;
      const sectionId = getCurrentSectionId();
      let tabTitle = (tabMatch[2] || '').trim();
      let scanIdx = idx + 1;
      if (!tabTitle && scanIdx < bodyLines.length && !/^(Nota\.|Tabla\s+\d+|[1-5]\.\d+)/i.test(bodyLines[scanIdx].text)) {
        tabTitle = bodyLines[scanIdx].text.trim();
        scanIdx++;
      }
      if (!tabTitle) tabTitle = `Tabla ${tabMatch[1]}`;

      const tableBodyLines: PdfLine[] = [];
      let noteStr = 'Elaboración propia.';
      let k = scanIdx;
      let foundNote = false;
      while (k < bodyLines.length && k < scanIdx + 120) {
        const curT = bodyLines[k].text.trim();
        if (/^Tabla\s+\d+\s*\(continuaci[oó]n\)/i.test(curT)) {
          k++;
          continue;
        }
        if (/^Nota\./i.test(curT)) {
          foundNote = true;
          noteStr = curT.replace(/^Nota\.\s*/i, '').trim() || 'Elaboración propia.';
          k++;
          while (k < bodyLines.length && bodyLines[k].fontSize <= 11.2) {
            const extra = bodyLines[k].text.trim();
            if (/^(Tabla\s+\d+|Figura\s+\d+|[1-5]\.\d+)/i.test(extra)) break;
            noteStr += ` ${extra}`;
            k++;
          }
          break;
        }
        if (/^(Tabla\s+\d+|Figura\s+\d+|[1-5]\.\d+|Cap[ií]tulo|Referencias|Ap[ée]ndice)/i.test(curT)) break;
        tableBodyLines.push(bodyLines[k]);
        k++;
      }

      const parsedTab = parseTableFromLines(tableBodyLines);
      if (parsedTab) {
        const tab: TapTable = {
          id: `tab_imp_${Date.now()}_${tableSeq}`,
          sectionId,
          title: tabTitle,
          headers: parsedTab.headers,
          rows: parsedTab.rows,
          note: noteStr,
          createdAt: Date.now(),
        };
        project.tables.push(tab);
        idx = (foundNote ? k : scanIdx + tableBodyLines.length) - 1;
        continue;
      }
    }

    targetLines.push(line);
  }

  commitTargetBuffer();

  // Parse References cleanly by grouping wrapped lines
  if (refLinesRaw.length > 0) {
    const minRefX = Math.min(...refLinesRaw.map((l) => l.x));
    const groupedRefs: string[] = [];
    let currentRef = '';
    for (const rl of refLinesRaw) {
      const txt = rl.text.trim();
      if (!txt) continue;
      const isAtLeftEdge = rl.x <= minRefX + 12;
      const looksLikeNewRef =
        isAtLeftEdge &&
        Boolean(currentRef) &&
        (/^[A-ZÁÉÍÓÚÑ“"].{1,90}\((19\d{2}|20\d{2}|s\.\s*f\.)/.test(txt) || /[.?!)]$/.test(currentRef) || currentRef.includes('http'));
      if (!currentRef) {
        currentRef = txt;
      } else if (looksLikeNewRef) {
        groupedRefs.push(currentRef);
        currentRef = txt;
      } else {
        currentRef += currentRef.endsWith('-') ? txt : ` ${txt}`;
      }
    }
    if (currentRef) groupedRefs.push(currentRef);
    project.references = groupedRefs.map((raw, i) => parseReferenceString(raw, i));
  }

  // Try extracting línea de investigación from Introducción
  const lineaMatch = project.preliminaries.introduccion.match(
    /l[ií]nea de investigaci[oó]n\s+(?:denominada\s+|de\s+)?[“"]?([^,.”"\n]{6,95})[”"]?/i
  );
  if (lineaMatch && lineaMatch[1]) {
    project.cover.lineaInvestigacion = lineaMatch[1].trim();
  }

  // Extract Antecedents from 2.1.1 and 2.1.2 for Auditoría tracking
  project.antecedents = [
    ...extractAntecedentsFromSection(project.sections.cap2_2_1_1, 'internacional', 1),
    ...extractAntecedentsFromSection(project.sections.cap2_2_1_2, 'nacional', 1),
  ];

  const populatedCount =
    (['agradecimientos', 'resumen', 'abstract', 'introduccion'] as const).filter(
      (k) => project.preliminaries[k].trim().length > 0
    ).length +
    (Object.keys(project.sections) as ChapterBodyKey[]).filter((k) => project.sections[k].trim().length > 0).length;

  return {
    project,
    stats: {
      pagesRead: numPages,
      sectionsPopulated: populatedCount,
      customSectionsCreated: project.customSections.length,
      figuresExtracted: project.figures.length,
      tablesExtracted: project.tables.length,
      referencesExtracted: project.references.length,
      appendicesExtracted: project.appendices.length,
      isScannedLikely,
    },
  };
}
