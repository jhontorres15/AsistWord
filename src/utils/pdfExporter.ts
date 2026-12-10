import {jsPDF} from 'jspdf';
import {saveAs} from 'file-saver';
import {getEmblemImageForDocx} from '../components/IestpffaaEmblem';
import {TapProject} from '../types/tap';
import {formatReferenceRuns} from './apaFormatter';
import {parseInlineStyleRuns} from './richTextParser';
import {PaginatedBlock, PaginatedDocumentResult} from './tapPaginator';

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 25.4;
const CONTENT_W = PAGE_W - MARGIN * 2; // 159.2mm
const INDENT_MM = 12.7; // 1.27 cm
const PT_TO_MM = 0.352778;

function lineH(sizePt: number, mult = 1.5): number {
  return sizePt * PT_TO_MM * mult;
}

interface StyledSegment {
  text: string;
  bold: boolean;
  italic: boolean;
}

function setDocFont(doc: jsPDF, sizePt: number, bold = false, italic = false) {
  const style = bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'normal';
  doc.setFont('helvetica', style);
  doc.setFontSize(sizePt);
  doc.setTextColor(0, 0, 0);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.length;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function getDataUrlImageInfo(dataUrl: string): Promise<{width: number; height: number; format: 'PNG' | 'JPEG'}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const fmt = dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      resolve({width: img.naturalWidth || 600, height: img.naturalHeight || 400, format: fmt});
    };
    img.onerror = () => resolve({width: 600, height: 400, format: 'PNG'});
    img.src = dataUrl;
  });
}

