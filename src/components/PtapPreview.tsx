import React from 'react';
import {PtapProjectData, TapProject} from '../types/tap';
import {formatReferenceRuns, sortReferencesAlphabetically} from '../utils/apaFormatter';
import {parseInlineStyleRuns} from '../utils/richTextParser';
import {MONTH_GROUP_LETTERS} from './PtapScheduleEditor';

interface PtapPreviewProps {
  project: TapProject;
  ptap: PtapProjectData;
  zoom?: number;
  activeSection?: string;
  autoScrollToSection?: boolean;
  scrollTrigger?: number;
  onSelectSection?: (sectionKey: string) => void;
}

function renderInlineRuns(text: string) {
  return parseInlineStyleRuns(text).map((run, idx) => {
    if (run.bold && run.italic) return <strong key={idx}><em>{run.text}</em></strong>;
    if (run.bold) return <strong key={idx}>{run.text}</strong>;
    if (run.italic) return <em key={idx}>{run.text}</em>;
    return <React.Fragment key={idx}>{run.text}</React.Fragment>;
  });
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatUnitValue(value: number): string {
  const n = Number(value) || 0;
  return Number.isInteger(n) ? String(n) : formatMoney(n);
}

/**
 * Encabezado institucional MINDEF / IESTPFFAA.
 * Tamaño y posición fijos idénticos en TODAS las hojas (verticales y horizontales).
 */
const InstitutionalBanner: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      top: '9mm',
      left: '25.4mm',
      width: '159.2mm',
      height: '9.5mm',
    }}
    className="pointer-events-none select-none"
  >
    <div className="flex h-full w-full items-stretch overflow-hidden text-[7pt] font-sans leading-[1.15]">
      <div className="flex w-[9%] shrink-0 items-center justify-center bg-[#DC2626] px-1 text-white font-bold border-r border-white">
        PERÚ
      </div>
      <div className="flex w-[16%] shrink-0 items-center justify-center bg-black px-1 text-white text-center border-r border-white">
        Ministerio de Defensa
      </div>
      <div className="flex w-[24%] shrink-0 items-center justify-center bg-black px-1 text-white text-center border-r border-white">
        Viceministerio de Políticas para la Defensa
      </div>
      <div className="flex w-[22%] shrink-0 items-center justify-center bg-black px-1 text-white text-center border-r border-white">
        Dirección General de Educación y Doctrina
      </div>
      <div className="flex w-[29%] shrink-0 items-center justify-center bg-black px-1 text-white text-center">
        Instituto Educación Superior Tecnológico Público de las Fuerzas Armadas
      </div>
    </div>
  </div>
);

const PtapZoomContext = React.createContext<number>(0.8);

