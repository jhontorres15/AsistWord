import memeAprobado from '../assets/images/meme_aprobado_profe_1796887052671.jpg';
import memeCafeExportar from '../assets/images/meme_cafe_exportar_1796887712813.jpg';
import memeDetective from '../assets/images/meme_detective_auditoria_1796887711427.jpg';
import memeGraficos from '../assets/images/meme_graficos_mate_1796887711838.jpg';
import memeLogro from '../assets/images/meme_logro_tesis_1796887052778.jpg';
import memePensando from '../assets/images/meme_pensando_apa_1796887054435.jpg';

export type TourScope = 'tap' | 'ptap';

export type TourId =
  | 'tap-overview-tour'
  | 'tap-edit-cover'
  | 'tap-edit-section'
  | 'tap-insert-citation'
  | 'tap-add-apa-ref'
  | 'tap-create-table'
  | 'tap-add-image'
  | 'tap-create-chart'
  | 'tap-add-section'
  | 'tap-add-appendix'
  | 'tap-audit-export'
  | 'ptap-overview-tour'
  | 'ptap-datos-integrantes'
  | 'ptap-edit-section'
  | 'ptap-insert-citation'
  | 'ptap-objetivos-justificacion'
  | 'ptap-schedule'
  | 'ptap-budget'
  | 'ptap-add-apa-ref'
  | 'ptap-anexos-export';

export type TourActionKey =
  | 'tap:mode-word'
  | 'tap:mode-split'
  | 'tap:editor-caratula'
  | 'tap:editor-cap1'
  | 'tap:editor-cap2'
  | 'tap:open-citation-insert-modal'
  | 'tap:editor-cap4'
  | 'tap:open-table-modal'
  | 'tap:open-chart-modal'
  | 'tap:editor-cap3'
  | 'tap:open-figure-modal'
  | 'tap:tab-referencias'
  | 'tap:open-citation-ref-modal'
  | 'tap:open-sidebar-editor'
  | 'tap:open-add-section-modal'
  | 'tap:editor-apendices'
  | 'tap:tab-auditoria'
  | 'tap:tab-word'
  | 'tap:close-modals'
  | 'ptap:mode-split'
  | 'ptap:split-datos'
  | 'ptap:split-cronograma'
  | 'ptap:tab-datos'
  | 'ptap:sidebar-problema'
  | 'ptap:open-citation-insert-modal'
  | 'ptap:tab-objetivos'
  | 'ptap:tab-tecnica'
  | 'ptap:tab-cronograma'
  | 'ptap:tab-presupuesto'
  | 'ptap:tab-referencias'
  | 'ptap:open-citation-ref-modal'
  | 'ptap:tab-anexos'
  | 'ptap:tab-auditoria'
  | 'ptap:close-modals';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TourStep {
  id: string;
  title: string;
  description: string;
  humorCaption: string;
  memeImage: string;
  memeAlt: string;
  targetSelector?: string;
  placement?: TourPlacement;
  actionKey?: TourActionKey;
  isCompletion?: boolean;
}

export interface TourDefinition {
  id: TourId;
  scope: TourScope;
  title: string;
  shortDesc: string;
  estimatedTime: string;
  steps: TourStep[];
}

