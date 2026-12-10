import {
  AlignmentType,
  BorderStyle,
  Document,
  Header,
  HeightRule,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  TabStopType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlignTable,
  WidthType,
} from 'docx';
import {saveAs} from 'file-saver';
import {dataUrlToUint8Array, getImageDimensions} from '../components/IestpffaaEmblem';
import {MONTH_GROUP_LETTERS} from '../components/PtapScheduleEditor';
import {PtapProjectData, TapProject} from '../types/tap';
import {formatReferenceRuns, sortReferencesAlphabetically} from './apaFormatter';
import {parseInlineStyleRuns} from './richTextParser';

const A4_WIDTH = 11906;
const A4_HEIGHT = 16838;
const MARGIN_TWIPS = 1440; // 2.54 cm
const INDENT_TWIPS = 720; // 1.27 cm
const LINE_SPACING_1_5 = 360;
const PORTRAIT_CONTENT_WIDTH_TWIPS = A4_WIDTH - MARGIN_TWIPS * 2; // 9026 twips
const LANDSCAPE_CONTENT_WIDTH_TWIPS = A4_HEIGHT - MARGIN_TWIPS * 2; // 13958 twips

function run(
  text: string,
  opts: {sizePt?: number; bold?: boolean; italics?: boolean; color?: string} = {}
): TextRun {
  return new TextRun({
    text,
    font: 'Arial',
    size: (opts.sizePt ?? 12) * 2,
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color ?? '000000',
  });
}

function inlineRuns(text: string, sizePt = 12): TextRun[] {
  return parseInlineStyleRuns(text).map((r) =>
    run(r.text, {sizePt, bold: r.bold, italics: r.italic})
  );
}

function spacerP(): Paragraph {
  return new Paragraph({
    spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
    children: [run('')],
  });
}

function headingP(
  text: string,
  spaceBefore = 80,
  spaceAfter = 60,
  pageBreakBefore = false
): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    pageBreakBefore,
    spacing: {before: spaceBefore, after: spaceAfter, line: LINE_SPACING_1_5},
    children: [run(text, {bold: true})],
  });
}

function bodyP(
  text: string,
  opts: {indent?: boolean; align?: 'justify' | 'left' | 'right' | 'center'; spaceAfter?: number; sizePt?: number} = {}
): Paragraph {
  const alignMap = {
    justify: AlignmentType.JUSTIFIED,
    left: AlignmentType.LEFT,
    right: AlignmentType.RIGHT,
    center: AlignmentType.CENTER,
  };
  return new Paragraph({
    alignment: alignMap[opts.align ?? 'justify'],
    indent: opts.indent !== false ? {firstLine: INDENT_TWIPS} : undefined,
    spacing: {before: 0, after: opts.spaceAfter ?? 0, line: LINE_SPACING_1_5},
    children: inlineRuns(text, opts.sizePt ?? 12),
  });
}

