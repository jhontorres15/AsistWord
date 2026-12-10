import {ChapterBodyKey, SectionNodeId, TapCustomSection, TapProject} from '../types/tap';

export interface SectionDefinition {
  id: SectionNodeId;
  group: 'Preliminares' | 'Capítulo I' | 'Capítulo II' | 'Capítulo III' | 'Capítulo IV' | 'Capítulo V' | 'Cierre';
  code?: string;
  label: string;
  chapterNumber?: 1 | 2 | 3 | 4 | 5;
  chapterTitle?: string;
  parentHeading?: string;
  guideRule: string;
  checklistTips: string[];
  allowFiguresAndTables?: boolean;
  isCustom?: boolean;
}

export const CHAPTER_METADATA: Record<
  1 | 2 | 3 | 4 | 5,
  {
    group: SectionDefinition['group'];
    chapterHeading: string;
    chapterSubtitle: string;
    chapterTitle: string;
    defaultNextBase: number;
  }
> = {
  1: {
    group: 'Capítulo I',
    chapterHeading: 'Capítulo I',
    chapterSubtitle: 'Determinación del problema',
    chapterTitle: 'Capítulo I. Determinación del problema',
    defaultNextBase: 6,
  },
  2: {
    group: 'Capítulo II',
    chapterHeading: 'Capítulo II',
    chapterSubtitle: 'Marco teórico',
    chapterTitle: 'Capítulo II. Marco teórico',
    defaultNextBase: 3,
  },
  3: {
    group: 'Capítulo III',
    chapterHeading: 'Capítulo III',
    chapterSubtitle: 'Desarrollo del trabajo',
    chapterTitle: 'Capítulo III. Desarrollo del trabajo',
    defaultNextBase: 5,
  },
  4: {
    group: 'Capítulo IV',
    chapterHeading: 'Capítulo IV',
    chapterSubtitle: 'Discusión de resultados',
    chapterTitle: 'Capítulo IV. Discusión de resultados',
    defaultNextBase: 2,
  },
  5: {
    group: 'Capítulo V',
    chapterHeading: 'Capítulo V',
    chapterSubtitle: 'Conclusiones y recomendaciones',
    chapterTitle: 'Capítulo V. Conclusiones y recomendaciones',
    defaultNextBase: 3,
  },
};