export const INTERACTIVE_TOURS: TourDefinition[] = [
  // ==================== TAP TOURS (11) ====================
  {
    id: 'tap-overview-tour',
    scope: 'tap',
    title: 'Recorrido general: Conoce todo el editor TAP',
    shortDesc: 'Descubre Hoja Word A4, Pantalla Dividida sincronizada, Vista A4 de impresión y todas las herramientas.',
    estimatedTime: '5 pasos',
    steps: [
      {
        id: 'tap-ov-1',
        title: '6 modos de trabajo en la barra superior',
        description:
          'Cambia cuando quieras entre Hoja Word A4 (escribir directo sobre la hoja), Por secciones (edición enfocada), Dividido (editor + vista previa A4), Vista A4 (cómo saldrá impreso), Citas APA y Auditoría.',
        humorCaption: 'Un solo proyecto, seis formas cómodas de trabajarlo.',
        memeImage: memePensando,
        memeAlt: 'Capibara explorando la barra de vistas',
        targetSelector: '[data-tour="tap-view-switcher"]',
        placement: 'bottom',
        actionKey: 'tap:mode-word',
      },
      {
        id: 'tap-ov-2',
        title: '¿Qué puedes hacer en "Hoja Word A4"?',
        description:
          'Aquí escribes directo sobre el documento, aplicas negrita, cursiva o listas arriba, y al pasar el mouse o hacer clic derecho sobre una sección creas subsecciones, tablas, imágenes (o Ctrl+V), gráficos estadísticos y citas APA en vivo.',
        humorCaption: 'Es como Word, pero ya configurado en Arial 12 y 2,54 cm.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando la Hoja Word A4',
        targetSelector: '[data-tour="tap-word-ribbon"]',
        placement: 'bottom',
        actionKey: 'tap:mode-word',
      },
      {
        id: 'tap-ov-3',
        title: 'Menú lateral sincronizado al hacer clic',
        description:
          'Si estás en Hoja Word A4 o en Pantalla Dividida y seleccionas cualquier capítulo o apartado del menú izquierdo, la vista salta de frente a esa sección exacta. Desde "+ Sección" también creas subcapítulos hasta nivel 4.',
        humorCaption: 'Adiós a bajar 40 páginas buscando el 3.4.',
        memeImage: memeGraficos,
        memeAlt: 'Capibara usando el menú lateral sincronizado',
        targetSelector: '[data-tour="sidebar-nav-tree"]',
        placement: 'right',
        actionKey: 'tap:mode-split',
      },
      {
        id: 'tap-ov-4',
        title: 'Vista Dividida y "Vista A4" real de impresión',
        description:
          'En Dividido ves tus cambios en tiempo real al costado, y en Vista A4 revisas el documento completo tal como se imprimirá o exportará: páginas romanas en preliminares, arábigas en capítulos, tablas sin líneas verticales e índices actualizados.',
        humorCaption: 'Sin sorpresas cuando vayas a imprimir y empastar.',
        memeImage: memeDetective,
        memeAlt: 'Capibara revisando la Vista A4 de impresión',
        targetSelector: '[data-tour="tap-split-preview"]',
        placement: 'left',
        actionKey: 'tap:mode-split',
      },
      {
        id: 'tap-ov-5',
        title: 'Auditoría normativa, Apéndices y Exportación',
        description:
          'La Auditoría verifica reglas IESTPFFAA (10 fotos en 3.4, paridad 1:1 Objetivos/Conclusiones, apéndices citados y referencias). Arriba exportas a Word (.docx), PDF o descargas tu respaldo offline (.json) en Proyectos.',
        humorCaption: 'Todo listo, validado y respaldado sin depender de internet.',
        memeImage: memeCafeExportar,
        memeAlt: 'Capibara exportando su proyecto con tranquilidad',
        targetSelector: '[data-tour="tap-word-topbar-export"]',
        placement: 'bottom',
        actionKey: 'tap:tab-auditoria',
      },
      {
        id: 'tap-ov-done',
        title: '¡Recorrido general TAP completado!',
        description:
          'Ahora ya conoces todo el sistema. Si quieres practicar alguna herramienta específica (tablas, gráficos, citas o apéndices), abre su guía corta desde este menú.',
        humorCaption: 'El capibara te declara listo para armar un TAP de 20.',
        memeImage: memeLogro,
        memeAlt: 'Capibara graduado celebrando',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-edit-cover',
    scope: 'tap',
    title: 'Carátula, insignia y autores',
    shortDesc: 'Configura el escudo IESTPFFAA, título oficial (15–20 palabras), autores y asesor.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'cover-step-1',
        title: 'Personaliza la insignia institucional',
        description:
          'En la sección Carátula puedes mantener la insignia oficial o subir una personalizada y revisar las dos líneas del instituto en Arial 14.',
        humorCaption: 'Primera impresión de diez antes que abran el primer capítulo.',
        memeImage: memePensando,
        memeAlt: 'Capibara revisando la carátula oficial',
        targetSelector: '[data-tour="cover-logo-box"]',
        placement: 'right',
        actionKey: 'tap:editor-caratula',
      },
      {
        id: 'cover-step-2',
        title: 'Cuida el título, autores y asesor',
        description:
          'El sistema valida automáticamente que el título tenga entre 15 y 20 palabras, en mayúsculas, sin comillas ni punto final, y actualiza el nombre del proyecto.',
        humorCaption: 'Sin punto final en el título: regla sagrada del jurado.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara profesor aprobando la portada',
        targetSelector: '[data-tour="cover-title-box"]',
        placement: 'top',
        actionKey: 'tap:editor-caratula',
      },
      {
        id: 'cover-done',
        title: '¡Felicidades! Portada oficial lista',
        description:
          'Tu Carátula queda centrada en hoja A4 con márgenes exactos y lista para generar las páginas preliminares romanas.',
        humorCaption: 'El capibara aprueba esa carátula impecable.',
        memeImage: memeLogro,
        memeAlt: 'Capibara festejando con birrete',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-edit-section',
    scope: 'tap',
    title: 'Cómo editar una sección',
    shortDesc: 'Navega por el índice, aplica formato y redacta con guardado automático.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'edit-step-1',
        title: 'Elige cualquier apartado en el menú',
        description:
          'Haz clic en cualquier sección de los Preliminares o Capítulos I al V para abrir su contenido y su regla normativa.',
        humorCaption: 'Todo el proyecto ordenado sin perderte en 50 páginas.',
        memeImage: memePensando,
        memeAlt: 'Capibara leyendo el índice del proyecto',
        targetSelector: '[data-tour="sidebar-nav-tree"]',
        placement: 'right',
        actionKey: 'tap:editor-cap1',
      },
      {
        id: 'edit-step-2',
        title: 'Usa la barra rápida de redacción',
        description:
          'Aplica negrita, cursiva, listas, subtítulos Nivel 3/4 o inserta citas APA, gráficos, figuras y tablas desde la barra superior.',
        humorCaption: 'Arial 12, interlineado 1,5 y sangría 1,27 cm van solos.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara mostrando barra de herramientas',
        targetSelector: '[data-tour="editor-toolbar-format"]',
        placement: 'bottom',
        actionKey: 'tap:editor-cap1',
      },
      {
        id: 'edit-step-3',
        title: 'Redacta con clic derecho y Ctrl+V',
        description:
          'Escribe directamente en el área de texto. Todo se guarda en automático en tu navegador (IndexedDB), incluso sin internet.',
        humorCaption: 'Si se va el Wi-Fi o la luz, tu avance sigue intacto.',
        memeImage: memeCafeExportar,
        memeAlt: 'Capibara tranquilo tomando café mientras redacta',
        targetSelector: '[data-tour="editor-textarea"]',
        placement: 'top',
        actionKey: 'tap:editor-cap1',
      },
      {
        id: 'edit-done',
        title: '¡Felicidades! Dominas la edición',
        description:
          'También puedes usar la vista "Hoja Word A4" para escribir directamente sobre las hojas simuladas.',
        humorCaption: 'Listo para avanzar tu titulación sin estrés.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando avance de tesis',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-insert-citation',
    scope: 'tap',
    title: 'Cómo insertar una cita en el texto',
    shortDesc: 'Inserta citas parentéticas, narrativas, cortas (<40 pal.) o largas en bloque.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'cit-step-1',
        title: 'Pulsa "Cita APA" donde está tu cursor',
        description:
          'Coloca el cursor dentro del texto y haz clic en "Cita APA" (o haz clic derecho y elige Cita APA en el menú contextual).',
        humorCaption: 'Cero paréntesis mal cerrados ni años olvidados.',
        memeImage: memePensando,
        memeAlt: 'Capibara revisando citas APA',
        targetSelector: '[data-tour="btn-cita-apa"]',
        placement: 'bottom',
        actionKey: 'tap:editor-cap2',
      },
      {
        id: 'cit-step-2',
        title: 'Elige la modalidad APA 7 y tu fuente',
        description:
          'Escoge Parafraseo parentético (Autor, año), narrativo Autor (año), Cita textual corta (<40 palabras) o Cita larga en bloque (≥40 palabras con sangría).',
        humorCaption: '¿Más de 40 palabras? El bloque con sangría se arma solo.',
        memeImage: memeDetective,
        memeAlt: 'Capibara detective verificando modalidad APA',
        targetSelector: '[data-tour="citation-insert-modes"]',
        placement: 'bottom',
        actionKey: 'tap:open-citation-insert-modal',
      },
      {
        id: 'cit-step-3',
        title: 'Inserta en la sección con un clic',
        description:
          'Revisa la vista previa abajo y pulsa "Insertar en sección". La cita se inserta al instante y queda enlazada a tu lista de Referencias.',
        humorCaption: 'Cita vinculada y auditada automáticamente.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando la cita insertada',
        targetSelector: '[data-tour="citation-insert-submit"]',
        placement: 'top',
        actionKey: 'tap:open-citation-insert-modal',
      },
      {
        id: 'cit-done',
        title: '¡Felicidades! Ya insertas citas APA 7',
        description:
          'Cada cita colocada aquí se verifica automáticamente en la Auditoría contra tus Referencias.',
        humorCaption: 'Cero citas huérfanas en tu trabajo final.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando dominio de citas APA',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-add-apa-ref',
    scope: 'tap',
    title: 'Cómo agregar una referencia APA',
    shortDesc: 'Registra fuentes verificables con orden alfabético y sangría francesa.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'ref-step-1',
        title: 'Abre el panel de Citas APA',
        description:
          'Desde la pestaña "Citas APA" ves cuántas veces citaste cada fuente. Haz clic en "Nueva fuente APA 7".',
        humorCaption: 'Prohibido Wikipedia o Rincón del Vago, ojo ahí.',
        memeImage: memeDetective,
        memeAlt: 'Capibara detectando fuentes no válidas',
        targetSelector: '[data-tour="btn-nueva-fuente"]',
        placement: 'bottom',
        actionKey: 'tap:tab-referencias',
      },
      {
        id: 'ref-step-2',
        title: 'Elige tipo y completa autor/año',
        description:
          'Selecciona Libro, Artículo, Tesis o Web e ingresa apellidos, iniciales, año y título. El sistema arma las cursivas por ti.',
        humorCaption: 'Ni un punto ni una cursiva fuera de lugar.',
        memeImage: memePensando,
        memeAlt: 'Capibara revisando fichas bibliográficas',
        targetSelector: '[data-tour="citation-modal-fields"]',
        placement: 'right',
        actionKey: 'tap:open-citation-ref-modal',
      },
      {
        id: 'ref-step-3',
        title: 'Guarda en orden alfabético',
        description:
          'Pulsa guardar para añadirla con sangría francesa de 1,27 cm. Luego podrás citarla en cualquier capítulo.',
        humorCaption: 'Sangría francesa automática sin romper la regla de Word.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara dando pulgar arriba',
        targetSelector: '[data-tour="citation-modal-submit"]',
        placement: 'top',
        actionKey: 'tap:open-citation-ref-modal',
      },
      {
        id: 'ref-done',
        title: '¡Felicidades! Referencia APA 7 lista',
        description:
          'Tu bibliografía queda ordenada alfabéticamente y validada contra las citas de tus capítulos.',
        humorCaption: 'Turnitin y tu asesor te darán el visto bueno.',
        memeImage: memeLogro,
        memeAlt: 'Capibara graduado celebrando',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-create-table',
    scope: 'tap',
    title: 'Cómo crear una tabla APA',
    shortDesc: 'Inserta tablas con bordes horizontales, título en cursiva y Nota automática.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'table-step-1',
        title: 'Abre el creador de Tabla APA',
        description:
          'En cualquier capítulo editable (vista "Por secciones"), haz clic en "Tabla APA" para abrir el editor sin líneas verticales.',
        humorCaption: 'Adiós a pelear 2 horas moviendo bordes en Word.',
        memeImage: memePensando,
        memeAlt: 'Capibara estudiante revisando apuntes APA',
        targetSelector: '[data-tour="btn-tabla-apa"]',
        placement: 'bottom',
        actionKey: 'tap:editor-cap4',
      },
      {
        id: 'table-step-2',
        title: 'Llena tus encabezados y filas',
        description:
          'Edita las columnas y filas directamente o usa "Pegar desde Excel" para cargar tus datos al instante.',
        humorCaption: 'Copia de Excel, pega aquí y listo: formato APA intacto.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara profesor aprobando el formato',
        targetSelector: '[data-tour="table-modal-grid"]',
        placement: 'top',
        actionKey: 'tap:open-table-modal',
      },
      {
        id: 'table-step-3',
        title: 'Título, Nota y guardar',
        description:
          'Agrega una Nota explicativa (Arial 10) y pulsa Insertar. Al exportar a .docx se aplicará numeración correlativa y bordes APA.',
        humorCaption: 'El jurado verá tu tabla más ordenada que desfile militar.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara dando doble pulgar arriba',
        targetSelector: '[data-tour="table-modal-submit"]',
        placement: 'top',
        actionKey: 'tap:open-table-modal',
      },
      {
        id: 'table-done',
        title: '¡Felicidades! Has creado una tabla',
        description:
          'Tu tabla queda indexada en el Índice de Tablas y se exporta a Word (.docx) con solo líneas horizontales oficiales.',
        humorCaption: 'Nivel desbloqueado: Maestro de Tablas APA 7.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando logro con birrete',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-add-image',
    scope: 'tap',
    title: 'Cómo agregar una imagen (Figura APA)',
    shortDesc: 'Sube o pega capturas con Ctrl+V con numeración de Figura y fuente APA.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'fig-step-1',
        title: 'Usa el botón Figura o Ctrl+V',
        description:
          'Haz clic en "Figura" en la barra de sección (o presiona Ctrl+V sobre el texto con una captura copiada).',
        humorCaption: 'Captura de pantalla + Ctrl+V = Figura APA lista.',
        memeImage: memePensando,
        memeAlt: 'Capibara pensando en figuras APA',
        targetSelector: '[data-tour="btn-figura-apa"]',
        placement: 'bottom',
        actionKey: 'tap:editor-cap3',
      },
      {
        id: 'fig-step-2',
        title: 'Carga o pega tu imagen',
        description:
          'Selecciona tu foto de taller o esquema, e indica si es "Elaboración propia" o de "Fuente externa".',
        humorCaption: 'Recuerda: en 3.4 Actividades el máximo guía es 10 fotos.',
        memeImage: memeDetective,
        memeAlt: 'Capibara verificando límite de fotos',
        targetSelector: '[data-tour="figure-modal-upload"]',
        placement: 'right',
        actionKey: 'tap:open-figure-modal',
      },
      {
        id: 'fig-step-3',
        title: 'Completa fuente, Nota e inserta',
        description:
          'El título irá arriba en cursiva y la Nota en Arial 10 debajo. Si es fuente externa, se registra sola en Referencias.',
        humorCaption: 'Cero dolores de cabeza con pies de foto desordenados.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara profesor contento',
        targetSelector: '[data-tour="figure-modal-submit"]',
        placement: 'top',
        actionKey: 'tap:open-figure-modal',
      },
      {
        id: 'fig-done',
        title: '¡Felicidades! Ya agregas figuras APA',
        description:
          'Todas tus figuras se numeran automáticamente y aparecen en el Índice de Figuras al instante.',
        humorCaption: 'Una imagen vale más que mil correcciones del asesor.',
        memeImage: memeLogro,
        memeAlt: 'Capibara festejando frente a su laptop',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-create-chart',
    scope: 'tap',
    title: 'Cómo crear un gráfico estadístico APA',
    shortDesc: 'Genera gráficos de barras, líneas o pastel sin salir de la app y con formato Figura.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'chart-step-1',
        title: 'Abre "Gráfico APA"',
        description:
          'Ideal para el Capítulo IV (Resultados) o encuestas: haz clic en "Gráfico APA" en la barra de herramientas de la sección.',
        humorCaption: 'Nada de capturas borrosas pegadas de Excel.',
        memeImage: memeGraficos,
        memeAlt: 'Capibara profesor señalando gráfico de barras',
        targetSelector: '[data-tour="btn-grafico-apa"]',
        placement: 'bottom',
        actionKey: 'tap:editor-cap4',
      },
      {
        id: 'chart-step-2',
        title: 'Ingresa categorías y series de datos',
        description:
          'Elige barras verticales, horizontales, líneas o pastel, añade tus indicadores y valores (ej. Antes vs. Después) y mira la vista previa en vivo.',
        humorCaption: 'Tus porcentajes de mejora listos para impresionar al jurado.',
        memeImage: memeGraficos,
        memeAlt: 'Capibara explicando barras y estadísticas',
        targetSelector: '[data-tour="chart-modal-data"]',
        placement: 'right',
        actionKey: 'tap:open-chart-modal',
      },
      {
        id: 'chart-step-3',
        title: 'Guárdalo como Figura APA',
        description:
          'Pulsa "Insertar gráfico como Figura APA". Se genera en alta nitidez con su título en cursiva y Nota automática.',
        humorCaption: '¡Directo al Índice de Figuras sin perder resolución!',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando gráfico estadístico',
        targetSelector: '[data-tour="chart-modal-submit"]',
        placement: 'top',
        actionKey: 'tap:open-chart-modal',
      },
      {
        id: 'chart-done',
        title: '¡Felicidades! Gráfico APA creado',
        description:
          'Tu gráfico estadístico ya forma parte de las figuras oficiales de tu TAP y se exportará nítido en Word y PDF.',
        humorCaption: 'Matemática y estética en un solo clic.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando gráfico perfecto',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-add-section',
    scope: 'tap',
    title: 'Cómo agregar una nueva sección',
    shortDesc: 'Crea subcapítulos jerárquicos (hasta nivel 4) dentro del índice oficial.',
    estimatedTime: '3 pasos',
    steps: [
      {
        id: 'sec-step-1',
        title: 'Pulsa "+ Sección" en el índice',
        description:
          'En la barra lateral izquierda tienes el botón "+ Sección" (o el "+" junto a cada capítulo) para añadir apartados propios.',
        humorCaption: '¿Tu carrera pide un subtema extra? Aquí se crea en 2 clics.',
        memeImage: memePensando,
        memeAlt: 'Capibara planeando capítulos',
        targetSelector: '[data-tour="btn-add-section"]',
        placement: 'right',
        actionKey: 'tap:open-sidebar-editor',
      },
      {
        id: 'sec-step-2',
        title: 'Selecciona capítulo y nivel APA',
        description:
          'Elige el capítulo y el nivel jerárquico (Nivel 2, 3 o hasta Nivel 4 como 3.4.3.6). La numeración se sugiere sola.',
        humorCaption: 'Sin descuadrar la tabla de contenidos nunca más.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara organizando jerarquías',
        targetSelector: '[data-tour="add-section-level"]',
        placement: 'right',
        actionKey: 'tap:open-add-section-modal',
      },
      {
        id: 'sec-step-3',
        title: 'Escribe el título y crea la sección',
        description:
          'Ingresa el nombre de la nueva sección y pulsa "Crear y abrir sección" para empezar a redactar dentro de ella.',
        humorCaption: 'Índice general y hoja A4 actualizados al instante.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando estructura',
        targetSelector: '[data-tour="add-section-submit"]',
        placement: 'top',
        actionKey: 'tap:open-add-section-modal',
      },
      {
        id: 'sec-done',
        title: '¡Felicidades! Sección integrada',
        description:
          'La nueva sección ya aparece en tu árbol lateral, en el Índice general y en la exportación final a Word.',
        humorCaption: 'Estructura impecable bajo normativa IESTPFFAA.',
        memeImage: memeLogro,
        memeAlt: 'Capibara festejando sección nueva',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-add-appendix',
    scope: 'tap',
    title: 'Cómo agregar un Apéndice y citarlo',
    shortDesc: 'Crea anexos A, B, C con láminas o planos y cópialos como "(Ver apéndice A)".',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'app-step-1',
        title: 'Crea un nuevo Apéndice (A, B, C...)',
        description:
          'En la sección "Apéndices" del menú lateral, haz clic en "Agregar Apéndice" para añadir un anexo en página nueva después de Referencias.',
        humorCaption: 'Aquí van planos, cuestionarios, actas o manuales completos.',
        memeImage: memePensando,
        memeAlt: 'Capibara organizando apéndices del proyecto',
        targetSelector: '[data-tour="btn-add-appendix"]',
        placement: 'bottom',
        actionKey: 'tap:editor-apendices',
      },
      {
        id: 'app-step-2',
        title: 'Adjunta láminas y cítalo en tus capítulos',
        description:
          'Completa el título, sube tus imágenes o láminas y usa el botón "(Ver apéndice A)" para copiar la referencia y pegarla en tu texto.',
        humorCaption: 'Si lo citas en los capítulos, la auditoría se pone en verde.',
        memeImage: memeDetective,
        memeAlt: 'Capibara detective verificando mención de apéndice',
        targetSelector: '[data-tour="appendix-list"]',
        placement: 'top',
        actionKey: 'tap:editor-apendices',
      },
      {
        id: 'app-done',
        title: '¡Felicidades! Apéndices dominados',
        description:
          'Tus apéndices se numerarán por letra en páginas independientes al exportar tu trabajo a Word y PDF.',
        humorCaption: 'Ni un anexo suelto ni sin mencionar.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando anexos completos',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'tap-audit-export',
    scope: 'tap',
    title: 'Auditoría normativa y exportar (.docx / .pdf)',
    shortDesc: 'Detecta errores antes de entregar y exporta tu TAP listo para empastar.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'aud-step-1',
        title: 'Revisa la Auditoría IESTPFFAA',
        description:
          'La pestaña Auditoría revisa extensión de Bases Teóricas, límite de 10 fotos en 3.4, paridad 1:1 Objetivos/Conclusiones y referencias sin citar.',
        humorCaption: 'El detective capibara atrapa errores antes que tu asesor.',
        memeImage: memeDetective,
        memeAlt: 'Capibara detective con lupa revisando lista',
        targetSelector: '[data-tour="tap-audit-panel"]',
        placement: 'top',
        actionKey: 'tap:tab-auditoria',
      },
      {
        id: 'aud-step-2',
        title: 'Exporta a Word (.docx) o PDF',
        description:
          'Cuando estés listo, descarga tu .docx con márgenes 2,54 cm, Arial 12 e interlineado 1,5 (o imprime en PDF). Recuerda guardar tu respaldo .json desde Proyectos.',
        humorCaption: 'Un cafecito tranquilo mientras Word se arma solo.',
        memeImage: memeCafeExportar,
        memeAlt: 'Capibara tomando café junto a su tesis empastada',
        targetSelector: '[data-tour="tap-word-topbar-export"]',
        placement: 'bottom',
        actionKey: 'tap:tab-word',
      },
      {
        id: 'aud-done',
        title: '¡Felicidades! Listo para sustentar',
        description:
          'Ya conoces todo el flujo completo del editor TAP: desde la Carátula hasta la Auditoría y exportación final.',
        humorCaption: 'Rumbo directo a percalina azul con letras doradas.',
        memeImage: memeLogro,
        memeAlt: 'Capibara graduado celebrando',
        actionKey: 'tap:close-modals',
        isCompletion: true,
      },
    ],
  },

  // ==================== PTAP TOURS (9) ====================
  {
    id: 'ptap-overview-tour',
    scope: 'ptap',
    title: 'Recorrido general: Conoce todo el editor PTAP',
    shortDesc: 'Explora la Pantalla Dividida sincronizada, Vista A4 de impresión, herramientas de ayuda y exportación.',
    estimatedTime: '5 pasos',
    steps: [
      {
        id: 'ptap-ov-1',
        title: 'Modos de vista para tu Perfil PTAP',
        description:
          'Arriba alternas entre Por secciones (pantalla completa), Dividido A4 (editar y ver hojas A4 en vivo), Vista A4 (revisar cómo quedará al imprimir), Citas APA y Revisión PTAP, además de exportar a .docx, PDF y .json.',
        humorCaption: 'Cambia de vista en un clic según estés redactando o revisando.',
        memeImage: memePensando,
        memeAlt: 'Capibara observando los modos de vista PTAP',
        targetSelector: '[data-tour="ptap-view-switcher"]',
        placement: 'bottom',
        actionKey: 'ptap:mode-split',
      },
      {
        id: 'ptap-ov-2',
        title: 'Menú lateral sincronizado en Pantalla Dividida',
        description:
          'Si seleccionas cualquier sección del menú (1–12) estando en Dividido A4, la vista previa de la derecha salta directo a esa hoja (como al Cronograma en hoja horizontal) para que veas al instante lo que editas.',
        humorCaption: 'Clic en el menú izquierdo y la hoja A4 viaja sola hasta ahí.',
        memeImage: memeGraficos,
        memeAlt: 'Capibara probando la sincronización del menú PTAP',
        targetSelector: '[data-tour="ptap-sidebar-nav"]',
        placement: 'right',
        actionKey: 'ptap:split-cronograma',
      },
      {
        id: 'ptap-ov-3',
        title: 'Vista A4 real con clic bidireccional',
        description:
          'A la derecha ves tu PTAP exactamente como se imprimirá: cintillo MINDEF/IESTPFFAA fijo en todas las hojas, Cronograma horizontal, Presupuesto celeste y Declaraciones Juradas. Además, si haces clic en cualquier hoja, el editor abre esa sección.',
        humorCaption: 'Vista previa viva: tocas una hoja y ya la estás editando.',
        memeImage: memeDetective,
        memeAlt: 'Capibara inspeccionando las hojas A4 de PTAP',
        targetSelector: '[data-tour="ptap-preview-pane"]',
        placement: 'left',
        actionKey: 'ptap:split-datos',
      },
      {
        id: 'ptap-ov-4',
        title: 'Herramientas guiadas en cada sección',
        description:
          'Dentro de cada apartado cuentas con contador de palabras del título (15–20), Insertar Cita APA, Banco de Verbos (Guía p. 10), constructor de Cuestionario, Cronograma (tabla o captura MS Project), Presupuesto automático y Anexos oficiales.',
        humorCaption: 'Todas las exigencias de la guía convertidas en botones simples.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando las herramientas de redacción PTAP',
        targetSelector: '[data-tour="ptap-editor-pane"]',
        placement: 'right',
        actionKey: 'ptap:tab-objetivos',
      },
      {
        id: 'ptap-ov-5',
        title: 'Revisión normativa y descarga final',
        description:
          'La pestaña Revisión PTAP detecta datos faltantes o errores antes de entregar. Cuando todo esté listo, descarga arriba tu documento oficial en Word (.docx) o PDF, o guarda una copia en .json.',
        humorCaption: 'De tu navegador directo a la entrega oficial del IESTPFFAA.',
        memeImage: memeCafeExportar,
        memeAlt: 'Capibara listo para exportar su PTAP',
        targetSelector: '[data-tour="ptap-export-actions"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-auditoria',
      },
      {
        id: 'ptap-ov-done',
        title: '¡Recorrido general PTAP completado!',
        description:
          'Ya conoces todo el funcionamiento de AsistWord PTAP. Puedes volver a este menú cuando quieras ver el paso a paso de Cronograma, Presupuesto, Citas o Anexos.',
        humorCaption: 'Tu Perfil PTAP está en buenas patas.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando con birrete',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-datos-integrantes',
    scope: 'ptap',
    title: 'Título, Línea e Integrantes (1–4)',
    shortDesc: 'Configura la carátula institucional, línea de investigación y hasta 2 integrantes.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-dat-1',
        title: 'Define el Título y el cintillo oficial',
        description:
          'Redacta el título (15–20 palabras: qué, dónde y cuándo) y activa el encabezado institucional MINDEF/IESTPFFAA para todas las hojas.',
        humorCaption: 'Al cambiar el título, el nombre de tu proyecto se actualiza solo.',
        memeImage: memePensando,
        memeAlt: 'Capibara pensando en el título del perfil',
        targetSelector: '[data-tour="ptap-title-box"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-datos',
      },
      {
        id: 'ptap-dat-2',
        title: 'Registra 1 o 2 integrantes',
        description:
          'Ingresa matrícula/DNI, apellidos, nombres, celular y correo. Si son 2 integrantes, podrás activar la Declaración Jurada automática en Anexos.',
        humorCaption: 'Equipo armado y sin errores en los DNI.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando registro de integrantes',
        targetSelector: '[data-tour="ptap-members-box"]',
        placement: 'top',
        actionKey: 'ptap:tab-datos',
      },
      {
        id: 'ptap-dat-done',
        title: '¡Felicidades! Datos iniciales completos',
        description:
          'Las secciones 1 a 4 de tu Perfil PTAP ya están estructuradas con el formato oficial de la sede Rímac.',
        humorCaption: 'Arranque perfecto para tu Perfil.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando datos completos',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-edit-section',
    scope: 'ptap',
    title: 'Navegar y editar con Vista A4',
    shortDesc: 'Muévete entre las secciones 1–12 mientras ves el documento real en tiempo real.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-ed-1',
        title: 'Usa el menú de Estructura Oficial',
        description:
          'Salta rápido entre Datos (1–4), Problema (5), Objetivos (6), Justificación (7), Descripción Técnica (8), Cronograma (9), Presupuesto (10) y Anexos (12).',
        humorCaption: 'Cada sección en su sitio, siguiendo la guía al pie de la letra.',
        memeImage: memePensando,
        memeAlt: 'Capibara navegando secciones PTAP',
        targetSelector: '[data-tour="ptap-sidebar-nav"]',
        placement: 'right',
        actionKey: 'ptap:sidebar-problema',
      },
      {
        id: 'ptap-ed-2',
        title: 'Revisa tu vista previa A4 en vivo',
        description:
          'A la derecha ves las hojas reales con su cintillo MINDEF/IESTPFFAA. Haz clic en cualquier apartado de la hoja para ir directo a editarlo.',
        humorCaption: 'Lo que ves aquí es exactamente lo que saldrá en Word y PDF.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara satisfecho con la vista previa A4',
        targetSelector: '[data-tour="ptap-preview-pane"]',
        placement: 'left',
        actionKey: 'ptap:sidebar-problema',
      },
      {
        id: 'ptap-ed-done',
        title: '¡Felicidades! Dominas el entorno PTAP',
        description:
          'Ya sabes moverte por todo el perfil y aprovechar la vista dividida para redactar sin sorpresas de formato.',
        humorCaption: 'Un paso más cerca de aprobar tu perfil.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando perfil completo',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-insert-citation',
    scope: 'ptap',
    title: 'Cómo insertar una cita APA (PTAP)',
    shortDesc: 'Inserta citas en el Planteamiento del problema o Descripción técnica.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-cit-1',
        title: 'Pulsa "Insertar Cita APA"',
        description:
          'Tanto en 5.1 Planteamiento del problema como en 8. Descripción técnica tienes este botón para colocar citas exactamente en la posición de tu cursor.',
        humorCaption: 'Sustenta tu problemática con autores reales en segundos.',
        memeImage: memePensando,
        memeAlt: 'Capibara insertando cita APA en PTAP',
        targetSelector: '[data-tour="ptap-btn-cita-problema"]',
        placement: 'bottom',
        actionKey: 'ptap:sidebar-problema',
      },
      {
        id: 'ptap-cit-2',
        title: 'Elige modalidad e inserta la cita',
        description:
          'Selecciona parafraseo parentético, narrativo o cita textual con número de página y pulsa "Insertar en sección".',
        humorCaption: '¿No registraste la fuente aún? Desde aquí mismo puedes crearla.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando cita APA en perfil',
        targetSelector: '[data-tour="citation-insert-modes"]',
        placement: 'bottom',
        actionKey: 'ptap:open-citation-insert-modal',
      },
      {
        id: 'ptap-cit-done',
        title: '¡Felicidades! Cita insertada en tu PTAP',
        description:
          'La cita quedó lista dentro de tu redacción y vinculada con la sección 11 de Referencias APA 7.',
        humorCaption: 'Sustento académico nivel pro.',
        memeImage: memeLogro,
        memeAlt: 'Capibara festejando cita APA',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-objetivos-justificacion',
    scope: 'ptap',
    title: 'Objetivos, Banco de verbos e Instrumento',
    shortDesc: 'Usa el Banco de verbos de la guía oficial y arma tu cuestionario técnico.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-obj-1',
        title: 'Aprovecha el Banco de Verbos (Guía p. 10)',
        description:
          'Abre el banco para copiar verbos en infinitivo oficiales (Analizar, Diseñar, Implementar...) y mantén correspondencia 1:1 con tus problemas específicos.',
        humorCaption: 'Nunca más dudar qué verbo usar en el objetivo específico.',
        memeImage: memePensando,
        memeAlt: 'Capibara consultando banco de verbos',
        targetSelector: '[data-tour="ptap-verb-bank-btn"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-objetivos',
      },
      {
        id: 'ptap-obj-2',
        title: 'Activa el Instrumento de recojo de datos',
        description:
          'En la sección 8 (Descripción Técnica) puedes activar e incluir un Cuestionario o Encuesta con preguntas y alternativas personalizadas.',
        humorCaption: 'Tu ficha técnica o encuesta lista en formato limpio.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara armando cuestionario técnico',
        targetSelector: '[data-tour="ptap-instrumento-box"]',
        placement: 'top',
        actionKey: 'ptap:tab-tecnica',
      },
      {
        id: 'ptap-obj-done',
        title: '¡Felicidades! Metodología PTAP lista',
        description:
          'Tus objetivos e instrumentos cumplen exactamente con la estructura pedida por la Guía Oficial.',
        humorCaption: 'Coherencia de problema a objetivos al 100%.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando metodología perfecta',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-schedule',
    scope: 'ptap',
    title: 'Cómo armar el Cronograma PTAP',
    shortDesc: 'Alterna entre Tabla Oficial IESTPFFAA o captura de MS Project en hoja horizontal.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-sch-1',
        title: 'Elige la modalidad de Cronograma',
        description:
          'Puedes usar la "Tabla Oficial IESTPFFAA" editable por meses o subir/pegar una captura de MS Project.',
        humorCaption: 'Si ya hiciste tu Gantt en Project, solo Ctrl+V aquí.',
        memeImage: memeGraficos,
        memeAlt: 'Capibara eligiendo modalidad de cronograma',
        targetSelector: '[data-tour="ptap-schedule-mode"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-cronograma',
      },
      {
        id: 'ptap-sch-2',
        title: 'Marca los meses o pega la captura',
        description:
          'Edita fechas y marca celdas en la tabla (o pega tu imagen). Al exportar a .docx o PDF saldrá en hoja horizontal A4.',
        humorCaption: 'Hoja horizontal automática con su cintillo oficial arriba.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando cronograma horizontal',
        targetSelector: '[data-tour="ptap-schedule-content"]',
        placement: 'top',
        actionKey: 'ptap:tab-cronograma',
      },
      {
        id: 'ptap-sch-done',
        title: '¡Felicidades! Cronograma PTAP listo',
        description:
          'Tu diagrama de actividades se incluirá en página apaisada completa al exportar tu perfil a Word o PDF.',
        humorCaption: 'El cronograma ya no se corta ni se aplasta.',
        memeImage: memeLogro,
        memeAlt: 'Capibara festejando cronograma perfecto',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-budget',
    scope: 'ptap',
    title: 'Cómo llenar el Presupuesto PTAP',
    shortDesc: 'Registra materiales y servicios con subtotales automáticos y tabla oficial.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-bud-1',
        title: 'Agrega Materiales y Servicios',
        description:
          'Usa "+ Agregar fila" para listar materiales, equipos y servicios con su cantidad y valor unitario en soles.',
        humorCaption: 'Sin fórmulas rotas ni peleas con la calculadora.',
        memeImage: memeGraficos,
        memeAlt: 'Capibara calculando presupuesto PTAP',
        targetSelector: '[data-tour="ptap-budget-materiales"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-presupuesto',
      },
      {
        id: 'ptap-bud-2',
        title: 'Verifica el Total General',
        description:
          'El total general se calcula automáticamente y en .docx/PDF se genera con la tabla oficial celeste de la guía.',
        humorCaption: 'Cuadra al céntimo para tu entrega de perfil.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara aprobando presupuesto cuadrado',
        targetSelector: '[data-tour="ptap-budget-total"]',
        placement: 'top',
        actionKey: 'ptap:tab-presupuesto',
      },
      {
        id: 'ptap-bud-done',
        title: '¡Felicidades! Presupuesto completado',
        description:
          'Tu sección 10 ya cumple el formato oficial y muestra los subtotales de materiales, servicios y total general.',
        humorCaption: 'Economía y formato al 100%.',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando con birrete',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-add-apa-ref',
    scope: 'ptap',
    title: 'Cómo agregar una referencia APA (PTAP)',
    shortDesc: 'Registra fuentes válidas para tu perfil con orden alfabético y sangría francesa.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-ref-1',
        title: 'Pulsa "Nueva Referencia APA 7"',
        description:
          'Desde la sección 11 puedes añadir libros, artículos, normas o tesis para respaldar tu planteamiento y descripción técnica.',
        humorCaption: 'Mínimo 5 fuentes académicas reales para evitar observaciones.',
        memeImage: memeDetective,
        memeAlt: 'Capibara revisando fuentes PTAP',
        targetSelector: '[data-tour="ptap-btn-nueva-ref"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-referencias',
      },
      {
        id: 'ptap-ref-2',
        title: 'Completa los datos de la fuente',
        description:
          'Ingresa autor, año, título y enlace o editorial. El formulario formatea las cursivas y la sangría francesa por ti.',
        humorCaption: 'Cero estrés recordando dónde iban las comas en APA.',
        memeImage: memeAprobado,
        memeAlt: 'Capibara validando ficha APA',
        targetSelector: '[data-tour="citation-modal-fields"]',
        placement: 'right',
        actionKey: 'ptap:open-citation-ref-modal',
      },
      {
        id: 'ptap-ref-done',
        title: '¡Felicidades! Referencia agregada',
        description:
          'Tu fuente ya forma parte de la lista ordenada alfabéticamente y puedes citarla dentro del problema o descripción técnica.',
        humorCaption: 'Perfil sólido y bien sustentado.',
        memeImage: memeLogro,
        memeAlt: 'Capibara festejando perfil aprobado',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
  {
    id: 'ptap-anexos-export',
    scope: 'ptap',
    title: 'Anexos, Revisión y Exportar (.docx / .pdf)',
    shortDesc: 'Genera Carta de Autorización, Declaración Jurada, revisa observaciones y exporta.',
    estimatedTime: '2 pasos',
    steps: [
      {
        id: 'ptap-anx-1',
        title: 'Configura Carta y Declaración Jurada',
        description:
          'En la sección 12 activas la Carta de Autorización (para empresas) y la Declaración Jurada (genera 1 hoja oficial con huella digital por cada integrante).',
        humorCaption: 'Formato exacto para firmar y poner tu huella digital.',
        memeImage: memePensando,
        memeAlt: 'Capibara revisando anexos y firmas',
        targetSelector: '[data-tour="ptap-anexos-box"]',
        placement: 'top',
        actionKey: 'ptap:tab-anexos',
      },
      {
        id: 'ptap-anx-2',
        title: 'Revisa errores y exporta tu PTAP',
        description:
          'Usa la pestaña Revisión PTAP para verificar requisitos y luego descarga tu .docx, PDF o respaldo .json desde la barra superior.',
        humorCaption: 'Tómate un café mientras se descarga tu perfil listo para firmar.',
        memeImage: memeCafeExportar,
        memeAlt: 'Capibara tomando café tras exportar PTAP',
        targetSelector: '[data-tour="ptap-export-actions"]',
        placement: 'bottom',
        actionKey: 'ptap:tab-auditoria',
      },
      {
        id: 'ptap-anx-done',
        title: '¡Felicidades! Dominas todo el PTAP',
        description:
          'Ya conoces de principio a fin cada herramienta del Perfil PTAP IESTPFFAA 2026.',
        humorCaption: '¡Éxitos en la aprobación de tu Perfil!',
        memeImage: memeLogro,
        memeAlt: 'Capibara celebrando perfil completo',
        actionKey: 'ptap:close-modals',
        isCompletion: true,
      },
    ],
  },
];

export function getToursByScope(scope: TourScope): TourDefinition[] {
  return INTERACTIVE_TOURS.filter((t) => t.scope === scope);
}

export function findTourById(id: TourId): TourDefinition | undefined {
  return INTERACTIVE_TOURS.find((t) => t.id === id);
}
