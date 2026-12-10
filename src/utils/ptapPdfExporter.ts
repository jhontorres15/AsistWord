import {jsPDF} from 'jspdf';
import {saveAs} from 'file-saver';
import {MONTH_GROUP_LETTERS} from '../components/PtapScheduleEditor';
import {PtapProjectData, TapProject} from '../types/tap';
import {formatReferenceRuns, sortReferencesAlphabetically} from './apaFormatter';

const MARGIN = 25.4;
const INDENT = 12.7;
const LINE_H = 12 * 0.352778 * 1.5; // ~6.35mm

function cleanText(s: string): string {
  return s.replace(/\*\*\*/g, '').replace(/\*\*/g, '').replace(/\*/g, '');
}

export async function exportPtapToPdf(
  project: TapProject,
  ptap: PtapProjectData,
  options?: {skipDownload?: boolean}
): Promise<{blob: Blob; fileName: string}> {
  const doc = new jsPDF({unit: 'mm', format: 'a4', orientation: 'portrait'});
  let pageW = 210;
  let pageH = 297;
  let contentW = pageW - MARGIN * 2;
  let isLandscape = false;
  let y = MARGIN;

  const drawBanner = () => {
    if (!ptap.showInstitutionalBanner) return;
    // Tamaño y ubicación fijos idénticos en TODAS las hojas (vertical y horizontal)
    const cW = 210 - MARGIN * 2; // 159.2 mm
    const w1 = cW * 0.09;
    const w2 = cW * 0.16;
    const w3 = cW * 0.24;
    const w4 = cW * 0.22;
    const w5 = cW - w1 - w2 - w3 - w4;

    doc.setFillColor(220, 38, 38);
    doc.rect(MARGIN, 9, w1, 8.5, 'F');
    doc.setFillColor(0, 0, 0);
    doc.rect(MARGIN + w1 + 0.5, 9, w2 - 0.5, 8.5, 'F');
    doc.rect(MARGIN + w1 + w2 + 0.5, 9, w3 - 0.5, 8.5, 'F');
    doc.rect(MARGIN + w1 + w2 + w3 + 0.5, 9, w4 - 0.5, 8.5, 'F');
    doc.rect(MARGIN + w1 + w2 + w3 + w4 + 0.5, 9, w5 - 0.5, 8.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(255, 255, 255);
    doc.text('PERÚ', MARGIN + w1 / 2, 14.3, {align: 'center'});
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.text(['Ministerio de', 'Defensa'], MARGIN + w1 + w2 / 2, 12.6, {align: 'center'});
    doc.text(['Viceministerio de Políticas', 'para la Defensa'], MARGIN + w1 + w2 + w3 / 2, 12.6, {
      align: 'center',
    });
    doc.text(['Dirección General de', 'Educación y Doctrina'], MARGIN + w1 + w2 + w3 + w4 / 2, 12.6, {
      align: 'center',
    });
    doc.text(
      ['Instituto Educación Superior Tecnológico', 'Público de las Fuerzas Armadas'],
      MARGIN + w1 + w2 + w3 + w4 + w5 / 2,
      12.6,
      {align: 'center'}
    );
    doc.setTextColor(0, 0, 0);
  };

  const switchPage = (orient: 'portrait' | 'landscape') => {
    doc.addPage('a4', orient);
    isLandscape = orient === 'landscape';
    pageW = isLandscape ? 297 : 210;
    pageH = isLandscape ? 210 : 297;
    contentW = pageW - MARGIN * 2;
    drawBanner();
    y = MARGIN;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - MARGIN) {
      switchPage(isLandscape ? 'landscape' : 'portrait');
    }
  };

  const addHeading = (text: string, gapBefore = 2) => {
    ensureSpace(12);
    y += gapBefore;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(text, MARGIN, y);
    y += LINE_H;
  };

  const addParagraph = (
    text: string,
    opts: {indent?: number; align?: 'left' | 'right' | 'center'; bold?: boolean; sizePt?: number} = {}
  ) => {
    const size = opts.sizePt ?? 12;
    const lh = size * 0.352778 * 1.5;
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const cleaned = cleanText(text);
    const indentMm = opts.indent ?? INDENT;
    const lines: string[] = doc.splitTextToSize(cleaned, contentW);

    lines.forEach((line, idx) => {
      ensureSpace(lh);
      if (opts.align === 'center') {
        doc.text(line, pageW / 2, y, {align: 'center'});
      } else if (opts.align === 'right') {
        doc.text(line, pageW - MARGIN, y, {align: 'right'});
      } else {
        const x = MARGIN + (idx === 0 ? indentMm : 0);
        const maxLineW = pageW - MARGIN - x;
        const wrapped: string[] = idx === 0 && indentMm > 0 ? doc.splitTextToSize(cleaned, maxLineW) : [line];
        doc.text(idx === 0 ? wrapped[0] : line, x, y);
      }
      y += lh;
    });
  };

  const addSectionGap = () => {
    y += LINE_H;
  };

  drawBanner();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL (PTAP)', pageW / 2, y, {align: 'center'});
  y += LINE_H * 1.4;

  // 1-3
  addHeading('1. TÍTULO DEL PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL', 0);
  addParagraph(ptap.title);
  addSectionGap();

  addHeading('2. NOMBRE DE LA LÍNEA DE INVESTIGACIÓN', 0);
  addParagraph(ptap.lineaInvestigacion);
  addSectionGap();

  addHeading('3. NOMBRE DEL PROGRAMA DE ESTUDIOS', 0);
  addParagraph(
    `${ptap.programaEstudios} — ${ptap.condicion === 'estudiante' ? ptap.cicloPeriodo : ptap.egresadoPeriodo}`
  );
  addSectionGap();

  // 4. Integrantes (formato oficial alineado con dos puntos, sin bordes de tabla)
  addHeading('4. INTEGRANTES', 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  ptap.integrantes.forEach((m, idx) => {
    const rows = [
      ['N.° de Matrícula', m.matriculaDni],
      ['Apellidos y Nombres', m.apellidosNombres],
      ['Celular', m.celular],
      ['Correo electrónico', m.correo],
    ];
    rows.forEach(([label, val]) => {
      ensureSpace(LINE_H);
      doc.text(label, MARGIN + INDENT, y);
      doc.text(`: ${val || ''}`, MARGIN + INDENT + 50, y);
      y += LINE_H;
    });
    if (idx < ptap.integrantes.length - 1) {
      y += LINE_H;
    }
  });
  addSectionGap();

  // 5. Problema (inicia en nueva hoja)
  switchPage('portrait');
  addHeading('5. DETERMINACIÓN DEL PROBLEMA', 0);
  addHeading('5.1. Planteamiento del problema', 1);
  ptap.planteamientoProblema
    .split(/\n+/)
    .filter((x) => x.trim())
    .forEach((p) => addParagraph(p));

  addHeading('5.2. Formulación del problema', 2);
  addHeading('5.2.1. Problema general', 1);
  addParagraph(ptap.problemaGeneral);
  addHeading('5.2.2. Problemas específicos', 1);
  const cleanSpecificProblems = ptap.problemasEspecificos.filter((x) => x.trim());
  cleanSpecificProblems.forEach((q, idx) => {
    addParagraph(q);
    if (idx < cleanSpecificProblems.length - 1) {
      y += LINE_H * 0.85;
    }
  });

  // 6. Objetivos (inicia en nueva hoja)
  switchPage('portrait');
  addHeading('6. OBJETIVOS', 0);
  addHeading('6.1. Objetivo general', 1);
  addParagraph(ptap.objetivoGeneral);
  addHeading('6.2. Objetivos específicos', 1);
  const cleanSpecificObjectives = ptap.objetivosEspecificos.filter((x) => x.trim());
  cleanSpecificObjectives.forEach((o, idx) => {
    addParagraph(o);
    if (idx < cleanSpecificObjectives.length - 1) {
      y += LINE_H * 0.85;
    }
  });

  // 7. Justificación (inicia en nueva hoja)
  switchPage('portrait');
  addHeading('7. JUSTIFICACIÓN', 0);
  ptap.justificaciones.forEach((j) => {
    addHeading(`${j.code} ${j.title}`, 1);
    j.content
      .split(/\n+/)
      .filter((x) => x.trim())
      .forEach((p) => addParagraph(p));
  });

  // 8. Descripción técnica (inicia en nueva hoja)
  switchPage('portrait');
  addHeading('8. DESCRIPCIÓN TÉCNICA', 0);
  ptap.descripcionTecnica
    .split(/\n+/)
    .filter((x) => x.trim())
    .forEach((p) => addParagraph(p));

  if (ptap.includeInstrumento) {
    addHeading(ptap.instrumentoTitle, 3);
    if (ptap.instrumentoIntro) addParagraph(ptap.instrumentoIntro, {sizePt: 11});
    ptap.instrumentoQuestions.forEach((q) => {
      addParagraph(q.prompt, {indent: 0, bold: true, sizePt: 11});
      q.options.forEach((opt) => addParagraph(opt, {indent: 8, sizePt: 11}));
    });
  }

  // =========================================================================
  // 9. CRONOGRAMA DE ACTIVIDADES EN HOJA HORIZONTAL (LANDSCAPE)
  // =========================================================================
  switchPage('landscape');
  addHeading('9. CRONOGRAMA DE ACTIVIDADES', 0);
  if (ptap.cronograma.mode === 'image' && ptap.cronograma.imageDataUrl) {
    try {
      const fmt = ptap.cronograma.imageDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(ptap.cronograma.imageDataUrl, fmt, MARGIN, y, contentW, 130);
      y += 135;
      if (ptap.cronograma.imageCaption) {
        addParagraph(ptap.cronograma.imageCaption, {indent: 0, align: 'center', sizePt: 10});
      }
    } catch {
      addParagraph('[Diagrama de Gantt]');
    }
  } else {
    const colN = 10;
    const colAct = 105;
    const colStart = 23;
    const colEnd = 23;
    const mW = (contentW - colN - colAct - colStart - colEnd) / 15;
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.rect(MARGIN, y, colN, 10);
    doc.text('N°', MARGIN + 3, y + 6);
    doc.rect(MARGIN + colN, y, colAct, 10);
    doc.text('ACTIVIDADES', MARGIN + colN + 2, y + 6);
    doc.rect(MARGIN + colN + colAct, y, colStart, 10);
    doc.text('Inicio', MARGIN + colN + colAct + 4, y + 6);
    doc.rect(MARGIN + colN + colAct + colStart, y, colEnd, 10);
    doc.text('Término', MARGIN + colN + colAct + colStart + 3, y + 6);
    const gridX = MARGIN + colN + colAct + colStart + colEnd;
    ptap.cronograma.semesterLabels.forEach((sem, sIdx) => {
      doc.rect(gridX + sIdx * 5 * mW, y, 5 * mW, 5);
      doc.text(sem, gridX + sIdx * 5 * mW + 6, y + 3.6);
    });
    MONTH_GROUP_LETTERS.flat().forEach((letter, mIdx) => {
      doc.rect(gridX + mIdx * mW, y + 5, mW, 5);
      doc.text(letter, gridX + mIdx * mW + 1.6, y + 8.5);
    });
    y += 10;

    const visibleRows = ptap.cronograma.includeTapPhaseInTable
      ? ptap.cronograma.rows
      : ptap.cronograma.rows.filter((r) => r.phase === 'ptap');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    visibleRows.forEach((r) => {
      const actLines: string[] = doc.splitTextToSize(r.activity, colAct - 3);
      const rowH = Math.max(5.5, actLines.length * 3.4 + 2);
      ensureSpace(rowH);
      doc.rect(MARGIN, y, colN, rowH);
      doc.text(r.numberLabel, MARGIN + 3, y + 3.8);
      doc.rect(MARGIN + colN, y, colAct, rowH);
      doc.text(actLines, MARGIN + colN + 1.5, y + 3.6);
      doc.rect(MARGIN + colN + colAct, y, colStart, rowH);
      doc.text(r.startDate, MARGIN + colN + colAct + 2, y + 3.8);
      doc.rect(MARGIN + colN + colAct + colStart, y, colEnd, rowH);
      doc.text(r.endDate, MARGIN + colN + colAct + colStart + 2, y + 3.8);
      r.months.forEach((on, mIdx) => {
        if (on) {
          doc.setFillColor(15, 39, 68);
          doc.rect(gridX + mIdx * mW, y, mW, rowH, 'FD');
        } else {
          doc.rect(gridX + mIdx * mW, y, mW, rowH);
        }
      });
      y += rowH;
    });
  }

  // =========================================================================
  // RETURN TO PORTRAIT FOR 10. PRESUPUESTO, 11. REFERENCIAS, FIRMAS & ANEXOS
  // =========================================================================
  switchPage('portrait');

  // 10. Presupuesto (inicia en nueva hoja vertical tras el cronograma)
  addHeading('10. PRESUPUESTO, MEDIOS Y MATERIALES', 0);
  y += 2;
  const subMat = ptap.presupuesto.materiales.reduce(
    (s, x) => s + (Number(x.cantidad) || 0) * (Number(x.valorUnitario) || 0),
    0
  );
  const subSrv = ptap.presupuesto.servicios.reduce(
    (s, x) => s + (Number(x.cantidad) || 0) * (Number(x.valorUnitario) || 0),
    0
  );
  const tot = subMat + subSrv;
  const fmtMoney = (v: number) =>
    v.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const fmtUnit = (v: number) => {
    const n = Number(v) || 0;
    return Number.isInteger(n) ? String(n) : fmtMoney(n);
  };
  const bCols = [62, 32, 30, contentW - 124];

  const drawMergedTitleRow = (title: string) => {
    ensureSpace(7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.rect(MARGIN, y - 4.5, contentW, 6.8);
    doc.text(title, MARGIN + contentW / 2, y, {align: 'center'});
    y += 6.8;
  };

  const drawCyanHeaderRow = (headers: string[]) => {
    ensureSpace(7);
    let x = MARGIN;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    headers.forEach((h, i) => {
      doc.setFillColor(0, 176, 240);
      doc.rect(x, y - 4.5, bCols[i], 6.8, 'FD');
      doc.text(h, x + bCols[i] / 2, y, {align: 'center'});
      x += bCols[i];
    });
    y += 6.8;
  };

  const drawBudRow = (
    vals: string[],
    opts: {bold?: boolean; aligns?: Array<'left' | 'center' | 'right'>} = {}
  ) => {
    ensureSpace(7);
    let x = MARGIN;
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(10);
    vals.forEach((v, i) => {
      doc.rect(x, y - 4.5, bCols[i], 6.5);
      const align = opts.aligns?.[i] ?? 'left';
      const txt = String(v).slice(0, 44);
      if (align === 'center') {
        doc.text(txt, x + bCols[i] / 2, y, {align: 'center'});
      } else if (align === 'right') {
        doc.text(txt, x + bCols[i] - 2, y, {align: 'right'});
      } else {
        doc.text(txt, x + 1.8, y);
      }
      x += bCols[i];
    });
    y += 6.5;
  };

  drawMergedTitleRow('Materiales');
  drawCyanHeaderRow(['Detalle', 'Cantidad (Un)', 'Valor(S/.)', 'Total']);
  ptap.presupuesto.materiales.forEach((m) =>
    drawBudRow(
      [
        m.detalle,
        Number(m.cantidad) > 0 ? String(m.cantidad) : '',
        fmtUnit(m.valorUnitario),
        fmtMoney((Number(m.cantidad) || 0) * (Number(m.valorUnitario) || 0)),
      ],
      {aligns: ['left', 'center', 'center', 'right']}
    )
  );
  drawBudRow(['Subtotal', '', '', `S/. ${fmtMoney(subMat)}`], {
    bold: true,
    aligns: ['center', 'center', 'center', 'right'],
  });

  drawMergedTitleRow('Servicios');
  drawCyanHeaderRow(['Detalle', 'Cantidad', 'Valor(S/.)', 'Total']);
  ptap.presupuesto.servicios.forEach((s) =>
    drawBudRow(
      [
        s.detalle,
        Number(s.cantidad) > 0 ? String(s.cantidad) : '',
        fmtUnit(s.valorUnitario),
        fmtMoney((Number(s.cantidad) || 0) * (Number(s.valorUnitario) || 0)),
      ],
      {aligns: ['left', 'center', 'center', 'right']}
    )
  );
  drawBudRow(['Subtotal', '', '', `S/. ${fmtMoney(subSrv)}`], {
    bold: true,
    aligns: ['center', 'center', 'center', 'right'],
  });
  drawBudRow(['Total', '', '', `S/. ${fmtMoney(tot)}`], {
    bold: true,
    aligns: ['center', 'center', 'center', 'right'],
  });
  y += 4;

  if (ptap.presupuesto.aportesFinancieros) {
    addParagraph(`Aportes financieros: ${ptap.presupuesto.aportesFinancieros}`);
  }
  if (ptap.presupuesto.recursosDisponibles) {
    addParagraph(`Recursos disponibles: ${ptap.presupuesto.recursosDisponibles}`);
  }
  if (ptap.presupuesto.otros) {
    addParagraph(`Otros: ${ptap.presupuesto.otros}`);
  }

  // 11. Referencias (inicia en nueva hoja)
  switchPage('portrait');
  addHeading('11. REFERENCIAS', 0);
  const sortedRefs = sortReferencesAlphabetically(project.references || []);
  sortedRefs.forEach((ref) => {
    const text = formatReferenceRuns(ref)
      .map((r) => r.text)
      .join('');
    addParagraph(text, {indent: 0});
  });
  addSectionGap();

  // Firmas
  addParagraph(ptap.lugarFecha, {indent: 0, align: 'right'});
  y += 14;
  ptap.integrantes.forEach((m) => {
    ensureSpace(16);
    addParagraph('___________________________________', {indent: 0, align: 'center', sizePt: 11});
    addParagraph(`${m.apellidosNombres} — DNI: ${m.matriculaDni}`, {
      indent: 0,
      align: 'center',
      bold: true,
      sizePt: 11,
    });
    y += 8;
  });
  ensureSpace(16);
  addParagraph('___________________________________', {indent: 0, align: 'center', sizePt: 11});
  addParagraph(`${ptap.tutorNombre} (${ptap.tutorCargo})`, {
    indent: 0,
    align: 'center',
    bold: true,
    sizePt: 11,
  });

  // Anexos
  if (ptap.anexos.includeCartaAutorizacion) {
    switchPage('portrait');
    addParagraph('CARTA DE AUTORIZACIÓN DEL TAP', {indent: 0, align: 'center', bold: true});
    y += 4;
    addParagraph(ptap.anexos.cartaFecha, {indent: 0, align: 'right'});
    addParagraph('Señor(a):', {indent: 0});
    addParagraph(ptap.anexos.cartaDestinatario, {indent: 0});
    addParagraph(ptap.anexos.cartaEmpresa, {indent: 0, bold: true});
    addParagraph('Presente. –', {indent: 0});
    y += 4;
    addParagraph('De mi especial consideración:');
    const membersSummary = ptap.integrantes
      .map((m) => `${m.apellidosNombres} (DNI N.° ${m.matriculaDni})`)
      .join(' y ');
    addParagraph(
      `Es grato dirigirme a usted para solicitar su autorización para que ${membersSummary}, del programa de estudios de ${ptap.programaEstudios} del IESTPFFAA, pueda(n) desarrollar su Trabajo de Aplicación Profesional (TAP) titulado: "${ptap.title}", en la institución que dirige.`
    );
    addParagraph(
      'Agradeciendo anticipadamente la atención brindada y las facilidades para el recojo de información con fines académicos, quedo de usted.'
    );
    y += 8;
    addParagraph('Atentamente,');
  }

  if (ptap.anexos.includeDeclaracionJurada) {
    ptap.integrantes.forEach((m) => {
      switchPage('portrait');
      y += 6;
      addParagraph('DECLARACIÓN JURADA', {indent: 0, align: 'center', bold: true});
      y += 8;
      addParagraph(
        `Yo ${m.apellidosNombres}, identificado con documento de identidad N° ${m.matriculaDni}, estudiante del programa de estudios de ${ptap.programaEstudios}, del ciclo ${ptap.anexos.declaracionCiclo || 'IV'} me comprometo una vez aprobado el Perfil del Trabajo de Aplicación Profesional y designado el asesor mediante Resolución Directoral a desarrollarlo hasta su finalización para ser sustentado con mi compañero de grupo, de presentarse alguna dificultad que NO me permita mi participación en el desarrollo del trabajo, autorizo mi SEPARACIÓN para que mi compañero continúe con el trabajo, sin perjuicio alguno.`,
        {indent: 0}
      );
      y += 8;
      addParagraph('Me afirmo y ratifico del contenido de este documento.', {
        indent: 0,
        align: 'center',
      });
      y += 10;
      addParagraph(`Fecha: ${ptap.anexos.declaracionFecha}`, {indent: 0, align: 'left'});
      y += 14;

      // Left signature column + Right Huella Digital box
      ensureSpace(40);
      const startSigY = y;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text('NOMBRES Y APELLIDOS', MARGIN, startSigY);
      doc.setFont('helvetica', 'bold');
      doc.text(m.apellidosNombres || '', MARGIN, startSigY + 6);
      doc.line(MARGIN, startSigY + 7.5, MARGIN + 85, startSigY + 7.5);

      doc.setFont('helvetica', 'normal');
      doc.text('FIRMA', MARGIN, startSigY + 19);
      doc.line(MARGIN + 15, startSigY + 19.5, MARGIN + 85, startSigY + 19.5);

      doc.text('DNI', MARGIN, startSigY + 30);
      doc.text(m.matriculaDni || '', MARGIN + 15, startSigY + 29.5);
      doc.line(MARGIN + 12, startSigY + 30.5, MARGIN + 85, startSigY + 30.5);

      // Right Fingerprint Box
      const boxX = pageW - MARGIN - 28;
      doc.rect(boxX, startSigY, 28, 34);
      doc.setFontSize(8.5);
      doc.text('HUELLA DIGITAL', boxX + 14, startSigY + 31, {align: 'center'});
    });
  }

  const safeName = (project.name || 'PTAP_IESTPFFAA_2026').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const blob = doc.output('blob');
  const fileName = `${safeName}.pdf`;
  if (!options?.skipDownload) {
    saveAs(blob, fileName);
  }
  return {blob, fileName};
}
