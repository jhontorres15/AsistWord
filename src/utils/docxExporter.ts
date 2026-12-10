import {
  AlignmentType,
  BorderStyle,
  Document,
  Header,
  ImageRun,
  LeaderType,
  NumberFormat,
  Packer,
  PageNumber,
  Paragraph,
  SectionType,
  Table,
  TableCell,
  TableRow,
  TabStopPosition,
  TabStopType,
  TextRun,
  WidthType,
} from 'docx';
import {saveAs} from 'file-saver';
import {CHAPTER_METADATA} from '../data/tapTemplate';
import {TapProject} from '../types/tap';
import {formatReferenceRuns, sortReferencesAlphabetically} from './apaFormatter';
import {parseInlineStyleRuns} from './richTextParser';
import {
  extractLeadingSectionCode,
  getAppendixImages,
  getUnifiedChapterItems,
  PaginatedDocumentResult,
  parseSectionParagraphBlocks,
  shouldAddSectionGap,
} from './tapPaginator';
import {dataUrlToUint8Array, getEmblemImageForDocx, getImageDimensions} from '../components/IestpffaaEmblem';

// A4 dimensions & 2.54cm margins in twips (1cm ≈ 567 twips; 2.54cm = 1440 twips; 1.27cm = 720 twips)
const A4_WIDTH = 11906;
const A4_HEIGHT = 16838;
const MARGIN_TWIPS = 1440;
const INDENT_TWIPS = 720;
const LINE_SPACING_1_5 = 360; // 240 * 1.5

const BASE_PAGE_PROPS = {
  size: {width: A4_WIDTH, height: A4_HEIGHT},
  margin: {
    top: MARGIN_TWIPS,
    bottom: MARGIN_TWIPS,
    left: MARGIN_TWIPS,
    right: MARGIN_TWIPS,
    header: 720,
    footer: 720,
  },
};

function makeRun(text: string, opts: {sizePt?: number; bold?: boolean; italics?: boolean} = {}): TextRun {
  return new TextRun({
    text,
    font: 'Arial',
    size: (opts.sizePt ?? 12) * 2,
    bold: opts.bold,
    italics: opts.italics,
    color: '000000',
  });
}

function makeHeaderWithPageNumber(): Header {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: {before: 0, after: 0},
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: 'Arial',
            size: 24,
            color: '000000',
          }),
        ],
      }),
    ],
  });
}

function makeCenteredTitle(text: string, sizePt = 12, spaceAfter = 240, pageBreakBefore = false): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    pageBreakBefore,
    spacing: {before: 0, after: spaceAfter, line: LINE_SPACING_1_5},
    children: [makeRun(text, {sizePt, bold: true})],
  });
}

function makeInlineRuns(text: string, sizePt = 12): TextRun[] {
  return parseInlineStyleRuns(text).map((r) =>
    makeRun(r.text, {sizePt, bold: r.bold, italics: r.italic})
  );
}

function makeBodyParagraph(
  text: string,
  indent = true,
  align: 'justify' | 'left' = 'justify',
  spaceAfterTwips = 0
): Paragraph {
  return new Paragraph({
    alignment: align === 'justify' ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
    indent: indent ? {firstLine: INDENT_TWIPS} : undefined,
    spacing: {before: 0, after: spaceAfterTwips, line: LINE_SPACING_1_5},
    children: makeInlineRuns(text),
  });
}