// Render mixed bold/italic runs across wrapped lines with optional first-line indent & justification
function drawStyledParagraph(
  doc: jsPDF,
  segments: StyledSegment[],
  startY: number,
  opts: {
    sizePt?: number;
    lineMult?: number;
    firstLineIndentMm?: number;
    leftIndentMm?: number;
    justify?: boolean;
    justifyLastLine?: boolean;
  } = {}
): number {
  const sizePt = opts.sizePt ?? 12;
  const lh = lineH(sizePt, opts.lineMult ?? 1.5);
  const leftBase = MARGIN + (opts.leftIndentMm ?? 0);
  const firstIndent = opts.firstLineIndentMm ?? 0;

  // Tokenize segments into words & spaces preserving styles
  interface WordToken {
    text: string;
    bold: boolean;
    italic: boolean;
    width: number;
    isSpace: boolean;
  }
  const tokens: WordToken[] = [];
  for (const seg of segments) {
    setDocFont(doc, sizePt, seg.bold, seg.italic);
    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      const isSpace = /^\s+$/.test(part);
      const clean = isSpace ? ' ' : part;
      tokens.push({
        text: clean,
        bold: seg.bold,
        italic: seg.italic,
        width: doc.getTextWidth(clean),
        isSpace,
      });
    }
  }

  // Group tokens into wrapped lines
  const lines: WordToken[][] = [];
  let currentLine: WordToken[] = [];
  let currentW = 0;
  let lineIndex = 0;

  const getMaxW = (idx: number) =>
    PAGE_W - MARGIN - (leftBase + (idx === 0 ? firstIndent : 0));

  for (const tok of tokens) {
    const maxW = getMaxW(lineIndex);
    if (currentLine.length === 0 && tok.isSpace) continue;

    if (currentLine.length > 0 && !tok.isSpace && currentW + tok.width > maxW) {
      // Trim trailing space
      while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [];
      currentW = 0;
      lineIndex++;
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

  if (lines.length === 0) {
    return startY + lh;
  }

  let y = startY;
  lines.forEach((lineTokens, idx) => {
    const xStart = leftBase + (idx === 0 ? firstIndent : 0);
    const availW = PAGE_W - MARGIN - xStart;
    const isLastLine = idx === lines.length - 1;
    const spaceTokens = lineTokens.filter((t) => t.isSpace);
    const wordsWidth = lineTokens.filter((t) => !t.isSpace).reduce((s, t) => s + t.width, 0);
    const naturalSpacesW = spaceTokens.reduce((s, t) => s + t.width, 0);
    const allowLineJustify = !isLastLine || Boolean(opts.justifyLastLine);
    const canJustify = Boolean(opts.justify) && allowLineJustify && spaceTokens.length > 0 && wordsWidth + naturalSpacesW > availW * 0.65;
    const extraPerSpace = canJustify ? Math.max(0, (availW - wordsWidth - naturalSpacesW) / spaceTokens.length) : 0;

    let x = xStart;
    for (const tok of lineTokens) {
      if (tok.isSpace) {
        x += tok.width + extraPerSpace;
        continue;
      }
      setDocFont(doc, sizePt, tok.bold, tok.italic);
      doc.text(tok.text, x, y);
      x += tok.width;
    }
    y += lh;
  });

  return y;
}

function drawCenteredWrapped(
  doc: jsPDF,
  text: string,
  startY: number,
  sizePt: number,
  bold = true,
  italic = false,
  maxWidth = CONTENT_W,
  lineMult = 1.5
): {nextY: number; lineCount: number} {
  setDocFont(doc, sizePt, bold, italic);
  const lines = doc.splitTextToSize(text, maxWidth) as string[];
  const lh = lineH(sizePt, lineMult);
  let y = startY;
  for (const line of lines) {
    doc.text(line, PAGE_W / 2, y, {align: 'center'});
    y += lh;
  }
  return {nextY: y, lineCount: lines.length};
}

function drawTocLine(
  doc: jsPDF,
  label: string,
  page: string,
  y: number,
  level: 1 | 2 | 3 | 4
): number {
  const leftIndent = level === 1 ? 0 : level === 2 ? 6 : level === 3 ? 12 : 18;
  const xLeft = MARGIN + leftIndent;
  const xRight = PAGE_W - MARGIN;
  const lh = lineH(12, 1.5);

  setDocFont(doc, 12, false, false);
  const pageStr = page || '';
  const pageW = doc.getTextWidth(pageStr);

  setDocFont(doc, 12, false, false);
  const maxLabelW = xRight - xLeft - Math.max(pageW + 8, 14);
  const wrapped = doc.splitTextToSize(label, Math.max(40, maxLabelW)) as string[];

  let curY = y;
  wrapped.forEach((line, idx) => {
    setDocFont(doc, 12, false, false);
    doc.text(line, xLeft, curY);
    if (idx === wrapped.length - 1) {
      const labelW = doc.getTextWidth(line);
      const dotsStart = xLeft + labelW + 2;
      const dotsEnd = xRight - pageW - 2;
      if (dotsEnd > dotsStart + 2) {
        setDocFont(doc, 10, false, false);
        const dotW = doc.getTextWidth('.');
        const dotStep = Math.max(dotW * 1.4, 1.6);
        for (let dx = dotsStart; dx < dotsEnd; dx += dotStep) {
          doc.text('.', dx, curY);
        }
      }
      setDocFont(doc, 12, false, false);
      doc.text(pageStr, xRight, curY, {align: 'right'});
    }
    curY += lh;
  });

  return curY;
}

export async function exportTapToPdf(
  project: TapProject,
  paginated: PaginatedDocumentResult,
  options?: {skipDownload?: boolean}
): Promise<{blob: Blob; fileName: string}> {
  const doc = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: 'portrait',
    compress: true,
  });

  const emblemImage = await getEmblemImageForDocx(project.cover.customLogoDataUrl);
  const emblemBase64 = emblemImage ? uint8ToBase64(emblemImage.bytes) : null;

  for (let sIdx = 0; sIdx < paginated.sheets.length; sIdx++) {
    const sheet = paginated.sheets[sIdx];
    if (sIdx > 0) {
      doc.addPage('a4', 'portrait');
    }

    // Top-right page number inside 2.54cm top margin
    if (sheet.pageLabel) {
      setDocFont(doc, 12, false, false);
      doc.text(sheet.pageLabel, PAGE_W - MARGIN, 14, {align: 'right'});
    }

    let y = MARGIN + 3.5;

    for (const block of sheet.blocks) {
      if (y > PAGE_H - MARGIN + 0.5 && block.type !== 'cover' && block.type !== 'blank' && block.type !== 'chapter_title') {
        break;
      }

      switch (block.type) {
        case 'cover': {
          let cy = MARGIN + 5;
          cy = drawCenteredWrapped(doc, project.cover.institutionLine1, cy, 14, true).nextY;
          cy = drawCenteredWrapped(doc, project.cover.institutionLine2, cy, 14, true).nextY;

          // Emblem below institutional header (+2 cm taller)
          cy += 16;
          if (emblemImage && emblemBase64) {
            const emblemH = Math.min(80, Math.max(64, emblemImage.height * 0.264583));
            const emblemW = emblemH * (emblemImage.width / Math.max(1, emblemImage.height));
            doc.addImage(emblemBase64, 'PNG', (PAGE_W - emblemW) / 2, cy, emblemW, emblemH);
            cy += emblemH + 7;
          } else {
            cy += 78;
          }

          cy = drawCenteredWrapped(doc, 'TRABAJO DE APLICACIÓN PROFESIONAL', cy, 14, true).nextY;
          cy += 6; // Explicit space above title
          cy = drawCenteredWrapped(
            doc,
            (project.cover.title || 'TÍTULO DEL TRABAJO DE APLICACIÓN PROFESIONAL').toUpperCase(),
            cy,
            14,
            true
          ).nextY;
          cy += 6; // Explicit space below title
          cy = drawCenteredWrapped(
            doc,
            `PARA OBTENER EL TÍTULO PROFESIONAL TÉCNICO EN ${(project.cover.program || 'PROGRAMA DE ESTUDIOS').toUpperCase()}`,
            cy,
            14,
            true
          ).nextY;

          // Authors & Advisor placed one space below "PARA OBTENER..." (all bold)
          let by = cy + 6.35;
          by = drawCenteredWrapped(doc, 'PRESENTADO POR:', by, 12, true).nextY;
          for (const auth of project.cover.authors) {
            const fullAuthor = `${auth.apellidos.toUpperCase()}, ${auth.nombres}`;
            by = drawCenteredWrapped(doc, fullAuthor, by, 12, true).nextY;
          }

          by += 6.35;
          by = drawCenteredWrapped(doc, 'Asesor:', by, 12, true).nextY;
          const fullAdvisor = `${project.cover.advisor.grado ? `${project.cover.advisor.grado} ` : ''}${project.cover.advisor.apellidos.toUpperCase()} ${project.cover.advisor.nombres}`.trim();
          drawCenteredWrapped(doc, fullAdvisor, by, 12, true);

          drawCenteredWrapped(doc, (project.cover.year || '2026').toUpperCase(), PAGE_H - MARGIN - 2, 14, true);
          break;
        }

        case 'blank':
          break;

        case 'spacer':
          y += lineH(12, 1.5);
          break;

        case 'chapter_title': {
          const midY = PAGE_H * 0.43;
          const res1 = drawCenteredWrapped(doc, block.chapterHeading, midY, 14, true);
          drawCenteredWrapped(doc, block.chapterSubtitle, res1.nextY + 5, 14, true);
          break;
        }

        case 'title_centered': {
          const sz = block.sizePt ?? 12;
          const res = drawCenteredWrapped(doc, block.text, y, sz, true);
          y = res.nextY + 4;
          break;
        }

        case 'heading_level_2': {
          y += block.spaceBefore ? 6.5 : 1.5;
          const res = drawStyledParagraph(doc, [{text: block.text, bold: true, italic: false}], y, {
            sizePt: 12,
            justify: false,
          });
          y = res + 1;
          break;
        }

        case 'heading_level_3': {
          y += block.spaceBefore ? 6.5 : 1.5;
          const res = drawStyledParagraph(doc, [{text: block.text, bold: true, italic: true}], y, {
            sizePt: 12,
            justify: false,
          });
          y = res + 1;
          break;
        }

        case 'heading_inline_p': {
          const runs = parseInlineStyleRuns(block.text).map((r) => ({
            text: r.text,
            bold: Boolean(r.bold),
            italic: Boolean(r.italic),
          }));
          y = drawStyledParagraph(
            doc,
            [{text: `${block.heading} `, bold: true, italic: false}, ...runs],
            y,
            {sizePt: 12, firstLineIndentMm: INDENT_MM, justify: true}
          );
          break;
        }

        case 'paragraph': {
          const runs = parseInlineStyleRuns(block.text).map((r) => ({
            text: r.text,
            bold: Boolean(r.bold),
            italic: Boolean(r.italic),
          }));
          y = drawStyledParagraph(doc, runs, y, {
            sizePt: 12,
            firstLineIndentMm: block.indent ? INDENT_MM : 0,
            justify: block.align === 'justify',
            justifyLastLine: Boolean(block.continuedToNextPage),
          });
          if (block.spaceAfter) y += 4.5;
          break;
        }

        case 'list_item': {
          const runs = parseInlineStyleRuns(block.text).map((r) => ({
            text: r.text,
            bold: Boolean(r.bold),
            italic: Boolean(r.italic),
          }));
          setDocFont(doc, 12, false, false);
          doc.text(block.marker, MARGIN + INDENT_MM, y);
          y = drawStyledParagraph(doc, runs, y, {
            sizePt: 12,
            leftIndentMm: INDENT_MM + 6.3,
            justify: true,
          });
          if (block.spaceAfter) y += 4.5;
          break;
        }

        case 'long_quote': {
          const runs = parseInlineStyleRuns(block.text).map((r) => ({
            text: r.text,
            bold: Boolean(r.bold),
            italic: Boolean(r.italic),
          }));
          y = drawStyledParagraph(doc, runs, y, {
            sizePt: 12,
            leftIndentMm: INDENT_MM,
            justify: true,
            justifyLastLine: Boolean(block.continuedToNextPage),
          });
          break;
        }

        case 'keywords': {
          y += 4;
          y = drawStyledParagraph(
            doc,
            [
              {text: `${block.label} `, bold: false, italic: true},
              {text: block.value, bold: false, italic: false},
            ],
            y,
            {sizePt: 12, justify: false}
          );
          break;
        }

        case 'index_toc': {
          for (const entry of block.entries) {
            if (y > PAGE_H - MARGIN - 4) break;
            y = drawTocLine(doc, entry.label, entry.page, y, entry.level);
          }
          break;
        }

        case 'index_figures':
        case 'index_tables': {
          for (const entry of block.entries) {
            if (y > PAGE_H - MARGIN - 4) break;
            y = drawTocLine(doc, entry.label, entry.page, y, 1);
          }
          break;
        }

        case 'figure': {
          y += 2;
          y = drawStyledParagraph(doc, [{text: `Figura ${block.indexNumber}`, bold: true, italic: false}], y, {
            sizePt: 12,
          });
          y = drawStyledParagraph(doc, [{text: block.figure.title, bold: false, italic: true}], y, {
            sizePt: 11,
            lineMult: 1.35,
          });
          if (block.figure.imageDataUrl) {
            try {
              const info = await getDataUrlImageInfo(block.figure.imageDataUrl);
              const maxImgH = Math.min(72, Math.max(25, PAGE_H - MARGIN - y - 16));
              const maxImgW = CONTENT_W;
              const pxToMm = 0.264583;
              const rawW = info.width * pxToMm;
              const rawH = info.height * pxToMm;
              const scale = Math.min(maxImgW / Math.max(1, rawW), maxImgH / Math.max(1, rawH), 1);
              const targetW = rawW * scale;
              const targetH = rawH * scale;
              doc.addImage(
                block.figure.imageDataUrl,
                info.format,
                (PAGE_W - targetW) / 2,
                y,
                targetW,
                targetH
              );
              y += targetH + 4;
            } catch {
              // Skip invalid image cleanly
            }
          }
          y = drawStyledParagraph(
            doc,
            [
              {text: 'Nota. ', bold: false, italic: true},
              {text: `${block.figure.note} Fuente: ${block.figure.sourceUrl}`, bold: false, italic: false},
            ],
            y,
            {sizePt: 10, lineMult: 1.3, justify: true}
          );
          y += 2;
          break;
        }

        case 'table': {
          y += 2;
          const label = `Tabla ${block.indexNumber}${block.isContinuation ? ' (continuación)' : ''}`;
          y = drawStyledParagraph(doc, [{text: label, bold: true, italic: false}], y, {
            sizePt: 12,
          });
          if (!block.isContinuation) {
            y = drawStyledParagraph(doc, [{text: block.table.title, bold: false, italic: true}], y, {
              sizePt: 11,
              lineMult: 1.35,
            });
          }

          const colCount = Math.max(1, block.table.headers.length);
          const colW = CONTENT_W / colCount;
          const cellPadX = 2;
          const rowFontSize = 11;
          const rowLh = lineH(rowFontSize, 1.3);

          const boldSet = new Set(block.table.boldRows || []);

          const drawTableRow = (cells: string[], isHeader: boolean, isBold: boolean, isLast: boolean) => {
            setDocFont(doc, rowFontSize, isHeader || isBold, false);
            const wrappedCells = cells.map((c) => doc.splitTextToSize(c || '', Math.max(12, colW - cellPadX * 2)) as string[]);
            const maxLines = Math.max(1, ...wrappedCells.map((wc) => wc.length));
            const rowH = maxLines * rowLh + 3;

            const topEdge = y - 3.5;
            if (isHeader) {
              doc.setDrawColor(0, 0, 0);
              doc.setLineWidth(0.45);
              doc.line(MARGIN, topEdge, PAGE_W - MARGIN, topEdge);
            }

            wrappedCells.forEach((wc, ci) => {
              const cx = MARGIN + ci * colW + cellPadX;
              wc.forEach((line, li) => {
                doc.text(line, cx, y + li * rowLh);
              });
            });

            const bottomEdge = topEdge + rowH;
            if (isHeader) {
              doc.setLineWidth(0.35);
              doc.line(MARGIN, bottomEdge, PAGE_W - MARGIN, bottomEdge);
            } else if (isLast) {
              doc.setLineWidth(0.45);
              doc.line(MARGIN, bottomEdge, PAGE_W - MARGIN, bottomEdge);
            }

            y = bottomEdge + 3.5;
          };

          y += 2;
          drawTableRow(block.table.headers, true, true, block.table.rows.length === 0);
          block.table.rows.forEach((r, ri) => {
            drawTableRow(r, false, boldSet.has(ri), ri === block.table.rows.length - 1);
          });

          if (!block.hasMoreRows && block.table.note.trim()) {
            y = drawStyledParagraph(
              doc,
              [
                {text: 'Nota. ', bold: false, italic: true},
                {text: block.table.note, bold: false, italic: false},
              ],
              y,
              {sizePt: 10, lineMult: 1.3, justify: true}
            );
          }
          y += 2;
          break;
        }

        case 'reference_item': {
          const runs = formatReferenceRuns(block.ref).map((r) => ({
            text: r.text,
            bold: Boolean(r.bold),
            italic: Boolean(r.italic),
          }));
          // Hanging indent 1.27cm + espacio entre referencias
          y = drawStyledParagraph(doc, runs, y, {
            sizePt: 12,
            leftIndentMm: INDENT_MM,
            firstLineIndentMm: -INDENT_MM,
            justify: true,
          });
          y += 4.5;
          break;
        }

        case 'appendix_header': {
          y = drawCenteredWrapped(doc, `Apéndice ${block.appendix.letter}`, y, 12, true).nextY;
          y = drawCenteredWrapped(doc, block.appendix.title, y, 12, true).nextY + 4;
          break;
        }

        case 'appendix_image': {
          try {
            const info = await getDataUrlImageInfo(block.imageDataUrl);
            const reserveCaption = block.caption ? 10 : 6;
            const maxImgH = Math.min(110, Math.max(30, PAGE_H - MARGIN - y - reserveCaption));
            const pxToMm = 0.264583;
            const rawW = info.width * pxToMm;
            const rawH = info.height * pxToMm;
            const scale = Math.min(CONTENT_W / Math.max(1, rawW), maxImgH / Math.max(1, rawH), 1);
            const targetW = rawW * scale;
            const targetH = rawH * scale;
            doc.addImage(block.imageDataUrl, info.format, (PAGE_W - targetW) / 2, y, targetW, targetH);
            y += targetH + 4;
            if (block.caption) {
              y = drawCenteredWrapped(doc, block.caption, y, 10, false, true, CONTENT_W, 1.3).nextY + 2;
            }
          } catch {
            // Skip invalid appendix image cleanly
          }
          break;
        }
      }
    }
  }

  const blob = doc.output('blob');
  const safeName = (project.name || 'TAP_IESTPFFAA')
    .replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const fileName = `${safeName || 'TAP_IESTPFFAA'}.pdf`;
  if (!options?.skipDownload) {
    saveAs(blob, fileName);
  }
  return {blob, fileName};
}