interface SheetProps {
  orientation?: 'portrait' | 'landscape';
  showBanner: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

const A4Sheet: React.FC<SheetProps> = ({
  orientation = 'portrait',
  showBanner,
  onClick,
  children,
}) => {
  const zoom = React.useContext(PtapZoomContext);
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const [measuredHeight, setMeasuredHeight] = React.useState<number | null>(null);
  const widthMm = orientation === 'landscape' ? 297 : 210;

  React.useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const update = () => {
      const h = el.offsetHeight;
      if (h > 0) setMeasuredHeight(h);
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [orientation, showBanner]);

  return (
    <div
      style={{
        width: `calc(${widthMm}mm * ${zoom})`,
        height: measuredHeight ? `${measuredHeight * zoom}px` : undefined,
      }}
      className="mx-auto print:w-auto! print:h-auto!"
    >
      <div
        ref={sheetRef}
        onClick={onClick}
        className={`relative bg-white text-black shadow-lg border border-slate-300 print:transform-none! ${
          orientation === 'landscape' ? 'w-[297mm] min-h-[210mm]' : 'w-[210mm] min-h-[297mm]'
        } ${onClick ? 'cursor-pointer' : ''}`}
        style={{
          padding: '25.4mm',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontSize: '12pt',
          lineHeight: 1.5,
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
        }}
      >
        {showBanner && <InstitutionalBanner />}
        {children}
      </div>
    </div>
  );
};

export const PtapPreview: React.FC<PtapPreviewProps> = ({
  project,
  ptap,
  zoom = 0.8,
  activeSection,
  autoScrollToSection = false,
  scrollTrigger = 0,
  onSelectSection,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!autoScrollToSection || !activeSection || !containerRef.current) return;
    const target = containerRef.current.querySelector<HTMLElement>(
      `[data-ptap-section="${activeSection}"]`
    );
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }, [autoScrollToSection, activeSection, scrollTrigger]);

  const sortedRefs = sortReferencesAlphabetically(project.references || []);
  const subtotalMateriales = ptap.presupuesto.materiales.reduce(
    (sum, item) => sum + (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0),
    0
  );
  const subtotalServicios = ptap.presupuesto.servicios.reduce(
    (sum, item) => sum + (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0),
    0
  );
  const totalPresupuesto = subtotalMateriales + subtotalServicios;

  const ptapRows = ptap.cronograma.rows.filter((r) => r.phase === 'ptap');
  const tapRows = ptap.cronograma.rows.filter((r) => r.phase === 'tap');

  return (
    <PtapZoomContext.Provider value={zoom}>
      <div
        ref={containerRef}
        className="flex w-max min-w-full flex-col items-center gap-6 py-4 select-text"
      >
      {/* HOJA 1: TÍTULO Y SECCIONES 1 A 4 */}
      <A4Sheet showBanner={ptap.showInstitutionalBanner}>
        <div data-ptap-section="datos" className="text-center font-bold uppercase mb-6">
          PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL (PTAP)
        </div>

        {/* 1. Título */}
        <section
          onClick={() => onSelectSection?.('datos')}
          className="mb-6 cursor-pointer rounded transition hover:bg-[#EAF1F7]/50"
        >
          <h2 className="font-bold uppercase">
            1. TÍTULO DEL PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL
          </h2>
          <p className="text-justify mt-1" style={{textIndent: '1.27cm'}}>
            {ptap.title}
          </p>
        </section>

        {/* 2. Línea de investigación */}
        <section
          onClick={() => onSelectSection?.('datos')}
          className="mb-6 cursor-pointer rounded transition hover:bg-[#EAF1F7]/50"
        >
          <h2 className="font-bold uppercase">2. NOMBRE DE LA LÍNEA DE INVESTIGACIÓN</h2>
          <p className="text-justify mt-1" style={{textIndent: '1.27cm'}}>
            {ptap.lineaInvestigacion}
          </p>
        </section>

        {/* 3. Programa de estudios */}
        <section
          onClick={() => onSelectSection?.('datos')}
          className="mb-6 cursor-pointer rounded transition hover:bg-[#EAF1F7]/50"
        >
          <h2 className="font-bold uppercase">3. NOMBRE DEL PROGRAMA DE ESTUDIOS</h2>
          <p className="mt-1" style={{textIndent: '1.27cm'}}>
            {ptap.programaEstudios} —{' '}
            {ptap.condicion === 'estudiante' ? ptap.cicloPeriodo : ptap.egresadoPeriodo}
          </p>
        </section>

        {/* 4. Integrantes (alineación oficial sin bordes de tabla) */}
        <section
          onClick={() => onSelectSection?.('datos')}
          className="mb-2 cursor-pointer rounded transition hover:bg-[#EAF1F7]/50"
        >
          <h2 className="font-bold uppercase mb-2">4. INTEGRANTES</h2>
          <div style={{paddingLeft: '1.27cm'}} className="space-y-5">
            {ptap.integrantes.map((m) => (
              <div key={m.id} className="space-y-0.5">
                <div className="flex">
                  <span className="w-52 shrink-0">N.° de Matrícula</span>
                  <span>: {m.matriculaDni}</span>
                </div>
                <div className="flex">
                  <span className="w-52 shrink-0">Apellidos y Nombres</span>
                  <span>: {m.apellidosNombres}</span>
                </div>
                <div className="flex">
                  <span className="w-52 shrink-0">Celular</span>
                  <span>: {m.celular}</span>
                </div>
                <div className="flex">
                  <span className="w-52 shrink-0">Correo electrónico</span>
                  <span className="break-all">: {m.correo}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </A4Sheet>

      {/* HOJA(S) SECCIÓN 5: DETERMINACIÓN DEL PROBLEMA */}
      <A4Sheet
        showBanner={ptap.showInstitutionalBanner}
        onClick={() => onSelectSection?.('problema')}
      >
        <section data-ptap-section="problema" className="rounded transition hover:bg-[#EAF1F7]/50">
          <h2 className="font-bold uppercase">5. DETERMINACIÓN DEL PROBLEMA</h2>
          <h3 className="font-bold mt-2">5.1. Planteamiento del problema</h3>
          {ptap.planteamientoProblema
            .split(/\n+/)
            .filter((p) => p.trim())
            .map((para, i) => (
              <p key={i} className="text-justify" style={{textIndent: '1.27cm'}}>
                {renderInlineRuns(para)}
              </p>
            ))}

          <h3 className="font-bold mt-4">5.2. Formulación del problema</h3>
          <h4 className="font-bold mt-1">5.2.1. Problema general</h4>
          <p className="text-justify" style={{textIndent: '1.27cm'}}>
            {renderInlineRuns(ptap.problemaGeneral)}
          </p>

          <h4 className="font-bold mt-3">5.2.2. Problemas específicos</h4>
          <div className="mt-1 space-y-[18pt]">
            {ptap.problemasEspecificos
              .filter((q) => q.trim())
              .map((q, idx) => (
                <p key={idx} className="text-justify" style={{textIndent: '1.27cm'}}>
                  {renderInlineRuns(q)}
                </p>
              ))}
          </div>
        </section>
      </A4Sheet>

      {/* HOJA(S) SECCIÓN 6: OBJETIVOS */}
      <A4Sheet
        showBanner={ptap.showInstitutionalBanner}
        onClick={() => onSelectSection?.('objetivos')}
      >
        <section data-ptap-section="objetivos" className="rounded transition hover:bg-[#EAF1F7]/50">
          <h2 className="font-bold uppercase">6. OBJETIVOS</h2>
          <h3 className="font-bold mt-2">6.1. Objetivo general</h3>
          <p className="text-justify" style={{textIndent: '1.27cm'}}>
            {renderInlineRuns(ptap.objetivoGeneral)}
          </p>
          <h3 className="font-bold mt-3">6.2. Objetivos específicos</h3>
          <div className="mt-1 space-y-[18pt]">
            {ptap.objetivosEspecificos
              .filter((o) => o.trim())
              .map((o, idx) => (
                <p key={idx} className="text-justify" style={{textIndent: '1.27cm'}}>
                  {renderInlineRuns(o)}
                </p>
              ))}
          </div>
        </section>
      </A4Sheet>

      {/* HOJA(S) SECCIÓN 7: JUSTIFICACIÓN */}
      <A4Sheet
        showBanner={ptap.showInstitutionalBanner}
        onClick={() => onSelectSection?.('justificacion')}
      >
        <section data-ptap-section="justificacion" className="rounded transition hover:bg-[#EAF1F7]/50">
          <h2 className="font-bold uppercase">7. JUSTIFICACIÓN</h2>
          {ptap.justificaciones.map((just) => (
            <div key={just.id} className="mt-3">
              <h3 className="font-bold">
                {just.code} {just.title}
              </h3>
              {just.content
                .split(/\n+/)
                .filter((p) => p.trim())
                .map((para, i) => (
                  <p key={i} className="text-justify" style={{textIndent: '1.27cm'}}>
                    {renderInlineRuns(para)}
                  </p>
                ))}
            </div>
          ))}
        </section>
      </A4Sheet>

      {/* HOJA(S) SECCIÓN 8: DESCRIPCIÓN TÉCNICA */}
      <A4Sheet
        showBanner={ptap.showInstitutionalBanner}
        onClick={() => onSelectSection?.('tecnica')}
      >
        <section data-ptap-section="tecnica" className="rounded transition hover:bg-[#EAF1F7]/50">
          <h2 className="font-bold uppercase">8. DESCRIPCIÓN TÉCNICA</h2>
          <div className="mt-2">
            {ptap.descripcionTecnica
              .split(/\n+/)
              .filter((p) => p.trim())
              .map((para, i) => (
                <p key={i} className="text-justify" style={{textIndent: '1.27cm'}}>
                  {renderInlineRuns(para)}
                </p>
              ))}
          </div>

          {ptap.includeInstrumento && (
            <div className="mt-5 border border-slate-400 p-3 text-[11pt]">
              <div className="text-center font-bold uppercase mb-1">{ptap.instrumentoTitle}</div>
              {ptap.instrumentoIntro && (
                <p className="text-justify mb-2" style={{textIndent: '1.27cm'}}>
                  {ptap.instrumentoIntro}
                </p>
              )}
              <div className="space-y-2">
                {ptap.instrumentoQuestions.map((q) => (
                  <div key={q.id}>
                    <p className="font-semibold">{q.prompt}</p>
                    {q.options.length > 0 && (
                      <div className="pl-4">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx}>{opt}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </A4Sheet>

      {/* HOJA HORIZONTAL SECCIÓN 9: CRONOGRAMA DE ACTIVIDADES */}
      <A4Sheet
        orientation="landscape"
        showBanner={ptap.showInstitutionalBanner}
        onClick={() => onSelectSection?.('cronograma')}
      >
        <div data-ptap-section="cronograma" className="flex items-center justify-between mb-3">
          <h2 className="font-bold uppercase">9. CRONOGRAMA DE ACTIVIDADES</h2>
          <span className="text-[9pt] font-sans text-slate-500">Hoja A4 Horizontal</span>
        </div>

        {ptap.cronograma.mode === 'image' ? (
          ptap.cronograma.imageDataUrl ? (
            <div className="text-center space-y-2">
              <img
                src={ptap.cronograma.imageDataUrl}
                alt="Cronograma de actividades"
                className="mx-auto max-h-[135mm] w-auto max-w-full object-contain border border-slate-300"
              />
              {ptap.cronograma.imageCaption && (
                <p className="text-[10pt] italic text-slate-700">{ptap.cronograma.imageCaption}</p>
              )}
            </div>
          ) : (
            <p className="italic text-slate-500 text-[11pt]">
              [Pendiente de cargar imagen de diagrama de Gantt en MS Project]
            </p>
          )
        ) : (
          <table className="w-full border-collapse text-[8.5pt] leading-tight">
            <thead>
              <tr className="bg-stone-200">
                <th rowSpan={2} className="border border-black px-1.5 py-1 text-center w-8">
                  N°
                </th>
                <th rowSpan={2} className="border border-black px-2 py-1 text-left">
                  ACTIVIDADES
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1 text-center w-22">
                  Fecha de inicio
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1 text-center w-22">
                  Fecha de término
                </th>
                {ptap.cronograma.semesterLabels.map((sem, idx) => (
                  <th key={idx} colSpan={5} className="border border-black px-1 py-0.5 text-center">
                    {sem}
                  </th>
                ))}
              </tr>
              <tr className="bg-stone-100">
                {MONTH_GROUP_LETTERS.flatMap((grp, gIdx) =>
                  grp.map((l, mIdx) => (
                    <th key={`${gIdx}-${mIdx}`} className="border border-black w-5 py-0.5 text-center">
                      {l}
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-stone-100 font-bold">
                <td colSpan={19} className="border border-black px-2 py-0.5 text-center">
                  PERFIL DEL TRABAJO DE APLICACIÓN PROFESIONAL - PTAP
                </td>
              </tr>
              {ptapRows.map((row) => (
                <tr key={row.id}>
                  <td className="border border-black px-1.5 py-0.5 text-center align-top">
                    {row.numberLabel}
                  </td>
                  <td className="border border-black px-2 py-0.5 whitespace-pre-line align-top">
                    {row.activity}
                  </td>
                  <td className="border border-black px-1.5 py-0.5 text-center align-top font-mono-num">
                    {row.startDate}
                  </td>
                  <td className="border border-black px-1.5 py-0.5 text-center align-top font-mono-num">
                    {row.endDate}
                  </td>
                  {row.months.map((on, mIdx) => (
                    <td
                      key={mIdx}
                      className={`border border-black ${on ? 'bg-[#0F2744]' : 'bg-white'}`}
                    />
                  ))}
                </tr>
              ))}

              {ptap.cronograma.includeTapPhaseInTable && tapRows.length > 0 && (
                <>
                  <tr className="bg-stone-100 font-bold">
                    <td colSpan={19} className="border border-black px-2 py-0.5 text-center">
                      TRABAJO DE APLICACIÓN PROFESIONAL - TAP
                    </td>
                  </tr>
                  {tapRows.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-black px-1.5 py-0.5 text-center align-top">
                        {row.numberLabel}
                      </td>
                      <td className="border border-black px-2 py-0.5 whitespace-pre-line align-top">
                        {row.activity}
                      </td>
                      <td className="border border-black px-1.5 py-0.5 text-center align-top font-mono-num">
                        {row.startDate}
                      </td>
                      <td className="border border-black px-1.5 py-0.5 text-center align-top font-mono-num">
                        {row.endDate}
                      </td>
                      {row.months.map((on, mIdx) => (
                        <td
                          key={mIdx}
                          className={`border border-black ${on ? 'bg-[#0F2744]' : 'bg-white'}`}
                        />
                      ))}
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        )}
      </A4Sheet>

      {/* HOJA SECCIÓN 10: PRESUPUESTO, MEDIOS Y MATERIALES */}
      <A4Sheet
        showBanner={ptap.showInstitutionalBanner}
        onClick={() => onSelectSection?.('presupuesto')}
      >
        <section data-ptap-section="presupuesto" className="rounded transition hover:bg-[#EAF1F7]/50">
          <h2 className="font-bold uppercase mb-4">10. PRESUPUESTO, MEDIOS Y MATERIALES</h2>
          <table className="w-full border-collapse text-[10.5pt] leading-snug mb-4">
            <tbody>
              <tr>
                <td colSpan={4} className="border border-black px-2 py-1 text-center font-bold bg-white">
                  Materiales
                </td>
              </tr>
              <tr className="bg-[#00B0F0] font-bold text-black">
                <td className="border border-black px-2 py-1 text-center">Detalle</td>
                <td className="border border-black px-2 py-1 text-center w-32">Cantidad (Un)</td>
                <td className="border border-black px-2 py-1 text-center w-28">Valor(S/.)</td>
                <td className="border border-black px-2 py-1 text-center w-32">Total</td>
              </tr>
              {ptap.presupuesto.materiales.map((item) => {
                const lineTot = (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0);
                return (
                  <tr key={item.id}>
                    <td className="border border-black px-2 py-0.5">{item.detalle}</td>
                    <td className="border border-black px-2 py-0.5 text-center font-mono-num">
                      {Number(item.cantidad) > 0 ? item.cantidad : ''}
                    </td>
                    <td className="border border-black px-2 py-0.5 text-center font-mono-num">
                      {formatUnitValue(item.valorUnitario)}
                    </td>
                    <td className="border border-black px-2 py-0.5 text-right font-mono-num">
                      {formatMoney(lineTot)}
                    </td>
                  </tr>
                );
              })}
              <tr className="font-bold">
                <td className="border border-black px-2 py-0.5 text-center">Subtotal</td>
                <td className="border border-black px-2 py-0.5" />
                <td className="border border-black px-2 py-0.5" />
                <td className="border border-black px-2 py-0.5 text-right font-mono-num">
                  S/. {formatMoney(subtotalMateriales)}
                </td>
              </tr>

              <tr>
                <td colSpan={4} className="border border-black px-2 py-1 text-center font-bold bg-white">
                  Servicios
                </td>
              </tr>
              <tr className="bg-[#00B0F0] font-bold text-black">
                <td className="border border-black px-2 py-1 text-center">Detalle</td>
                <td className="border border-black px-2 py-1 text-center w-32">Cantidad</td>
                <td className="border border-black px-2 py-1 text-center w-28">Valor(S/.)</td>
                <td className="border border-black px-2 py-1 text-center w-32">Total</td>
              </tr>
              {ptap.presupuesto.servicios.map((item) => {
                const lineTot = (Number(item.cantidad) || 0) * (Number(item.valorUnitario) || 0);
                return (
                  <tr key={item.id}>
                    <td className="border border-black px-2 py-0.5">{item.detalle}</td>
                    <td className="border border-black px-2 py-0.5 text-center font-mono-num">
                      {Number(item.cantidad) > 0 ? item.cantidad : ''}
                    </td>
                    <td className="border border-black px-2 py-0.5 text-center font-mono-num">
                      {formatUnitValue(item.valorUnitario)}
                    </td>
                    <td className="border border-black px-2 py-0.5 text-right font-mono-num">
                      {formatMoney(lineTot)}
                    </td>
                  </tr>
                );
              })}
              <tr className="font-bold">
                <td className="border border-black px-2 py-0.5 text-center">Subtotal</td>
                <td className="border border-black px-2 py-0.5" />
                <td className="border border-black px-2 py-0.5" />
                <td className="border border-black px-2 py-0.5 text-right font-mono-num">
                  S/. {formatMoney(subtotalServicios)}
                </td>
              </tr>

              <tr className="font-bold">
                <td className="border border-black px-2 py-0.5 text-center">Total</td>
                <td className="border border-black px-2 py-0.5" />
                <td className="border border-black px-2 py-0.5" />
                <td className="border border-black px-2 py-0.5 text-right font-mono-num">
                  S/. {formatMoney(totalPresupuesto)}
                </td>
              </tr>
            </tbody>
          </table>

          {ptap.presupuesto.aportesFinancieros && (
            <p className="text-justify" style={{textIndent: '1.27cm'}}>
              <strong>Aportes financieros:</strong> {ptap.presupuesto.aportesFinancieros}
            </p>
          )}
          {ptap.presupuesto.recursosDisponibles && (
            <p className="text-justify" style={{textIndent: '1.27cm'}}>
              <strong>Recursos disponibles:</strong> {ptap.presupuesto.recursosDisponibles}
            </p>
          )}
          {ptap.presupuesto.otros && (
            <p className="text-justify" style={{textIndent: '1.27cm'}}>
              <strong>Otros:</strong> {ptap.presupuesto.otros}
            </p>
          )}
        </section>
      </A4Sheet>

      {/* HOJA SECCIÓN 11: REFERENCIAS Y FIRMAS */}
      <A4Sheet showBanner={ptap.showInstitutionalBanner}>
        <section
          data-ptap-section="referencias"
          onClick={() => onSelectSection?.('referencias')}
          className="mb-8 cursor-pointer rounded transition hover:bg-[#EAF1F7]/50"
        >
          <h2 className="font-bold uppercase mb-2">11. REFERENCIAS</h2>
          {sortedRefs.length === 0 ? (
            <p className="italic text-slate-500 text-[11pt]">
              [Aún no has registrado referencias APA 7 en este proyecto]
            </p>
          ) : (
            <div className="space-y-1">
              {sortedRefs.map((ref) => {
                const runs = formatReferenceRuns(ref);
                return (
                  <p
                    key={ref.id}
                    className="text-justify"
                    style={{paddingLeft: '1.27cm', textIndent: '-1.27cm'}}
                  >
                    {runs.map((r, i) => (r.italic ? <em key={i}>{r.text}</em> : <span key={i}>{r.text}</span>))}
                  </p>
                );
              })}
            </div>
          )}
        </section>

        {/* Cierre: Lugar, fecha y Firmas */}
        <section
          data-ptap-section="anexos"
          onClick={() => onSelectSection?.('anexos')}
          className="mt-8 cursor-pointer rounded transition hover:bg-[#EAF1F7]/50"
        >
          <p className="text-right mb-10">{ptap.lugarFecha}</p>

          <div
            className={`grid gap-8 text-center text-[10.5pt] ${
              ptap.integrantes.length > 1 ? 'grid-cols-2' : 'grid-cols-1 max-w-xs mx-auto'
            }`}
          >
            {ptap.integrantes.map((m, i) => (
              <div key={m.id} className="pt-8">
                <div className="border-t border-black pt-1 font-bold">
                  {m.apellidosNombres || `Integrante ${i + 1}`}
                </div>
                <div>DNI: {m.matriculaDni}</div>
              </div>
            ))}
          </div>

          <div className="mt-14 max-w-sm mx-auto text-center text-[10.5pt]">
            <div className="border-t border-black pt-1 font-bold">{ptap.tutorNombre}</div>
            <div className="uppercase">{ptap.tutorCargo}</div>
          </div>
        </section>
      </A4Sheet>

      {/* ANEXO 1: CARTA DE AUTORIZACIÓN DEL TAP */}
      {ptap.anexos.includeCartaAutorizacion && (
        <A4Sheet
          showBanner={ptap.showInstitutionalBanner}
          onClick={() => onSelectSection?.('anexos')}
        >
          <div className="text-center font-bold uppercase mb-6">
            CARTA DE AUTORIZACIÓN DEL TAP
          </div>
          <p className="text-right mb-6">{ptap.anexos.cartaFecha}</p>
          <div className="mb-5">
            <p className="font-bold">Señor(a):</p>
            <p>{ptap.anexos.cartaDestinatario}</p>
            <p className="font-bold">{ptap.anexos.cartaEmpresa}</p>
            <p>Presente. –</p>
          </div>

          <p className="text-justify mb-4" style={{textIndent: '1.27cm'}}>
            De mi especial consideración:
          </p>
          <p className="text-justify mb-4" style={{textIndent: '1.27cm'}}>
            Es grato dirigirme a usted para saludarlo cordialmente y, a su vez, solicitar su autorización para que{' '}
            {ptap.integrantes.length > 1 ? 'los estudiantes/egresados ' : 'el(la) estudiante/egresado(a) '}
            <strong>
              {ptap.integrantes.map((m) => `${m.apellidosNombres} (DNI N.° ${m.matriculaDni})`).join(' y ')}
            </strong>{' '}
            del programa de estudios de <strong>{ptap.programaEstudios}</strong> del Instituto de Educación Superior
            Tecnológico Público de las Fuerzas Armadas (IESTPFFAA), pueda(n) desarrollar su Trabajo de Aplicación
            Profesional (TAP) titulado: <em>"{ptap.title}"</em>, en la institución que dignamente dirige.
          </p>
          <p className="text-justify mb-8" style={{textIndent: '1.27cm'}}>
            Agradeciendo anticipadamente la atención brindada y las facilidades para el recojo de información con fines
            estrictamente académicos, hago propicia la ocasión para expresarle los sentimientos de mi especial estima.
          </p>
          <p className="mb-16" style={{textIndent: '1.27cm'}}>
            Atentamente,
          </p>
          <div className="max-w-sm mx-auto text-center text-[10.5pt] mt-16">
            <div className="border-t border-black pt-1 font-bold">Autorización / Firma y Sello</div>
            <div>{ptap.anexos.cartaDestinatario}</div>
            <div>{ptap.anexos.cartaEmpresa}</div>
          </div>
        </A4Sheet>
      )}

      {/* ANEXO 2: DECLARACIÓN JURADA (MODELO OFICIAL IESTPFFAA) */}
      {ptap.anexos.includeDeclaracionJurada &&
        ptap.integrantes.map((m) => (
          <A4Sheet
            key={m.id}
            showBanner={ptap.showInstitutionalBanner}
            onClick={() => onSelectSection?.('anexos')}
          >
            <div className="text-center font-bold uppercase mt-6 mb-10">
              DECLARACIÓN JURADA
            </div>

            <p className="text-justify mb-8">
              Yo{' '}
              <span className="inline-block min-w-[6.8cm] border-b border-dotted border-black px-2 text-center font-semibold">
                {m.apellidosNombres}
              </span>
              , identificado con documento de identidad N°{' '}
              <span className="inline-block min-w-[2.8cm] border-b border-dotted border-black px-2 text-center font-semibold font-mono-num">
                {m.matriculaDni}
              </span>
              , estudiante del programa de estudios de{' '}
              <span className="inline-block min-w-[4.5cm] border-b border-dotted border-black px-2 text-center font-semibold">
                {ptap.programaEstudios}
              </span>
              , del ciclo{' '}
              <span className="inline-block min-w-[1.5cm] border-b border-dotted border-black px-2 text-center font-semibold">
                {ptap.anexos.declaracionCiclo || 'IV'}
              </span>{' '}
              me comprometo una vez aprobado el Perfil del Trabajo de Aplicación Profesional y designado el asesor
              mediante Resolución Directoral a desarrollarlo hasta su finalización para ser sustentado con mi compañero
              de grupo, de presentarse alguna dificultad que NO me permita mi participación en el desarrollo del
              trabajo, autorizo mi SEPARACIÓN para que mi compañero continúe con el trabajo, sin perjuicio alguno.
            </p>

            <p className="text-center mb-10">
              Me afirmo y ratifico del contenido de este documento.
            </p>

            <p className="text-left mb-14">
              Fecha{' '}
              <span className="inline-block min-w-[5cm] border-b border-dotted border-black px-2">
                {ptap.anexos.declaracionFecha}
              </span>
            </p>

            <div className="flex items-start justify-between gap-8 mt-12">
              <div className="w-80 space-y-5 text-[10.5pt]">
                <div>
                  <div className="text-[9.5pt] uppercase tracking-wide">NOMBRES Y APELLIDOS</div>
                  <div className="border-b border-black pb-0.5 pt-1 font-medium">
                    {m.apellidosNombres}
                  </div>
                </div>
                <div className="flex items-end gap-2">
                  <span className="text-[9.5pt] uppercase">FIRMA</span>
                  <div className="flex-1 border-b border-black pb-0.5 pt-4" />
                </div>
                <div className="flex items-end gap-2">
                  <span className="text-[9.5pt] uppercase">DNI</span>
                  <div className="flex-1 border-b border-black pb-0.5 px-2 font-mono-num">
                    {m.matriculaDni}
                  </div>
                </div>
              </div>

              <div className="flex h-32 w-24 flex-col justify-end border border-black pb-2 text-center">
                <span className="text-[9pt] uppercase">HUELLA DIGITAL</span>
              </div>
            </div>
          </A4Sheet>
        ))}
      </div>
    </PtapZoomContext.Provider>
  );
};