function makeSectionTextParagraphs(
  rawText: string,
  options: {
    firstLineNoIndent?: boolean;
    defaultAlign?: 'justify' | 'left';
    itemGap?: boolean;
    parentSectionCode?: string;
  } = {}
): Paragraph[] {
  const blocks = parseSectionParagraphBlocks(rawText, options);
  return blocks.map((b) => {
    if (b.type === 'spacer') {
      return new Paragraph({
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [makeRun('')],
      });
    }
    if (b.type === 'long_quote') {
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {left: INDENT_TWIPS},
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: makeInlineRuns(b.text),
      });
    }
    if (b.type === 'heading_level_3') {
      return new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {before: b.spaceBefore ? 320 : 80, after: 40, line: LINE_SPACING_1_5},
        children: [makeRun(b.text, {bold: true, italics: true})],
      });
    }
    if (b.type === 'heading_inline_p') {
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {firstLine: INDENT_TWIPS},
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [makeRun(`${b.heading} `, {bold: true}), ...makeInlineRuns(b.text)],
      });
    }
    if (b.type === 'list_item') {
      return new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {left: INDENT_TWIPS + 360, hanging: 360},
        spacing: {before: 0, after: b.spaceAfter ? 220 : 0, line: LINE_SPACING_1_5},
        children: [makeRun(`${b.marker} `), ...makeInlineRuns(b.text)],
      });
    }
    if (b.type === 'paragraph') {
      return makeBodyParagraph(b.text, b.indent, b.align, b.spaceAfter ? 220 : 0);
    }
    return makeBodyParagraph('');
  });
}

function makeTocLine(label: string, page: string, level: 1 | 2 | 3 | 4): Paragraph {
  const leftIndent = level === 1 ? 0 : level === 2 ? 360 : level === 3 ? 720 : 1080;
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: leftIndent ? {left: leftIndent} : undefined,
    tabStops: [{type: TabStopType.RIGHT, position: TabStopPosition.MAX, leader: LeaderType.DOT}],
    spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
    children: [makeRun(label, {bold: false}), new TextRun({text: '\t'}), makeRun(page)],
  });
}