export function compareSectionCodes(a: string, b: string): number {
  const partsA = a.split('.').map((p) => parseInt(p, 10) || 0);
  const partsB = b.split('.').map((p) => parseInt(p, 10) || 0);
  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i++) {
    const va = partsA[i] ?? 0;
    const vb = partsB[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

export function suggestNextSectionCode(
  chapterNumber: 1 | 2 | 3 | 4 | 5,
  customSections: TapCustomSection[],
  level: 2 | 3 | 4 = 2
): string {
  const chapterCustom = customSections.filter((c) => c.chapterNumber === chapterNumber);
  if (level === 3) {
    // Default sub-section code for key sections (e.g. 2.2.1 in Cap II, 3.4.1 in Cap III)
    const baseSub = chapterNumber === 2 ? '2.2' : chapterNumber === 3 ? '3.4' : `${chapterNumber}.1`;
    const subCount = chapterCustom.filter((c) => c.code.startsWith(`${baseSub}.`)).length;
    return `${baseSub}.${subCount + 1}`;
  }
  const builtInTopNums = TAP_SECTIONS.filter((s) => s.chapterNumber === chapterNumber && s.code)
    .map((s) => parseInt(s.code!.split('.')[1] || '0', 10) || 0);
  const customTopNums = chapterCustom
    .filter((c) => c.code.split('.').length === 2)
    .map((c) => parseInt(c.code.split('.')[1] || '0', 10) || 0);
  const maxNum = Math.max(0, ...builtInTopNums, ...customTopNums);
  return `${chapterNumber}.${maxNum + 1}`;
}

export function suggestNextChildSectionCode(
  chapterNumber: 1 | 2 | 3 | 4 | 5,
  parentCode: string,
  customSections: TapCustomSection[]
): string {
  const cleanParent = parentCode.trim().replace(/\.$/, '');
  if (!cleanParent) return suggestNextSectionCode(chapterNumber, customSections, 3);
  const parentDepth = cleanParent.split('.').length;
  const prefix = `${cleanParent}.`;

  const builtInChildNums = TAP_SECTIONS.filter(
    (s) => s.chapterNumber === chapterNumber && s.code && s.code.startsWith(prefix)
  )
    .map((s) => {
      const parts = s.code!.split('.');
      return parts.length === parentDepth + 1 ? parseInt(parts[parentDepth] || '0', 10) || 0 : 0;
    })
    .filter((n) => n > 0);

  const customChildNums = customSections
    .filter((c) => c.chapterNumber === chapterNumber && c.code.trim().startsWith(prefix))
    .map((c) => {
      const parts = c.code.trim().split('.');
      return parts.length === parentDepth + 1 ? parseInt(parts[parentDepth] || '0', 10) || 0 : 0;
    })
    .filter((n) => n > 0);

  const maxChild = Math.max(0, ...builtInChildNums, ...customChildNums);
  return `${cleanParent}.${maxChild + 1}`;
}

export function buildCustomSectionDefinition(cs: TapCustomSection): SectionDefinition {
  const meta = CHAPTER_METADATA[cs.chapterNumber];
  return {
    id: cs.id,
    group: meta.group,
    code: cs.code,
    label: cs.title,
    chapterNumber: cs.chapterNumber,
    chapterTitle: meta.chapterTitle,
    guideRule:
      'Sección personalizada integrada en tu índice general. Mantiene formato oficial IESTPFFAA (Arial 12, interlineado 1.5, sangría 1,27 cm, flujo continuo sin salto de página dentro del capítulo) y admite figuras, gráficos estadísticos y tablas APA 7.',
    checklistTips: [
      'Fluye continuamente dentro del capítulo correspondiente sin salto de página.',
      'Admite citas APA 7, gráficos estadísticos, figuras y tablas.',
    ],
    allowFiguresAndTables: true,
    isCustom: true,
  };
}

export const IESTPFFAA_PROGRAMS = [
  'ANÁLISIS DE SISTEMAS',
  'CONSTRUCCIÓN CIVIL',
  'MECÁNICA AUTOMOTRIZ',
  'MECÁNICA DE PRODUCCIÓN INDUSTRIAL',
  'MANTENIMIENTO DE MAQUINARIA PESADA',
  'ELECTRÓNICA INDUSTRIAL',
  'ELECTRICIDAD INDUSTRIAL',
  'EXPLOTACIÓN MINERA',
  'TOPOGRAFÍA SUPERFICIAL Y MINERA',
  'ADMINISTRACIÓN DE SERVICIOS DE HOSTELERÍA',
  'INDUSTRIAS ALIMENTARIAS',
  'PRODUCCIÓN AGROPECUARIA',
];

export const TAP_SECTIONS: SectionDefinition[] = [
  {
    id: 'caratula',
    group: 'Preliminares',
    label: 'Carátula y página en blanco',
    guideRule:
      'Todo centrado en Arial 14/12 según jerarquía. Título en mayúsculas y negrita (15–20 palabras recomendadas), sin comillas ni punto final. Tras la carátula va una página en blanco sin numeración visible.',
    checklistTips: [
      'Encabezado institucional en Arial 14, negrita, mayúsculas y minúsculas.',
      'Título sin punto final ni comillas; se permiten comas y dos puntos.',
      'Apellidos en MAYÚSCULAS y negrita; nombres en mayúscula y minúscula.',
    ],
  },
  {
    id: 'agradecimientos',
    group: 'Preliminares',
    label: 'Agradecimientos',
    guideRule:
      'Extensión máxima de 1 hoja. La numeración inicia desde Carátula (i) y página en blanco (ii) sin número visible; Agradecimientos muestra el romano minúscula (iii) en el extremo superior derecho.',
    checklistTips: [
      'Extensión máxima: 1 página A4.',
      'Reconoce a docentes, asesor, institución o familiares en tono formal.',
    ],
  },
  {
    id: 'indices',
    group: 'Preliminares',
    label: 'Índices automáticos',
    guideRule: 'El Índice general, Índice de tablas e Índice de figuras se generan automáticamente según tu paginación A4.',
    checklistTips: [
      'Verifica que todas las figuras y tablas tengan título corto e informativo.',
    ],
  },
  {
    id: 'resumen',
    group: 'Preliminares',
    label: 'Resumen',
    guideRule:
      'Mínimo 1 hoja. Título "Resumen" centrado y en negrita. Todos los párrafos (incluido el primero) llevan sangría de 1,27 cm, alineación justificada, Arial 12 e interlineado 1.5, redactado en pasado (contexto, objetivo, metodología, resultados y conclusiones). Finaliza con "Palabras clave:" en cursiva (3 a 5 en minúsculas separadas por coma).',
    checklistTips: [
      'Redacción en tiempo pasado.',
      'Sangría de 1,27 cm y justificado desde el primer párrafo.',
      'Incluye entre 3 y 5 palabras clave en minúsculas.',
    ],
  },
  {
    id: 'abstract',
    group: 'Preliminares',
    label: 'Abstract',
    guideRule:
      'Traducción fiel al inglés del Resumen. Todos los párrafos (incluido el primero) llevan sangría de 1,27 cm, alineación justificada, Arial 12 e interlineado 1.5, seguida de "Keywords:" en minúsculas. Prohibido incluir figuras, gráficos o tablas.',
    checklistTips: [
      'Redacción académica en inglés (past tense).',
      'Sangría de 1,27 cm y justificado desde el primer párrafo.',
      'Sin tablas, gráficos ni imágenes.',
    ],
  },
  {
    id: 'introduccion',
    group: 'Preliminares',
    label: 'Introducción',
    guideRule:
      'Inicia presentando explícitamente la línea de investigación del programa de estudios. Resume el problema, objetivos, desarrollo tecnológico, resultados y la estructura de los capítulos (recomendable redactarla al final).',
    checklistTips: [
      'Menciona la línea de investigación en el primer párrafo.',
      'Describe brevemente el contenido de los Capítulos I al V.',
    ],
  },
  {
    id: 'cap1_1_1',
    group: 'Capítulo I',
    code: '1.1',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Planteamiento del problema',
    guideRule: 'Describe la situación problemática desde el contexto general hasta la realidad específica de la entidad o taller donde se aplica la solución técnica.',
    checklistTips: [
      'Contextualiza causas, síntomas técnicos y consecuencias operativas.',
      'Mantén sangría de 1,27 cm, Arial 12, interlineado 1.5 y justificado.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_2',
    group: 'Capítulo I',
    code: '1.2',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Formulación del problema',
    guideRule: 'Apartado introductorio opcional para presentar la formulación del problema antes de desagregar el problema general (1.2.1) y los problemas específicos (1.2.2).',
    checklistTips: [
      'Puedes redactar aquí un párrafo introductorio o pasar directamente a 1.2.1 y 1.2.2.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_2_1',
    group: 'Capítulo I',
    code: '1.2.1',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Problema general',
    guideRule: 'Pregunta principal que orienta el Trabajo de Aplicación Profesional, redactada con claridad y vinculada directamente al título y al objetivo general.',
    checklistTips: [
      'Formula una interrogante clara con signos ¿...?',
      'Debe guardar coherencia directa con el Objetivo general.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_2_2',
    group: 'Capítulo I',
    code: '1.2.2',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Problemas específicos',
    guideRule: 'Desagregación del problema general en interrogantes puntuales (una por cada dimensión o componente técnico del trabajo).',
    checklistTips: [
      'Cada problema específico debe corresponderse con un objetivo específico.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_3',
    group: 'Capítulo I',
    code: '1.3',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Objetivos',
    guideRule: 'Apartado introductorio opcional para contextualizar el propósito del trabajo antes de detallar el objetivo general (1.3.1) y los objetivos específicos (1.3.2).',
    checklistTips: [
      'Puedes redactar aquí un párrafo introductorio o pasar directamente a 1.3.1 y 1.3.2.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_3_1',
    group: 'Capítulo I',
    code: '1.3.1',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Objetivo general',
    guideRule: 'Propósito central del trabajo iniciado con un verbo en infinitivo (Diseñar, Implementar, Optimizar, Construir, etc.), coherente con el problema general.',
    checklistTips: [
      'Inicia con verbo en infinitivo medible y técnico.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_3_2',
    group: 'Capítulo I',
    code: '1.3.2',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Objetivos específicos',
    guideRule: 'Metas operativas concretas que permiten cumplir el objetivo general. Cada objetivo específico deberá tener una conclusión equivalente en el Capítulo V (relación 1:1).',
    checklistTips: [
      'Numera cada objetivo específico en una línea separada (1., 2., 3...) para verificar la paridad con Conclusiones.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_4',
    group: 'Capítulo I',
    code: '1.4',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Justificación',
    guideRule: 'Sustenta la pertinencia del TAP abarcando las dimensiones social, técnica, metodológica e institucional (puedes usar subtítulos de nivel 4 inline como "Justificación técnica.").',
    checklistTips: [
      'Incluye justificación social, técnica, metodológica e institucional.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap1_1_5',
    group: 'Capítulo I',
    code: '1.5',
    chapterNumber: 1,
    chapterTitle: 'Capítulo I. Determinación del problema',
    label: 'Limitaciones',
    guideRule: 'Detalla las restricciones reales encontradas durante la ejecución (tiempo, acceso a equipos, presupuesto, normativa o alcance técnico).',
    checklistTips: [
      'Sé específico sobre limitaciones operativas o técnicas reales, sin excusas genéricas.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap2_2_1',
    group: 'Capítulo II',
    code: '2.1',
    chapterNumber: 2,
    chapterTitle: 'Capítulo II. Marco teórico',
    label: 'Estado del arte',
    guideRule: 'Apartado introductorio opcional para contextualizar la revisión de antecedentes internacionales (2.1.1) y nacionales (2.1.2) vinculados al tema del TAP.',
    checklistTips: [
      'Puedes redactar aquí una síntesis introductoria antes de 2.1.1 y 2.1.2.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap2_2_1_1',
    group: 'Capítulo II',
    code: '2.1.1',
    chapterNumber: 2,
    chapterTitle: 'Capítulo II. Marco teórico',
    label: 'Antecedentes internacionales',
    guideRule: 'Incluye mínimo 2 antecedentes internacionales redactados en pasado y citados en APA 7 (autor, año, objetivo, metodología, resultados y conclusión). La guía exige antigüedad mínima de 5 años respecto al año del TAP (p. ej. 2021 o anterior para 2026, o dentro del margen establecido por tu escuela).',
    checklistTips: [
      'Mínimo 2 estudios internacionales relevantes en tiempo pasado.',
      'Registra cada antecedente con el Asistente para validar cantidad y antigüedad.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap2_2_1_2',
    group: 'Capítulo II',
    code: '2.1.2',
    chapterNumber: 2,
    chapterTitle: 'Capítulo II. Marco teórico',
    label: 'Antecedentes nacionales',
    guideRule: 'Incluye mínimo 2 antecedentes nacionales redactados en tiempo pasado con su respectiva cita APA 7 y resumen de resultados aplicables.',
    checklistTips: [
      'Mínimo 2 estudios nacionales.',
      'Cita correctamente el autor y año en APA 7 (usa "y" en vez de "&").',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap2_2_2',
    group: 'Capítulo II',
    code: '2.2',
    chapterNumber: 2,
    chapterTitle: 'Capítulo II. Marco teórico',
    label: 'Bases teóricas',
    guideRule: 'Extensión orientativa mínima de 4 hojas. Desarrolla fundamentos técnicos, normas, fórmulas y variables sustentadas mediante citas cortas, citas largas o parafraseo APA 7.',
    checklistTips: [
      'Meta orientativa: al menos 4 páginas completas.',
      'Evita copiar sin citar; vincula cada base teórica con las fuentes en Referencias.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap3_3_1',
    group: 'Capítulo III',
    code: '3.1',
    chapterNumber: 3,
    chapterTitle: 'Capítulo III. Desarrollo del trabajo',
    label: 'Finalidad',
    guideRule: 'El Capítulo III debe alcanzar como mínimo 10 hojas orientativas en conjunto. Inicia explicando la finalidad técnica concreta del desarrollo.',
    checklistTips: [
      'No hay salto de página entre 3.1, 3.2, 3.3 y 3.4; fluyen de forma continua.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap3_3_2',
    group: 'Capítulo III',
    code: '3.2',
    chapterNumber: 3,
    chapterTitle: 'Capítulo III. Desarrollo del trabajo',
    label: 'Componentes',
    guideRule: 'Describe los módulos, materiales, equipos, software o subsistemas que integran la solución técnica.',
    checklistTips: [
      'Puedes insertar tablas APA de especificaciones técnicas sin líneas verticales.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap3_3_3',
    group: 'Capítulo III',
    code: '3.3',
    chapterNumber: 3,
    chapterTitle: 'Capítulo III. Desarrollo del trabajo',
    label: 'Instrumentos de recolección de datos',
    guideRule: 'Detalla fichas técnicas, listas de cotejo, protocolos de medición, calibradores o cuestionarios utilizados para validar el trabajo.',
    checklistTips: [
      'Si adjuntas un formato extenso, cítalo como "(Ver apéndice A)" y agrégalo en Apéndices.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap3_3_4',
    group: 'Capítulo III',
    code: '3.4',
    chapterNumber: 3,
    chapterTitle: 'Capítulo III. Desarrollo del trabajo',
    label: 'Actividades',
    guideRule: 'Relata cronológicamente los procedimientos ejecutados por cada componente. Máximo 10 fotografías/evidencias visuales en esta sección, cada una rotulada como Figura con Fuente y Nota.',
    checklistTips: [
      'Orden cronológico por componente técnico.',
      'Límite máximo en Actividades: 10 fotografías.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap4_4_1',
    group: 'Capítulo IV',
    code: '4.1',
    chapterNumber: 4,
    chapterTitle: 'Capítulo IV. Discusión de resultados',
    label: 'Resultados',
    guideRule: 'Extensión aproximada de 2 hojas. Redactado en pasado y tercera persona, contrastando los datos obtenidos con tablas, figuras y los antecedentes del Capítulo II.',
    checklistTips: [
      'Redacción impersonal en tercera persona y tiempo pasado.',
      'Respalda cada hallazgo con una Tabla o Figura numerada.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap5_5_1',
    group: 'Capítulo V',
    code: '5.1',
    chapterNumber: 5,
    chapterTitle: 'Capítulo V. Conclusiones y recomendaciones',
    label: 'Conclusiones',
    guideRule: 'Ordenadas por importancia y en correspondencia estricta 1:1 con cada Objetivo específico planteado en 1.3.2 (además de la conclusión general).',
    checklistTips: [
      'Verifica que el número de conclusiones coincida con tus objetivos específicos.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'cap5_5_2',
    group: 'Capítulo V',
    code: '5.2',
    chapterNumber: 5,
    chapterTitle: 'Capítulo V. Conclusiones y recomendaciones',
    label: 'Recomendaciones',
    guideRule: 'Propuestas prácticas de mejora, mantenimiento, escalamiento o futuras aplicaciones dirigidas al instituto o a la entidad beneficiaria.',
    checklistTips: [
      'Deben derivarse directamente de las conclusiones y limitaciones detectadas.',
    ],
    allowFiguresAndTables: true,
  },
  {
    id: 'referencias',
    group: 'Cierre',
    label: 'Referencias',
    guideRule: 'Título centrado en negrita. Lista en orden alfabético por apellido del primer autor con sangría francesa de 1,27 cm. Prohibido citar Wikipedia u fuentes no verificables.',
    checklistTips: [
      'Usa "y" en vez de "&" para autores en español.',
      'Verifica que toda cita en el texto exista en Referencias.',
    ],
  },
  {
    id: 'apendices',
    group: 'Cierre',
    label: 'Apéndices',
    guideRule: 'Cada apéndice (Apéndice A, Apéndice B...) se ubica en una página nueva después de Referencias y debe estar mencionado explícitamente en el texto, por ejemplo: (Ver apéndice A).',
    checklistTips: [
      'Cada apéndice aparece en hoja separada.',
      'Toda letra de apéndice debe ser citada dentro de los capítulos.',
    ],
  },
];

export const CHAPTER_BODY_KEYS: ChapterBodyKey[] = [
  'cap1_1_1',
  'cap1_1_2',
  'cap1_1_2_1',
  'cap1_1_2_2',
  'cap1_1_3',
  'cap1_1_3_1',
  'cap1_1_3_2',
  'cap1_1_4',
  'cap1_1_5',
  'cap2_2_1',
  'cap2_2_1_1',
  'cap2_2_1_2',
  'cap2_2_2',
  'cap3_3_1',
  'cap3_3_2',
  'cap3_3_3',
  'cap3_3_4',
  'cap4_4_1',
  'cap5_5_1',
  'cap5_5_2',
];

export function formatProjectDisplayName(modality: 'ptap' | 'tap', rawTitle?: string): string {
  const prefix = modality === 'ptap' ? 'PTAP' : 'TAP';
  const cleaned = (rawTitle || '')
    .replace(/\s+/g, ' ')
    .replace(/^(PTAP|TAP)\s*[-—:]\s*/i, '')
    .trim();
  return cleaned ? `${prefix} - ${cleaned}` : `${prefix} - Nuevo proyecto`;
}

export function createBlankTapProject(customTitle?: string): TapProject {
  const now = Date.now();
  const defaultTitle =
    'IMPLEMENTACIÓN DE UN SISTEMA DE GESTIÓN PREVENTIVA PARA OPTIMIZAR LA DISPONIBILIDAD OPERATIVA EN TALLERES DE MANTENIMIENTO';
  const trimmed = (customTitle || '').trim();
  const isGeneric =
    !trimmed || /^(Nuevo Proyecto TAP|TAP Modelo|Mi TAP)/i.test(trimmed);
  const title = isGeneric ? defaultTitle : trimmed.toUpperCase();
  const name = formatProjectDisplayName('tap', title);

  return {
    id: `tap_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    createdAt: now,
    updatedAt: now,
    cover: {
      institutionLine1: 'Instituto de Educación Superior Tecnológico Público',
      institutionLine2: '“De las Fuerzas Armadas”',
      title,
      program: 'MECÁNICA AUTOMOTRIZ',
      lineaInvestigacion: 'Innovación Tecnológica y Mantenimiento de Sistemas Electromecánicos',
      authors: [
        {id: 'auth_1', apellidos: 'QUISPE MAMANI', nombres: 'Carlos Alberto'},
      ],
      advisor: {
        grado: 'Ing.',
        apellidos: 'MENDOZA VARGAS',
        nombres: 'Luis Fernando',
      },
      year: '2026',
    },
    preliminaries: {
      agradecimientos:
        'A Dios y a mi familia por su respaldo constante durante los años de formación profesional técnica en el Instituto de Educación Superior Tecnológico Público “De las Fuerzas Armadas”.\n\nAsimismo, expreso mi reconocimiento a los docentes del programa de estudios y a mi asesor por la orientación metodológica y técnica brindada durante el desarrollo del presente Trabajo de Aplicación Profesional.',
      resumen:
        'El presente Trabajo de Aplicación Profesional tuvo como propósito diagnosticar, diseñar e implementar una mejora técnica orientada a resolver las fallas recurrentes registradas en el área operativa evaluada. Durante el diagnóstico inicial se identificaron tiempos muertos elevados y ausencia de registros estandarizados de control.\n\nPara alcanzar los objetivos propuestos, se aplicó una metodología de desarrollo tecnológico estructurada en cuatro fases: levantamiento de línea base mediante listas de cotejo y fichas técnicas, diseño de la propuesta de intervención, ejecución controlada de actividades en campo y evaluación comparativa de indicadores antes y después de la implementación.\n\nLos resultados demostraron una reducción significativa en las incidencias operativas y una mejora verificable en los tiempos de respuesta del sistema intervenido. Se concluyó que la estandarización de procedimientos y la instrumentación adecuada permiten sostener la eficiencia técnica con recursos accesibles para la institución.',
      palabrasClave: ['mantenimiento preventivo', 'gestión operativa', 'disponibilidad técnica', 'diagnóstico'],
      abstract:
        'This Professional Application Work aimed to diagnose, design, and implement a technical improvement focused on resolving recurring failures recorded in the evaluated operational area. During the initial diagnosis, high downtime and the absence of standardized control records were identified.\n\nTo achieve the proposed objectives, a technological development methodology structured in four phases was applied: baseline assessment using checklists and technical sheets, design of the intervention proposal, controlled execution of field activities, and comparative evaluation of indicators before and after implementation.\n\nThe results demonstrated a significant reduction in operational incidents and a verifiable improvement in the response times of the intervened system. It was concluded that process standardization and proper instrumentation sustain technical efficiency using accessible resources for the institution.',
      introduccion:
        'El presente Trabajo de Aplicación Profesional se enmarca en la línea de investigación Innovación Tecnológica y Mantenimiento de Sistemas Electromecánicos del Instituto de Educación Superior Tecnológico Público “De las Fuerzas Armadas”. Surge ante la necesidad de atender la problemática operativa identificada en el taller técnico mediante una solución replicable y fundamentada.\n\nEl estudio plantea como objetivo general optimizar la disponibilidad operativa mediante protocolos técnicos estructurados y verificación instrumental. Para ello, se desarrolló una secuencia organizada en cinco capítulos: el Capítulo I expone el planteamiento, formulación, objetivos, justificación y limitaciones; el Capítulo II desarrolla el estado del arte y las bases teóricas bajo normativa APA séptima edición; el Capítulo III detalla la finalidad, componentes, instrumentos y actividades ejecutadas; el Capítulo IV presenta la discusión de resultados; y finalmente el Capítulo V formula las conclusiones y recomendaciones pertinentes.',
    },
    sections: {
      cap1_1_1:
        'En el entorno industrial y de servicios técnicos actual, la confiabilidad de los equipos determina directamente la continuidad operativa y la seguridad del personal. En el contexto específico del área evaluada, se evidenció una programación empírica de intervenciones que generaba paradas imprevistas y sobrecostos de reparación.\n\nDe mantenerse dicha situación, las fallas recurrentes incrementarían el deterioro prematuro de los componentes críticos, afectando la calidad del servicio formativo y productivo.',
      cap1_1_2: '',
      cap1_1_2_1:
        '¿De qué manera la implementación de un sistema estandarizado de gestión preventiva optimiza la disponibilidad operativa en los equipos evaluados durante el periodo 2026?',
      cap1_1_2_2:
        '1. ¿Cuál es el estado técnico actual y el nivel de criticidad de los equipos mediante diagnóstico instrumental?\n2. ¿Qué componentes y protocolos técnicos requiere el sistema de gestión preventiva para mitigar las fallas frecuentes?\n3. ¿Cuál es el impacto cuantitativo de la implementación sobre el tiempo medio entre fallas y la disponibilidad operativa?',
      cap1_1_3: '',
      cap1_1_3_1:
        'Implementar un sistema estandarizado de gestión preventiva para optimizar la disponibilidad operativa de los equipos evaluados durante el periodo 2026.',
      cap1_1_3_2:
        '1. Diagnosticar la situación técnica inicial y el historial de incidencias de los equipos críticos.\n2. Diseñar y ejecutar los protocolos técnicos, formatos de control y rutinas preventivas para cada subsistema.\n3. Evaluar la mejora alcanzada en los indicadores de disponibilidad operativa y reducción de paradas no programadas.',
      cap1_1_4:
        '#### Justificación social. El proyecto beneficia directamente a los operadores y estudiantes al reducir riesgos de incidentes mecánicos y garantizar condiciones seguras de trabajo.\n#### Justificación técnica. Permite aplicar criterios normalizados de inspección, lubricación, ajuste y registro instrumental acorde con las especificaciones de los fabricantes.\n#### Justificación metodológica. Aporta fichas técnicas, listas de cotejo y matrices de criticidad validadas que pueden replicarse en otros talleres del programa de estudios.\n#### Justificación institucional. Fortalece la capacidad instalada del IESTPFFAA y contribuye al cumplimiento de sus líneas de investigación aplicada.',
      cap1_1_5:
        'Durante el desarrollo del trabajo se presentaron limitaciones vinculadas al horario restringido de acceso a las máquinas en uso académico y a la disponibilidad inmediata de ciertos repuestos especializados en el mercado local.',
      cap2_2_1: '',
      cap2_2_1_1:
        'En el ámbito internacional, Torres (2020) desarrolló una investigación sobre mantenimiento centrado en la confiabilidad en talleres técnicos de Colombia. El estudio tuvo como objetivo reducir las detenciones imprevistas mediante matrices de criticidad, empleando una metodología aplicada con listas de verificación en 18 unidades. Los resultados reportaron un incremento de 14 % en la disponibilidad operativa, concluyendo que la estandarización documental resulta determinante antes de adquirir nuevo equipamiento.\n\nPor su parte, Ramírez y Gómez (2019) analizaron la implementación de planes preventivos en sistemas electromecánicos en Ecuador. Con un enfoque cuantitativo descriptivo y registros de órdenes de trabajo, evidenciaron una disminución de 28 % en fallas correctivas durante seis meses de seguimiento, concluyendo que la capacitación del operador complementa la eficacia técnica del plan.',
      cap2_2_1_2:
        'A nivel nacional, Paredes (2020) ejecutó un trabajo de aplicación profesional en Lima orientado a la mejora del mantenimiento preventivo en equipos de diagnóstico técnico. Mediante fichas de inspección y análisis de fallas recurrentes, logró reducir el tiempo medio de reparación en 22 %, concluyendo que el registro sistemático de intervenciones optimiza el control de repuestos.\n\nAsimismo, Huamán y Chávez (2021) evaluaron protocolos de inspección preventiva en talleres tecnológicos de Lima Metropolitana. Aplicaron listas de cotejo validadas y compararon indicadores pre y post intervención, obteniendo una mejora de 16 % en cumplimiento de rutinas programadas y recomendando la digitalización periódica de bitácoras.',
      cap2_2_2:
        'El mantenimiento preventivo comprende el conjunto de acciones planificadas de inspección, limpieza, calibración y sustitución programada destinadas a conservar la capacidad funcional de un activo antes de la ocurrencia de fallas funcionales (Torres, 2020).\n\nLa gestión de disponibilidad operativa relaciona el tiempo efectivo en que un sistema permanece apto para operar respecto al tiempo total programado, constituyendo un indicador clave para evaluar la efectividad de toda intervención técnica (Paredes, 2020).',
      cap3_3_1:
        'El desarrollo del presente Trabajo de Aplicación Profesional tuvo como finalidad dotar al área técnica de una metodología práctica, documentada y verificable para ejecutar rutinas preventivas periódicas sin interrumpir el cronograma operativo principal.',
      cap3_3_2:
        'El sistema implementado se estructuró en tres componentes fundamentales: inventario codificado de activos críticos, cartillas visuales de inspección diaria y semanal, y un registro consolidado de órdenes de servicio preventivo con umbrales de tolerancia técnica.',
      cap3_3_3:
        'Para la recolección de datos de campo se emplearon tres instrumentos: ficha de inspección técnica inicial, lista de cotejo de cumplimiento preventivo y bitácora cronológica de fallas y tiempos de parada (Ver apéndice A).',
      cap3_3_4:
        'Las actividades se ejecutaron de manera secuencial conforme a cada componente diseñado. En primer lugar, se realizó el levantamiento físico y codificación de equipos; en segundo lugar, se calibraron los parámetros base de operación; finalmente, se ejecutaron las jornadas piloto de mantenimiento preventivo registrando la evidencia operativa correspondiente.',
      cap4_4_1:
        'Tras culminar el periodo de implementación y contrastar las mediciones registradas con los instrumentos descritos, se verificó una mejora sustancial en la continuidad operativa de los equipos intervenidos.\n\nLos indicadores consolidados en la Tabla 1 evidencian la reducción sostenida de paradas imprevistas, guardando coherencia con lo reportado previamente por Paredes (2020) y Torres (2020) en entornos técnicos similares.',
      cap5_5_1:
        '1. Se diagnosticó satisfactoriamente la situación técnica inicial, identificando los puntos críticos de falla y cuantificando los tiempos muertos previos a la intervención.\n2. Se diseñaron e implementaron los protocolos técnicos, cartillas de inspección y formatos estandarizados para cada subsistema operativo.\n3. Se comprobó una mejora cuantitativa en la disponibilidad operativa y una reducción significativa de incidencias correctivas tras la aplicación del sistema.',
      cap5_5_2:
        '1. Mantener la actualización semanal de las bitácoras de mantenimiento preventivo y revisar trimestralmente los umbrales de criticidad.\n2. Capacitar al personal entrante y a los estudiantes en el uso correcto de las fichas de inspección al inicio de cada ciclo académico.',
    },
    customSections: [],
    antecedents: [
      {
        id: 'ant_1',
        scope: 'internacional',
        author: 'Torres',
        year: '2020',
        countryOrCity: 'Bogotá, Colombia',
        institution: 'Universidad Tecnológica',
        title: 'Mantenimiento centrado en confiabilidad para talleres técnicos',
      },
      {
        id: 'ant_2',
        scope: 'internacional',
        author: 'Ramírez y Gómez',
        year: '2019',
        countryOrCity: 'Quito, Ecuador',
        institution: 'Instituto Politécnico',
        title: 'Implementación de planes preventivos en sistemas electromecánicos',
      },
      {
        id: 'ant_3',
        scope: 'nacional',
        author: 'Paredes',
        year: '2020',
        countryOrCity: 'Lima, Perú',
        institution: 'Instituto Superior Tecnológico',
        title: 'Mejora del mantenimiento preventivo en equipos de diagnóstico técnico',
      },
      {
        id: 'ant_4',
        scope: 'nacional',
        author: 'Huamán y Chávez',
        year: '2021',
        countryOrCity: 'Lima, Perú',
        institution: 'Escuela Técnica Superior',
        title: 'Protocolos de inspección preventiva en talleres tecnológicos',
      },
    ],
    figures: [],
    tables: [
      {
        id: 'tab_demo_1',
        sectionId: 'cap4_4_1',
        title: 'Comparación de indicadores operativos antes y después de la implementación',
        headers: ['Indicador técnico', 'Línea base (Antes)', 'Post-intervención (Después)', 'Variación'],
        rows: [
          ['Disponibilidad operativa (%)', '78,4 %', '92,6 %', '+14,2 %'],
          ['Paradas imprevistas mensuales', '9 eventos', '2 eventos', '-77,8 %'],
          ['Tiempo medio de reparación (min)', '68 min', '41 min', '-39,7 %'],
        ],
        note: 'Elaboración propia a partir del registro de bitácoras operativas del taller (2026).',
        createdAt: now,
      },
    ],
    references: [
      {
        id: 'ref_torres_2020',
        type: 'tesis',
        authors: [{apellidos: 'Torres', iniciales: 'M. A.'}],
        year: '2020',
        title: 'Mantenimiento centrado en confiabilidad para talleres de formación técnica',
        thesisDegree: 'Tesis de licenciatura',
        sourceName: 'Universidad Tecnológica de Pereira',
        doiOrUrl: 'https://repositorio.ejemplo.edu/torres2020',
        createdAt: now,
      },
      {
        id: 'ref_ramirez_2019',
        type: 'articulo',
        authors: [
          {apellidos: 'Ramírez', iniciales: 'J. C.'},
          {apellidos: 'Gómez', iniciales: 'L. E.'},
        ],
        year: '2019',
        title: 'Implementación de planes preventivos en sistemas electromecánicos industriales',
        sourceName: 'Revista Ingeniería Aplicada',
        volume: '14',
        issue: '2',
        pages: '45-58',
        doiOrUrl: 'https://doi.org/10.1000/ria.2019.14.2',
        createdAt: now,
      },
      {
        id: 'ref_paredes_2020',
        type: 'tesis',
        authors: [{apellidos: 'Paredes', iniciales: 'R. D.'}],
        year: '2020',
        title: 'Mejora del mantenimiento preventivo en equipos de diagnóstico técnico',
        thesisDegree: 'Trabajo de Aplicación Profesional',
        sourceName: 'IESTP De las Fuerzas Armadas',
        createdAt: now,
      },
      {
        id: 'ref_huaman_2021',
        type: 'libro',
        authors: [
          {apellidos: 'Huamán', iniciales: 'C. E.'},
          {apellidos: 'Chávez', iniciales: 'P. R.'},
        ],
        year: '2021',
        title: 'Protocolos de inspección preventiva en talleres tecnológicos',
        sourceName: 'Editorial Técnica Peruana',
        createdAt: now,
      },
    ],
    appendices: [
      {
        id: 'app_A',
        letter: 'A',
        title: 'Ficha técnica de inspección preventiva estandarizada',
        content:
          'Formato de control operativo aplicado antes y después de la intervención técnica, incluyendo código de equipo, parámetros nominales de inspección, estado de componentes críticos y firma de verificación.',
      },
    ],
  };
}
