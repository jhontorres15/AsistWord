import React from 'react';
import {BookMarked, X} from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({isOpen, onClose}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#527DA3]" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Reglas Oficiales TAP — Guía IESTPFFAA (Rímac 2026, págs. 18–49)
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-xs leading-relaxed text-slate-700">
          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">1. Papel, márgenes, fuente y sangrías</h3>
            <p className="mt-1">
              Papel bond 80 g tamaño <strong>A4</strong> con <strong>2,54 cm</strong> en los 4 bordes. Fuente{' '}
              <strong>Arial 12 pt</strong>, interlineado <strong>1.5</strong>, sin espacio entre párrafos, alineación
              justificada y sangría de primera línea de <strong>1,27 cm</strong> (sangría francesa de 1,27 cm en
              Referencias).
            </p>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">2. Numeración y saltos de página</h3>
            <p className="mt-1">
              En el extremo superior derecho: la numeración inicia desde la Carátula (<code>i</code>, sin número
              visible) y la página en blanco siguiente (<code>ii</code>, hoja falsa contabilizada sin número visible);
              desde Agradecimientos hasta Introducción se visualiza en romanos minúscula (<code>iii, iv, v...</code>);
              y a partir del Capítulo I hasta Apéndices continúa en orden correlativo en números arábigos (por ejemplo,
              si Introducción termina en <code>ix</code>, el Capítulo I inicia en <code>10</code>). Solo se salta de
              página al terminar un capítulo (y en cada apéndice).
            </p>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">3. Extensión orientativa</h3>
            <p className="mt-1">
              Mínimo referencial de <strong>50 páginas</strong> en total: al menos <strong>4 hojas</strong> en Bases
              teóricas (2.2), mínimo <strong>10 hojas</strong> en el Capítulo III (Desarrollo del trabajo) con máximo{' '}
              <strong>10 fotografías</strong> en 3.4 Actividades, y aproximadamente <strong>2 hojas</strong> en
              Resultados (4.1).
            </p>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">4. Antecedentes, conclusiones y apéndices</h3>
            <p className="mt-1">
              Mínimo 2 antecedentes internacionales y 2 nacionales redactados en pasado (con antigüedad mínima de 05
              años indicada en la guía). Las conclusiones (5.1) responden 1:1 a los objetivos específicos (1.3.2). Todo
              apéndice (Apéndice A, B...) va en hoja aparte después de Referencias y debe citarse explícitamente en el
              cuerpo, por ejemplo: <code>(Ver apéndice A)</code>.
            </p>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">5. Figuras y Tablas en APA 7</h3>
            <p className="mt-1">
              <strong>Figuras:</strong> Arriba va <strong>Figura 1</strong> (negrita, Arial 12) y debajo el título en{' '}
              <em>cursiva</em> (Arial 11). Debajo de la imagen va <em>Nota.</em> (Arial 10) con descripción y Fuente/URL
              (si es externa, se cita y registra en Referencias). <strong>Tablas:</strong> Arriba{' '}
              <strong>Tabla 1</strong> y título en <em>cursiva</em>; solo bordes horizontales (sin líneas verticales) y{' '}
              <em>Nota.</em> inferior.
            </p>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">6. Abreviaturas APA oficiales en español</h3>
            <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3">
              <div><strong>Capítulo:</strong> cap.</div>
              <div><strong>Edición:</strong> ed.</div>
              <div><strong>Edición revisada:</strong> ed. rev.</div>
              <div><strong>Editor (es):</strong> ed. (eds.)</div>
              <div><strong>Traductor (es):</strong> trad.</div>
              <div><strong>Sin fecha:</strong> s. f.</div>
              <div><strong>Página (s):</strong> p. (pp.)</div>
              <div><strong>Volumen:</strong> Vol.</div>
              <div><strong>Número:</strong> núm.</div>
              <div><strong>Parte:</strong> Pt.</div>
              <div><strong>Suplemento:</strong> Supl.</div>
            </div>
          </section>

          <section>
            <h3 className="font-display text-sm font-bold text-slate-900">7. Atajos directos en la hoja tipo Word</h3>
            <ul className="mt-1 space-y-1">
              <li>
                <strong>Clic izquierdo en cualquier línea:</strong> escribe, borra con Backspace o crea párrafos con Enter
                automáticamente con sangría de 1,27 cm.
              </li>
              <li>
                <strong>Clic derecho en la hoja:</strong> inserta citas APA, tablas APA, gráficos estadísticos o figuras
                directamente en la posición del cursor.
              </li>
              <li>
                <strong>Ctrl+V con imagen copiada:</strong> abre el asistente de Figura APA numerada automáticamente.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