function makeInstitutionalHeader(): Header {
  const totalWidthTwips = PORTRAIT_CONTENT_WIDTH_TWIPS;
  const borderNone = {style: BorderStyle.NONE, size: 0, color: 'FFFFFF'};
  const borderWhiteRight = {style: BorderStyle.SINGLE, size: 8, color: 'FFFFFF'};
  const w1 = Math.round(totalWidthTwips * 0.09);
  const w2 = Math.round(totalWidthTwips * 0.16);
  const w3 = Math.round(totalWidthTwips * 0.24);
  const w4 = Math.round(totalWidthTwips * 0.22);
  const w5 = totalWidthTwips - w1 - w2 - w3 - w4;

  const table = new Table({
    width: {size: totalWidthTwips, type: WidthType.DXA},
    layout: TableLayoutType.FIXED,
    columnWidths: [w1, w2, w3, w4, w5],
    rows: [
      new TableRow({
        height: {value: 520, rule: HeightRule.EXACT},
        children: [
          new TableCell({
            width: {size: w1, type: WidthType.DXA},
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {type: ShadingType.CLEAR, color: 'auto', fill: 'DC2626'},
            borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderWhiteRight},
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {before: 0, after: 0, line: 200},
                children: [run('PERÚ', {sizePt: 8.5, bold: true, color: 'FFFFFF'})],
              }),
            ],
          }),
          new TableCell({
            width: {size: w2, type: WidthType.DXA},
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {type: ShadingType.CLEAR, color: 'auto', fill: '000000'},
            borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderWhiteRight},
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {before: 0, after: 0, line: 200},
                children: [run('Ministerio de Defensa', {sizePt: 7, color: 'FFFFFF'})],
              }),
            ],
          }),
          new TableCell({
            width: {size: w3, type: WidthType.DXA},
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {type: ShadingType.CLEAR, color: 'auto', fill: '000000'},
            borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderWhiteRight},
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {before: 0, after: 0, line: 200},
                children: [run('Viceministerio de Políticas para la Defensa', {sizePt: 7, color: 'FFFFFF'})],
              }),
            ],
          }),
          new TableCell({
            width: {size: w4, type: WidthType.DXA},
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {type: ShadingType.CLEAR, color: 'auto', fill: '000000'},
            borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderWhiteRight},
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {before: 0, after: 0, line: 200},
                children: [run('Dirección General de Educación y Doctrina', {sizePt: 7, color: 'FFFFFF'})],
              }),
            ],
          }),
          new TableCell({
            width: {size: w5, type: WidthType.DXA},
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {type: ShadingType.CLEAR, color: 'auto', fill: '000000'},
            borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderNone},
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: {before: 0, after: 0, line: 200},
                children: [
                  run('Instituto Educación Superior Tecnológico Público de las Fuerzas Armadas', {
                    sizePt: 7,
                    color: 'FFFFFF',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Header({children: [table]});
}

const SOLID_BORDER = {style: BorderStyle.SINGLE, size: 4, color: '000000'};
const ALL_BORDERS = {
  top: SOLID_BORDER,
  bottom: SOLID_BORDER,
  left: SOLID_BORDER,
  right: SOLID_BORDER,
};

function cell(
  text: string,
  opts: {
    bold?: boolean;
    fill?: string;
    align?: 'left' | 'center' | 'right';
    sizePt?: number;
    widthDxa?: number;
    colSpan?: number;
    rowSpan?: number;
  } = {}
): TableCell {
  const alignMap = {
    left: AlignmentType.LEFT,
    center: AlignmentType.CENTER,
    right: AlignmentType.RIGHT,
  };
  const lines = text.split('\n');
  return new TableCell({
    columnSpan: opts.colSpan,
    rowSpan: opts.rowSpan,
    width: opts.widthDxa ? {size: opts.widthDxa, type: WidthType.DXA} : undefined,
    shading: opts.fill ? {type: ShadingType.CLEAR, color: 'auto', fill: opts.fill} : undefined,
    borders: ALL_BORDERS,
    children: lines.map(
      (line) =>
        new Paragraph({
          alignment: alignMap[opts.align ?? 'left'],
          spacing: {before: 20, after: 20, line: 240},
          children: [run(line, {sizePt: opts.sizePt ?? 10, bold: opts.bold})],
        })
    ),
  });
}

function makeMemberLine(label: string, value: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: {left: INDENT_TWIPS},
    tabStops: [{type: TabStopType.LEFT, position: 3900}],
    spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
    children: [run(label), run(`\t: ${value}`)],
  });
}

export async function exportPtapToDocx(
  project: TapProject,
  ptap: PtapProjectData,
  options?: {skipDownload?: boolean}
): Promise<{blob: Blob; fileName: string}> {
  // =========================================================================
  // WORD SECTION 1 (PORTRAIT): SECTIONS 1 TO 8
  // =========================================================================
  const part1Children: Array<Paragraph | Table> = [];

  part1Children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 240, line: LINE_SPACING_1_5},
      children: [run('PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL (PTAP)', {bold: true})],
    })
  );

  // 1. Título
  part1Children.push(headingP('1. TÍTULO DEL PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL', 0, 40));
  part1Children.push(bodyP(ptap.title));
  part1Children.push(spacerP());

  // 2. Línea
  part1Children.push(headingP('2. NOMBRE DE LA LÍNEA DE INVESTIGACIÓN', 0, 40));
  part1Children.push(bodyP(ptap.lineaInvestigacion));
  part1Children.push(spacerP());

  // 3. Programa
  part1Children.push(headingP('3. NOMBRE DEL PROGRAMA DE ESTUDIOS', 0, 40));
  part1Children.push(
    bodyP(
      `${ptap.programaEstudios} — ${ptap.condicion === 'estudiante' ? ptap.cicloPeriodo : ptap.egresadoPeriodo}`
    )
  );
  part1Children.push(spacerP());

  // 4. Integrantes (formato oficial alineado con dos puntos, sin bordes de tabla)
  part1Children.push(headingP('4. INTEGRANTES', 0, 80));
  ptap.integrantes.forEach((m, idx) => {
    part1Children.push(makeMemberLine('N.° de Matrícula', m.matriculaDni));
    part1Children.push(makeMemberLine('Apellidos y Nombres', m.apellidosNombres));
    part1Children.push(makeMemberLine('Celular', m.celular));
    part1Children.push(makeMemberLine('Correo electrónico', m.correo));
    if (idx < ptap.integrantes.length - 1) {
      part1Children.push(spacerP());
    }
  });

  // 5. Determinación del problema (inicia en nueva hoja)
  part1Children.push(headingP('5. DETERMINACIÓN DEL PROBLEMA', 0, 60, true));
  part1Children.push(headingP('5.1. Planteamiento del problema', 40, 40));
  ptap.planteamientoProblema
    .split(/\n+/)
    .filter((p) => p.trim())
    .forEach((p) => part1Children.push(bodyP(p)));

  part1Children.push(headingP('5.2. Formulación del problema', 100, 40));
  part1Children.push(headingP('5.2.1. Problema general', 40, 40));
  part1Children.push(bodyP(ptap.problemaGeneral));

  part1Children.push(headingP('5.2.2. Problemas específicos', 60, 40));
  const cleanSpecificProblems = ptap.problemasEspecificos.filter((q) => q.trim());
  cleanSpecificProblems.forEach((q, idx) =>
    part1Children.push(
      bodyP(q, {
        spaceAfter: idx < cleanSpecificProblems.length - 1 ? 240 : 0,
      })
    )
  );

  // 6. Objetivos (inicia en nueva hoja)
  part1Children.push(headingP('6. OBJETIVOS', 0, 60, true));
  part1Children.push(headingP('6.1. Objetivo general', 40, 40));
  part1Children.push(bodyP(ptap.objetivoGeneral));

  part1Children.push(headingP('6.2. Objetivos específicos', 60, 40));
  const cleanSpecificObjectives = ptap.objetivosEspecificos.filter((o) => o.trim());
  cleanSpecificObjectives.forEach((o, idx) =>
    part1Children.push(
      bodyP(o, {
        spaceAfter: idx < cleanSpecificObjectives.length - 1 ? 240 : 0,
      })
    )
  );

  // 7. Justificación (inicia en nueva hoja)
  part1Children.push(headingP('7. JUSTIFICACIÓN', 0, 60, true));
  for (const just of ptap.justificaciones) {
    part1Children.push(headingP(`${just.code} ${just.title}`, 60, 40));
    just.content
      .split(/\n+/)
      .filter((p) => p.trim())
      .forEach((p) => part1Children.push(bodyP(p)));
  }

  // 8. Descripción técnica (inicia en nueva hoja)
  part1Children.push(headingP('8. DESCRIPCIÓN TÉCNICA', 0, 60, true));
  ptap.descripcionTecnica
    .split(/\n+/)
    .filter((p) => p.trim())
    .forEach((p) => part1Children.push(bodyP(p)));

  if (ptap.includeInstrumento) {
    part1Children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 180, after: 80, line: LINE_SPACING_1_5},
        children: [run(ptap.instrumentoTitle, {bold: true, sizePt: 11})],
      })
    );
    if (ptap.instrumentoIntro) {
      part1Children.push(bodyP(ptap.instrumentoIntro, {sizePt: 11, spaceAfter: 80}));
    }
    ptap.instrumentoQuestions.forEach((q) => {
      part1Children.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: {before: 60, after: 20, line: LINE_SPACING_1_5},
          children: [run(q.prompt, {bold: true, sizePt: 11})],
        })
      );
      q.options.forEach((opt) => {
        part1Children.push(
          new Paragraph({
            alignment: AlignmentType.LEFT,
            indent: {left: 480},
            spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
            children: [run(opt, {sizePt: 11})],
          })
        );
      });
    });
  }

  // =========================================================================
  // WORD SECTION 2 (LANDSCAPE): 9. CRONOGRAMA DE ACTIVIDADES
  // =========================================================================
  const scheduleChildren: Array<Paragraph | Table> = [];
  scheduleChildren.push(headingP('9. CRONOGRAMA DE ACTIVIDADES', 0, 120));

  if (ptap.cronograma.mode === 'image' && ptap.cronograma.imageDataUrl) {
    try {
      const bytes = await dataUrlToUint8Array(ptap.cronograma.imageDataUrl);
      const dims = await getImageDimensions(ptap.cronograma.imageDataUrl);
      const maxW = 860; // Fits full landscape A4 content area nicely
      const maxH = 500;
      const scale = Math.min(maxW / Math.max(1, dims.width), maxH / Math.max(1, dims.height), 1);
      scheduleChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {before: 80, after: 80},
          children: [
            new ImageRun({
              data: bytes,
              type: ptap.cronograma.imageDataUrl.includes('image/png') ? 'png' : 'jpg',
              transformation: {
                width: Math.round(dims.width * scale),
                height: Math.round(dims.height * scale),
              },
            }),
          ],
        })
      );
      if (ptap.cronograma.imageCaption) {
        scheduleChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {before: 0, after: 80},
            children: [run(ptap.cronograma.imageCaption, {sizePt: 10, italics: true})],
          })
        );
      }
    } catch {
      scheduleChildren.push(bodyP('[Imagen de diagrama de Gantt adjunta en proyecto]'));
    }
  } else {
    const ptapRows = ptap.cronograma.rows.filter((r) => r.phase === 'ptap');
    const tapRows = ptap.cronograma.rows.filter((r) => r.phase === 'tap');
    const colN = 520;
    const colAct = 5538;
    const colDate = 1150;
    const monthColW = Math.floor((LANDSCAPE_CONTENT_WIDTH_TWIPS - colN - colAct - colDate * 2) / 15); // ~373

    const scheduleRows: TableRow[] = [
      new TableRow({
        children: [
          cell('N°', {bold: true, fill: 'E7E5E4', align: 'center', sizePt: 8.5, widthDxa: colN, rowSpan: 2}),
          cell('ACTIVIDADES', {bold: true, fill: 'E7E5E4', align: 'left', sizePt: 8.5, widthDxa: colAct, rowSpan: 2}),
          cell('Fecha inicio', {bold: true, fill: 'E7E5E4', align: 'center', sizePt: 8.5, widthDxa: colDate, rowSpan: 2}),
          cell('Fecha término', {bold: true, fill: 'E7E5E4', align: 'center', sizePt: 8.5, widthDxa: colDate, rowSpan: 2}),
          ...ptap.cronograma.semesterLabels.map((sem) =>
            cell(sem, {bold: true, fill: 'E7E5E4', align: 'center', sizePt: 8.5, colSpan: 5})
          ),
        ],
      }),
      new TableRow({
        children: MONTH_GROUP_LETTERS.flatMap((grp) =>
          grp.map((l) =>
            cell(l, {bold: true, fill: 'F5F5F4', align: 'center', sizePt: 8, widthDxa: monthColW})
          )
        ),
      }),
      new TableRow({
        children: [
          cell('PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL - PTAP', {
            bold: true,
            fill: 'F5F5F4',
            align: 'center',
            sizePt: 8.5,
            colSpan: 19,
          }),
        ],
      }),
      ...ptapRows.map(
        (r) =>
          new TableRow({
            children: [
              cell(r.numberLabel, {align: 'center', sizePt: 8.5, widthDxa: colN}),
              cell(r.activity, {align: 'left', sizePt: 8.5, widthDxa: colAct}),
              cell(r.startDate, {align: 'center', sizePt: 8, widthDxa: colDate}),
              cell(r.endDate, {align: 'center', sizePt: 8, widthDxa: colDate}),
              ...r.months.map((on) =>
                cell('', {fill: on ? '0F2744' : undefined, sizePt: 8, widthDxa: monthColW})
              ),
            ],
          })
      ),
    ];

    if (ptap.cronograma.includeTapPhaseInTable && tapRows.length > 0) {
      scheduleRows.push(
        new TableRow({
          children: [
            cell('TRABAJO DE APLICACIÓN PROFESIONAL - TAP', {
              bold: true,
              fill: 'F5F5F4',
              align: 'center',
              sizePt: 8.5,
              colSpan: 19,
            }),
          ],
        })
      );
      tapRows.forEach((r) => {
        scheduleRows.push(
          new TableRow({
            children: [
              cell(r.numberLabel, {align: 'center', sizePt: 8.5, widthDxa: colN}),
              cell(r.activity, {align: 'left', sizePt: 8.5, widthDxa: colAct}),
              cell(r.startDate, {align: 'center', sizePt: 8, widthDxa: colDate}),
              cell(r.endDate, {align: 'center', sizePt: 8, widthDxa: colDate}),
              ...r.months.map((on) =>
                cell('', {fill: on ? '0F2744' : undefined, sizePt: 8, widthDxa: monthColW})
              ),
            ],
          })
        );
      });
    }

    scheduleChildren.push(
      new Table({
        width: {size: LANDSCAPE_CONTENT_WIDTH_TWIPS, type: WidthType.DXA},
        rows: scheduleRows,
      })
    );
  }

  // =========================================================================
  // WORD SECTION 3 (PORTRAIT): SECTIONS 10, 11 & SIGNATURES
  // =========================================================================
  const part3Children: Array<Paragraph | Table> = [];

  // 10. Presupuesto (inicia en nueva hoja vertical tras la hoja horizontal del cronograma)
  part3Children.push(headingP('10. PRESUPUESTO, MEDIOS Y MATERIALES', 0, 120));
  const subMat = ptap.presupuesto.materiales.reduce(
    (s, x) => s + (Number(x.cantidad) || 0) * (Number(x.valorUnitario) || 0),
    0
  );
  const subSrv = ptap.presupuesto.servicios.reduce(
    (s, x) => s + (Number(x.cantidad) || 0) * (Number(x.valorUnitario) || 0),
    0
  );
  const totGen = subMat + subSrv;
  const fmtMoney = (v: number) =>
    v.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const fmtUnit = (v: number) => {
    const n = Number(v) || 0;
    return Number.isInteger(n) ? String(n) : fmtMoney(n);
  };

  part3Children.push(
    new Table({
      width: {size: PORTRAIT_CONTENT_WIDTH_TWIPS, type: WidthType.DXA},
      layout: TableLayoutType.FIXED,
      columnWidths: [3426, 1800, 1800, 2000],
      rows: [
        new TableRow({
          children: [cell('Materiales', {bold: true, align: 'center', sizePt: 11, colSpan: 4})],
        }),
        new TableRow({
          children: [
            cell('Detalle', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 3426}),
            cell('Cantidad (Un)', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 1800}),
            cell('Valor(S/.)', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 1800}),
            cell('Total', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 2000}),
          ],
        }),
        ...ptap.presupuesto.materiales.map((m) => {
          const t = (Number(m.cantidad) || 0) * (Number(m.valorUnitario) || 0);
          return new TableRow({
            children: [
              cell(m.detalle, {widthDxa: 3426, sizePt: 10.5}),
              cell(Number(m.cantidad) > 0 ? String(m.cantidad) : '', {align: 'center', widthDxa: 1800, sizePt: 10.5}),
              cell(fmtUnit(m.valorUnitario), {align: 'center', widthDxa: 1800, sizePt: 10.5}),
              cell(fmtMoney(t), {align: 'right', widthDxa: 2000, sizePt: 10.5}),
            ],
          });
        }),
        new TableRow({
          children: [
            cell('Subtotal', {bold: true, align: 'center', widthDxa: 3426, sizePt: 10.5}),
            cell('', {widthDxa: 1800, sizePt: 10.5}),
            cell('', {widthDxa: 1800, sizePt: 10.5}),
            cell(`S/. ${fmtMoney(subMat)}`, {bold: true, align: 'right', widthDxa: 2000, sizePt: 10.5}),
          ],
        }),
        new TableRow({
          children: [cell('Servicios', {bold: true, align: 'center', sizePt: 11, colSpan: 4})],
        }),
        new TableRow({
          children: [
            cell('Detalle', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 3426}),
            cell('Cantidad', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 1800}),
            cell('Valor(S/.)', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 1800}),
            cell('Total', {bold: true, fill: '00B0F0', align: 'center', sizePt: 10.5, widthDxa: 2000}),
          ],
        }),
        ...ptap.presupuesto.servicios.map((s) => {
          const t = (Number(s.cantidad) || 0) * (Number(s.valorUnitario) || 0);
          return new TableRow({
            children: [
              cell(s.detalle, {widthDxa: 3426, sizePt: 10.5}),
              cell(Number(s.cantidad) > 0 ? String(s.cantidad) : '', {align: 'center', widthDxa: 1800, sizePt: 10.5}),
              cell(fmtUnit(s.valorUnitario), {align: 'center', widthDxa: 1800, sizePt: 10.5}),
              cell(fmtMoney(t), {align: 'right', widthDxa: 2000, sizePt: 10.5}),
            ],
          });
        }),
        new TableRow({
          children: [
            cell('Subtotal', {bold: true, align: 'center', widthDxa: 3426, sizePt: 10.5}),
            cell('', {widthDxa: 1800, sizePt: 10.5}),
            cell('', {widthDxa: 1800, sizePt: 10.5}),
            cell(`S/. ${fmtMoney(subSrv)}`, {bold: true, align: 'right', widthDxa: 2000, sizePt: 10.5}),
          ],
        }),
        new TableRow({
          children: [
            cell('Total', {bold: true, align: 'center', widthDxa: 3426, sizePt: 10.5}),
            cell('', {widthDxa: 1800, sizePt: 10.5}),
            cell('', {widthDxa: 1800, sizePt: 10.5}),
            cell(`S/. ${fmtMoney(totGen)}`, {bold: true, align: 'right', widthDxa: 2000, sizePt: 10.5}),
          ],
        }),
      ],
    })
  );

  if (ptap.presupuesto.aportesFinancieros) {
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {firstLine: INDENT_TWIPS},
        spacing: {before: 100, after: 0, line: LINE_SPACING_1_5},
        children: [run('Aportes financieros: ', {bold: true}), run(ptap.presupuesto.aportesFinancieros)],
      })
    );
  }
  if (ptap.presupuesto.recursosDisponibles) {
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {firstLine: INDENT_TWIPS},
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [run('Recursos disponibles: ', {bold: true}), run(ptap.presupuesto.recursosDisponibles)],
      })
    );
  }
  if (ptap.presupuesto.otros) {
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {firstLine: INDENT_TWIPS},
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [run('Otros: ', {bold: true}), run(ptap.presupuesto.otros)],
      })
    );
  }

  // 11. Referencias (inicia en nueva hoja)
  part3Children.push(headingP('11. REFERENCIAS', 0, 60, true));
  const sortedRefs = sortReferencesAlphabetically(project.references || []);
  for (const ref of sortedRefs) {
    const runs = formatReferenceRuns(ref);
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: {left: INDENT_TWIPS, hanging: INDENT_TWIPS},
        spacing: {before: 0, after: 60, line: LINE_SPACING_1_5},
        children: runs.map((r) => run(r.text, {italics: r.italic})),
      })
    );
  }
  part3Children.push(spacerP());

  // Firmas
  part3Children.push(bodyP(ptap.lugarFecha, {indent: false, align: 'right', spaceAfter: 400}));
  ptap.integrantes.forEach((m) => {
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 360, after: 0, line: LINE_SPACING_1_5},
        children: [run('__________________________________________', {sizePt: 11})],
      })
    );
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
        children: [run(m.apellidosNombres, {bold: true, sizePt: 11})],
      })
    );
    part3Children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {before: 0, after: 160, line: LINE_SPACING_1_5},
        children: [run(`DNI: ${m.matriculaDni}`, {sizePt: 11})],
      })
    );
  });

  part3Children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 400, after: 0, line: LINE_SPACING_1_5},
      children: [run('__________________________________________', {sizePt: 11})],
    })
  );
  part3Children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [run(ptap.tutorNombre, {bold: true, sizePt: 11})],
    })
  );
  part3Children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
      children: [run(ptap.tutorCargo, {sizePt: 11})],
    })
  );

  // Build Word sections
  const portraitPageProps = {
    page: {
      size: {width: A4_WIDTH, height: A4_HEIGHT, orientation: PageOrientation.PORTRAIT},
      margin: {
        top: MARGIN_TWIPS,
        bottom: MARGIN_TWIPS,
        left: MARGIN_TWIPS,
        right: MARGIN_TWIPS,
        header: 540,
        footer: 720,
      },
    },
  };

  const landscapePageProps = {
    page: {
      size: {width: A4_WIDTH, height: A4_HEIGHT, orientation: PageOrientation.LANDSCAPE},
      margin: {
        top: MARGIN_TWIPS,
        bottom: MARGIN_TWIPS,
        left: MARGIN_TWIPS,
        right: MARGIN_TWIPS,
        header: 540,
        footer: 720,
      },
    },
  };

  const sections: Array<{
    properties: typeof portraitPageProps | typeof landscapePageProps;
    headers?: {default: Header};
    children: Array<Paragraph | Table>;
  }> = [
    {
      properties: portraitPageProps,
      headers: ptap.showInstitutionalBanner
        ? {default: makeInstitutionalHeader()}
        : undefined,
      children: part1Children,
    },
    {
      properties: landscapePageProps,
      headers: ptap.showInstitutionalBanner
        ? {default: makeInstitutionalHeader()}
        : undefined,
      children: scheduleChildren,
    },
    {
      properties: portraitPageProps,
      headers: ptap.showInstitutionalBanner
        ? {default: makeInstitutionalHeader()}
        : undefined,
      children: part3Children,
    },
  ];

  if (ptap.anexos.includeCartaAutorizacion) {
    const membersSummary = ptap.integrantes
      .map((m) => `${m.apellidosNombres} (DNI N.° ${m.matriculaDni})`)
      .join(' y ');
    sections.push({
      properties: portraitPageProps,
      headers: ptap.showInstitutionalBanner
        ? {default: makeInstitutionalHeader()}
        : undefined,
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {before: 0, after: 280, line: LINE_SPACING_1_5},
          children: [run('CARTA DE AUTORIZACIÓN DEL TAP', {bold: true})],
        }),
        bodyP(ptap.anexos.cartaFecha, {indent: false, align: 'right', spaceAfter: 240}),
        bodyP('Señor(a):', {indent: false, align: 'left'}),
        bodyP(ptap.anexos.cartaDestinatario, {indent: false, align: 'left'}),
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
          children: [run(ptap.anexos.cartaEmpresa, {bold: true})],
        }),
        bodyP('Presente. –', {indent: false, align: 'left', spaceAfter: 240}),
        bodyP('De mi especial consideración:', {spaceAfter: 160}),
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: {firstLine: INDENT_TWIPS},
          spacing: {before: 0, after: 160, line: LINE_SPACING_1_5},
          children: [
            run(
              `Es grato dirigirme a usted para saludarlo cordialmente y, a su vez, solicitar su autorización para que ${
                ptap.integrantes.length > 1 ? 'los estudiantes/egresados ' : 'el(la) estudiante/egresado(a) '
              }`
            ),
            run(membersSummary, {bold: true}),
            run(` del programa de estudios de `),
            run(ptap.programaEstudios, {bold: true}),
            run(
              ` del Instituto de Educación Superior Tecnológico Público de las Fuerzas Armadas (IESTPFFAA), pueda(n) desarrollar su Trabajo de Aplicación Profesional (TAP) titulado: `
            ),
            run(`"${ptap.title}"`, {italics: true}),
            run(`, en la institución que dignamente dirige.`),
          ],
        }),
        bodyP(
          'Agradeciendo anticipadamente la atención brindada y las facilidades para el recojo de información con fines estrictamente académicos, hago propicia la ocasión para expresarle los sentimientos de mi especial estima.',
          {spaceAfter: 360}
        ),
        bodyP('Atentamente,', {spaceAfter: 600}),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {before: 400, after: 0, line: LINE_SPACING_1_5},
          children: [run('__________________________________________', {sizePt: 11})],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
          children: [run('Autorización / Firma y Sello', {bold: true, sizePt: 11})],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: {before: 0, after: 0, line: LINE_SPACING_1_5},
          children: [run(ptap.anexos.cartaEmpresa, {sizePt: 11})],
        }),
      ],
    });
  }

  if (ptap.anexos.includeDeclaracionJurada) {
    const borderNone = {style: BorderStyle.NONE, size: 0, color: 'FFFFFF'};
    ptap.integrantes.forEach((m) => {
      sections.push({
        properties: portraitPageProps,
        headers: ptap.showInstitutionalBanner
          ? {default: makeInstitutionalHeader()}
          : undefined,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {before: 240, after: 420, line: LINE_SPACING_1_5},
            children: [run('DECLARACIÓN JURADA', {bold: true})],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: {before: 0, after: 360, line: LINE_SPACING_1_5},
            children: [
              run('Yo '),
              run(m.apellidosNombres, {bold: true}),
              run(', identificado con documento de identidad N° '),
              run(m.matriculaDni, {bold: true}),
              run(', estudiante del programa de estudios de '),
              run(ptap.programaEstudios, {bold: true}),
              run(', del ciclo '),
              run(ptap.anexos.declaracionCiclo || 'IV', {bold: true}),
              run(
                ' me comprometo una vez aprobado el Perfil del Trabajo de Aplicación Profesional y designado el asesor mediante Resolución Directoral a desarrollarlo hasta su finalización para ser sustentado con mi compañero de grupo, de presentarse alguna dificultad que NO me permita mi participación en el desarrollo del trabajo, autorizo mi SEPARACIÓN para que mi compañero continúe con el trabajo, sin perjuicio alguno.'
              ),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: {before: 0, after: 420, line: LINE_SPACING_1_5},
            children: [run('Me afirmo y ratifico del contenido de este documento.')],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: {before: 0, after: 560, line: LINE_SPACING_1_5},
            children: [run(`Fecha: ${ptap.anexos.declaracionFecha}`)],
          }),
          new Table({
            width: {size: PORTRAIT_CONTENT_WIDTH_TWIPS, type: WidthType.DXA},
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: {size: 6200, type: WidthType.DXA},
                    borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderNone},
                    children: [
                      new Paragraph({
                        spacing: {before: 0, after: 20, line: 240},
                        children: [run('NOMBRES Y APELLIDOS', {sizePt: 10})],
                      }),
                      new Paragraph({
                        spacing: {before: 0, after: 280, line: 240},
                        children: [run(`${m.apellidosNombres}\n_____________________________________`, {sizePt: 11})],
                      }),
                      new Paragraph({
                        spacing: {before: 0, after: 280, line: 240},
                        children: [run('FIRMA  ______________________________', {sizePt: 10})],
                      }),
                      new Paragraph({
                        spacing: {before: 0, after: 0, line: 240},
                        children: [run(`DNI      ${m.matriculaDni}  ___________________`, {sizePt: 10})],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: {size: 1326, type: WidthType.DXA},
                    borders: {top: borderNone, bottom: borderNone, left: borderNone, right: borderNone},
                    children: [new Paragraph({children: [run('')]})],
                  }),
                  new TableCell({
                    width: {size: 1500, type: WidthType.DXA},
                    borders: ALL_BORDERS,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: {before: 1350, after: 60, line: 240},
                        children: [run('HUELLA DIGITAL', {sizePt: 8.5})],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      });
    });
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {font: 'Arial', size: 24, color: '000000'},
          paragraph: {spacing: {line: LINE_SPACING_1_5}},
        },
      },
    },
    sections,
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (project.name || 'PTAP_IESTPFFAA_2026').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const fileName = `${safeName}.docx`;
  if (!options?.skipDownload) {
    saveAs(blob, fileName);
  }
  return {blob, fileName};
}