function makeApaTable(headers: string[], rows: string[][], boldRows?: number[]): Table {
  const noBorder = {style: BorderStyle.NONE, size: 0, color: 'FFFFFF'};
  const topBorder = {style: BorderStyle.SINGLE, size: 12, color: '000000'};
  const thinBorder = {style: BorderStyle.SINGLE, size: 6, color: '000000'};
  const boldSet = new Set(boldRows || []);

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: headers.map(
      (h) =>
        new TableCell({
          borders: {
            top: topBorder,
            bottom: thinBorder,
            left: noBorder,
            right: noBorder,
          },
          children: [
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: {before: 40, after: 40, line: 276},
              children: [makeRun(h, {sizePt: 11, bold: true})],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (row, rIdx) => {
      const isBoldRow = boldSet.has(rIdx);
      return new TableRow({
        cantSplit: true,
        children: row.map(
          (cell) =>
            new TableCell({
              borders: {
                top: noBorder,
                bottom: rIdx === rows.length - 1 ? topBorder : noBorder,
                left: noBorder,
                right: noBorder,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: {before: 40, after: 40, line: 276},
                  children: [makeRun(cell, {sizePt: 11, bold: isBoldRow})],
                }),
              ],
            })
        ),
      });
    }
  );

  return new Table({
    width: {size: 100, type: WidthType.PERCENTAGE},
    borders: {
      top: topBorder,
      bottom: topBorder,
      left: noBorder,
      right: noBorder,
      insideHorizontal: noBorder,
      insideVertical: noBorder,
    },
    rows: [headerRow, ...bodyRows],
  });
}

export async function exportTapToDocx(
  project: TapProject,
  paginated: PaginatedDocumentResult,
  options?: {skipDownload?: boolean}
): Promise<{blob: Blob; fileName: string}> {
  const emblemImage = await getEmblemImageForDocx(project.cover.customLogoDataUrl);

  // Section 1: Carátula (sin numeración visible; contabilizada como i)
  const coverChildren: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun(project.cover.institutionLine1, {sizePt: 14, bold: true})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun(project.cover.institutionLine2, {sizePt: 14, bold: true})],
    }),
  ];

  if (emblemImage) {
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 1020, after: 240},
        children: [
          new ImageRun({
            data: emblemImage.bytes,
            transformation: {width: emblemImage.width, height: emblemImage.height},
            type: 'png',
          }),
        ],
      })
    );
  }

  coverChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 120, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun('TRABAJO DE APLICACIÓN PROFESIONAL', {sizePt: 14, bold: true})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun('', {sizePt: 14})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun(project.cover.title.toUpperCase(), {sizePt: 14, bold: true})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun('', {sizePt: 14})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 240, line: LINE_SPACING_1_5},
      children: [makeRun(`PARA OBTENER EL TÍTULO PROFESIONAL TÉCNICO EN ${project.cover.program.toUpperCase()}`, {sizePt: 14, bold: true})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 120, after: 80, line: LINE_SPACING_1_5},
      children: [makeRun('PRESENTADO POR:', {sizePt: 12, bold: true})],
    })
  );

  for (const auth of project.cover.authors) {
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [
          makeRun(`${auth.apellidos.toUpperCase()}, `, {sizePt: 12, bold: true}),
          makeRun(auth.nombres, {sizePt: 12, bold: true}),
        ],
      })
    );
  }

  coverChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 360, after: 40, line: LINE_SPACING_1_5},
      children: [makeRun('Asesor:', {sizePt: 12, bold: true})],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 220, line: LINE_SPACING_1_5},
      children: [
        makeRun(
          `${project.cover.advisor.grado ? `${project.cover.advisor.grado} ` : ''}${project.cover.advisor.apellidos.toUpperCase()} `,
          {sizePt: 12, bold: true}
        ),
        makeRun(project.cover.advisor.nombres, {sizePt: 12, bold: true}),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 160, after: 0, line: LINE_SPACING_1_5},
      children: [makeRun(project.cover.year.toUpperCase(), {sizePt: 14, bold: true})],
    })
  );

  // Section 2: Página en blanco (sin numeración visible)
  const blankChildren: Paragraph[] = [new Paragraph({children: [makeRun('')]})];

  // Section 3: Preliminares (Roman lowercase i, ii, iii...)
  const prelimChildren: Paragraph[] = [
    makeCenteredTitle('Agradecimientos', 12, 240),
    ...makeSectionTextParagraphs(project.preliminaries.agradecimientos),
    makeCenteredTitle('Índice', 12, 240, true),
    ...paginated.tocEntries.map((e) => makeTocLine(e.label, e.page, e.level)),
  ];

  if (paginated.tableIndexEntries.length > 0) {
    prelimChildren.push(
      makeCenteredTitle('Índice de tablas', 12, 240, true),
      ...paginated.tableIndexEntries.map((e) => makeTocLine(e.label, e.page, 1))
    );
  }

  if (paginated.figureIndexEntries.length > 0) {
    prelimChildren.push(
      makeCenteredTitle('Índice de figuras', 12, 240, true),
      ...paginated.figureIndexEntries.map((e) => makeTocLine(e.label, e.page, 1))
    );
  }

  prelimChildren.push(
    makeCenteredTitle('Resumen', 12, 240, true),
    ...makeSectionTextParagraphs(project.preliminaries.resumen)
  );
  if (project.preliminaries.palabrasClave.length > 0) {
    prelimChildren.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {before: 180, after: 0, line: LINE_SPACING_1_5},
        children: [
          makeRun('Palabras clave: ', {italics: true}),
          makeRun(project.preliminaries.palabrasClave.join(', ')),
        ],
      })
    );
  }

  prelimChildren.push(
    makeCenteredTitle('Abstract', 12, 240, true),
    ...makeSectionTextParagraphs(project.preliminaries.abstract)
  );
  if (project.preliminaries.palabrasClave.length > 0) {
    prelimChildren.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: {before: 180, after: 0, line: LINE_SPACING_1_5},
        children: [
          makeRun('Keywords: ', {italics: true}),
          makeRun(project.preliminaries.palabrasClave.map((k) => k.toLowerCase()).join(', ')),
        ],
      })
    );
  }

  prelimChildren.push(
    makeCenteredTitle('Introducción', 12, 240, true),
    ...makeSectionTextParagraphs(project.preliminaries.introduccion)
  );

  // Section 4: Cuerpo (Capítulos I-V, Referencias, Apéndices) en arábigos correlativos tras preliminares
  const bodyChildren: (Paragraph | Table)[] = [];
  let globalFigIdx = 1;
  let globalTabIdx = 1;

  for (const chapterNum of [1, 2, 3, 4, 5] as const) {
    const meta = CHAPTER_METADATA[chapterNum];
    const unifiedItems = getUnifiedChapterItems(project, chapterNum);

    // Portada de capítulo en página propia (centrada vertical y horizontalmente, Arial 14 negrita)
    for (let s = 0; s < 13; s++) {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          pageBreakBefore: chapterNum > 1 && s === 0,
          spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
          children: [makeRun('', {sizePt: 14})],
        })
      );
    }
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 0, after: 420, line: LINE_SPACING_1_5},
        children: [makeRun(meta.chapterHeading, {sizePt: 14, bold: true})],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [makeRun(meta.chapterSubtitle, {sizePt: 14, bold: true})],
      })
    );

    let lastParent = '';
    let prevSectionCode: string | null = null;
    let needsBodyPageBreak = true;
    for (const item of unifiedItems) {
      const bodyKey = item.id;
      if (item.parentHeading && item.parentHeading !== lastParent) {
        const parentCode = extractLeadingSectionCode(item.parentHeading);
        const addParentGap = !needsBodyPageBreak && shouldAddSectionGap(prevSectionCode, parentCode);
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            pageBreakBefore: needsBodyPageBreak,
            spacing: {before: needsBodyPageBreak ? 0 : addParentGap ? 320 : 80, after: 60, line: LINE_SPACING_1_5},
            children: [makeRun(item.parentHeading, {bold: true})],
          })
        );
        needsBodyPageBreak = false;
        lastParent = item.parentHeading;
        if (parentCode) prevSectionCode = parentCode;
      }

      const fullLabel = `${item.code ? `${item.code} ` : ''}${item.label}`;
      const addItemGap = !needsBodyPageBreak && shouldAddSectionGap(prevSectionCode, item.code);
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          pageBreakBefore: needsBodyPageBreak,
          spacing: {before: needsBodyPageBreak ? 0 : addItemGap ? 320 : 80, after: 60, line: LINE_SPACING_1_5},
          children: [makeRun(fullLabel, {bold: true, italics: item.level === 3})],
        })
      );
      needsBodyPageBreak = false;
      if (item.code) prevSectionCode = item.code;

      bodyChildren.push(
        ...makeSectionTextParagraphs(item.text, {
          itemGap: bodyKey === 'cap1_1_2_2' || bodyKey === 'cap1_1_3_2',
          parentSectionCode: item.code,
        })
      );

      const secFigs = project.figures.filter((f) => f.sectionId === bodyKey);
      for (const fig of secFigs) {
        const fNum = globalFigIdx++;
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: {before: 180, after: 0, line: LINE_SPACING_1_5},
            children: [makeRun(`Figura ${fNum}`, {bold: true})],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: {before: 0, after: 120, line: LINE_SPACING_1_5},
            children: [makeRun(fig.title, {sizePt: 11, italics: true})],
          })
        );
        if (fig.imageDataUrl) {
          try {
            const imgBytes = await dataUrlToUint8Array(fig.imageDataUrl);
            const dims = await getImageDimensions(fig.imageDataUrl);
            const maxW = 450;
            const maxH = 290;
            const scale = Math.min(maxW / Math.max(1, dims.width), maxH / Math.max(1, dims.height), 1);
            const targetW = Math.max(120, Math.round(dims.width * scale));
            const targetH = Math.max(80, Math.round(dims.height * scale));
            const imgType = fig.imageDataUrl.includes('image/png') ? 'png' : 'jpg';
            bodyChildren.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {before: 60, after: 60},
                children: [
                  new ImageRun({
                    data: imgBytes,
                    transformation: {width: targetW, height: targetH},
                    type: imgType,
                  }),
                ],
              })
            );
          } catch {
            // Skip invalid image bytes cleanly
          }
        }
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: {before: 60, after: 180, line: 276},
            children: [
              makeRun('Nota. ', {sizePt: 10, italics: true}),
              makeRun(`${fig.note} Fuente: ${fig.sourceUrl}`, {sizePt: 10}),
            ],
          })
        );
      }

      const secTabs = project.tables.filter((t) => t.sectionId === bodyKey);
      for (const tab of secTabs) {
        const tNum = globalTabIdx++;
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: {before: 180, after: 0, line: LINE_SPACING_1_5},
            children: [makeRun(`Tabla ${tNum}`, {bold: true})],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: {before: 0, after: 120, line: LINE_SPACING_1_5},
            children: [makeRun(tab.title, {sizePt: 11, italics: true})],
          }),
          makeApaTable(tab.headers, tab.rows, tab.boldRows),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: {before: 60, after: 180, line: 276},
            children: [
              makeRun('Nota. ', {sizePt: 10, italics: true}),
              makeRun(tab.note, {sizePt: 10}),
            ],
          })
        );
      }
    }
  }

  // Referencias
  bodyChildren.push(makeCenteredTitle('Referencias', 12, 240, true));
  const sortedRefs = sortReferencesAlphabetically(project.references);
  for (const ref of sortedRefs) {
    const runs = formatReferenceRuns(ref);
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {left: INDENT_TWIPS, hanging: INDENT_TWIPS},
        spacing: {before: 0, after: 240, line: LINE_SPACING_1_5},
        children: runs.map((r) => makeRun(r.text, {italics: r.italic, bold: r.bold})),
      })
    );
  }

  // Apéndices (cada uno en página nueva, con soporte de múltiples láminas por apéndice)
  for (const app of project.appendices) {
    bodyChildren.push(
      makeCenteredTitle(`Apéndice ${app.letter}`, 12, 60, true),
      makeCenteredTitle(app.title, 12, 240, true),
      ...makeSectionTextParagraphs(app.content)
    );
    const appImages = getAppendixImages(app);
    for (const img of appImages) {
      try {
        const imgBytes = await dataUrlToUint8Array(img.dataUrl);
        const dims = await getImageDimensions(img.dataUrl);
        const maxW = 440;
        const maxH = 380;
        const scale = Math.min(maxW / Math.max(1, dims.width), maxH / Math.max(1, dims.height), 1);
        const targetW = Math.max(120, Math.round(dims.width * scale));
        const targetH = Math.max(80, Math.round(dims.height * scale));
        const imgType = img.dataUrl.includes('image/png') ? 'png' : 'jpg';
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {before: 120, after: img.caption ? 40 : 140},
            children: [
              new ImageRun({
                data: imgBytes,
                transformation: {width: targetW, height: targetH},
                type: imgType,
              }),
            ],
          })
        );
        if (img.caption) {
          bodyChildren.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: {before: 0, after: 140, line: LINE_SPACING_1_5},
              children: [makeRun(img.caption, {sizePt: 10, italics: true})],
            })
          );
        }
      } catch {
        // Ignore broken image
      }
    }
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Arial',
            size: 24,
            color: '000000',
          },
        },
      },
    },
    sections: [
      {
        properties: {page: BASE_PAGE_PROPS},
        children: coverChildren,
      },
      {
        properties: {type: SectionType.NEXT_PAGE, page: BASE_PAGE_PROPS},
        children: blankChildren,
      },
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            ...BASE_PAGE_PROPS,
            pageNumbers: {start: 3, formatType: NumberFormat.LOWER_ROMAN},
          },
        },
        headers: {default: makeHeaderWithPageNumber()},
        children: prelimChildren,
      },
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            ...BASE_PAGE_PROPS,
            pageNumbers: {formatType: NumberFormat.DECIMAL},
          },
        },
        headers: {default: makeHeaderWithPageNumber()},
        children: bodyChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (project.name || 'TAP_IESTPFFAA')
    .replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const fileName = `${safeName || 'TAP_IESTPFFAA'}.docx`;
  if (!options?.skipDownload) {
    saveAs(blob, fileName);
  }
  return {blob, fileName};
}
