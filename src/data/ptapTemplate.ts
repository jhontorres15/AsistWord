import {
  PtapJustificationItem,
  PtapProjectData,
  PtapScheduleRow,
  TapProject,
} from '../types/tap';
import {createBlankTapProject, formatProjectDisplayName} from './tapTemplate';

export const PTAP_LINEAS_INVESTIGACION = [
  'Analiza, diseña, construye e implanta sistemas computacionales en distintas plataformas.',
  'Diseño, desarrollo e implementación de plataformas web, aplicaciones móviles y sistemas de información empresarial.',
  'Gestión de infraestructura tecnológica, redes de comunicaciones y seguridad informática.',
  'Automatización industrial, mantenimiento de sistemas electrónicos y soporte tecnológico.',
];

export const PTAP_VERB_BANK: Array<{category: string; verbs: string[]}> = [
  {
    category: 'Conocimiento',
    verbs: ['Definir', 'Describir', 'Identificar', 'Indicar', 'Mencionar', 'Registrar', 'Relatar', 'Seleccionar'],
  },
  {
    category: 'Comprensión',
    verbs: ['Analizar', 'Clasificar', 'Comparar', 'Describir', 'Distinguir', 'Explicar', 'Interpretar', 'Resumir'],
  },
  {
    category: 'Aplicación',
    verbs: ['Aplicar', 'Calcular', 'Construir', 'Desarrollar', 'Diseñar', 'Ejecutar', 'Implementar', 'Utilizar'],
  },
  {
    category: 'Análisis',
    verbs: ['Analizar', 'Catalogar', 'Comparar', 'Contrastar', 'Detectar', 'Diagnosticar', 'Examinar', 'Verificar'],
  },
  {
    category: 'Síntesis / Evaluación',
    verbs: ['Construir', 'Diseñar', 'Elaborar', 'Estructurar', 'Formular', 'Integrar', 'Proponer', 'Validar'],
  },
];

export const PTAP_JUSTIFICATION_PRESETS: Record<'guia' | 'empresarial', PtapJustificationItem[]> = {
  guia: [
    {
      id: 'just_1',
      code: '7.1.',
      title: 'Justificación social',
      content:
        'Explicar el beneficio directo para los usuarios, clientes, colaboradores o la comunidad vinculada al entorno de estudio.',
    },
    {
      id: 'just_2',
      code: '7.2.',
      title: 'Justificación técnica',
      content:
        'Detallar cómo las herramientas tecnológicas, metodologías o procedimientos técnicos optimizan los procesos actuales y reducen errores operativos.',
    },
    {
      id: 'just_3',
      code: '7.3.',
      title: 'Justificación metodológica',
      content:
        'Describir el marco metodológico empleado (por ejemplo, RUP, Cascada o ágil) e instrumentos de diagnóstico que sustentan el trabajo.',
    },
    {
      id: 'just_4',
      code: '7.4.',
      title: 'Justificación institucional',
      content:
        'Precisar cómo la propuesta contribuye con los objetivos de la entidad receptora y fortalece las competencias del programa de estudios en el IESTPFFAA.',
    },
  ],
  empresarial: [
    {
      id: 'just_1',
      code: '7.1.',
      title: 'Justificación teórica',
      content:
        'Sustento conceptual y metodológico que respalda el análisis y solución del problema en el campo tecnológico.',
    },
    {
      id: 'just_2',
      code: '7.2.',
      title: 'Justificación práctica',
      content:
        'Aplicación concreta de la solución para agilizar los procesos de registro, seguimiento y generación de reportes.',
    },
    {
      id: 'just_3',
      code: '7.3.',
      title: 'Justificación empresarial',
      content:
        'Impacto positivo en la productividad, control operativo y calidad de atención al cliente dentro de la organización.',
    },
  ],
};

function makeMonths(activeIndices: number[]): boolean[] {
  const arr = Array(15).fill(false);
  for (const idx of activeIndices) {
    if (idx >= 0 && idx < 15) arr[idx] = true;
  }
  return arr;
}

export function createDefaultPtapScheduleRows(): PtapScheduleRow[] {
  return [
    {
      id: 'ptap_r1',
      phase: 'ptap',
      numberLabel: '1',
      activity: 'Título del perfil\n- Revisión (docente de aula)\n- Revisión (DIN - Similitud)',
      startDate: '06/04/2026',
      endDate: '17/04/2026',
      months: makeMonths([1]),
    },
    {
      id: 'ptap_r2',
      phase: 'ptap',
      numberLabel: '2',
      activity: 'Línea de investigación',
      startDate: '20/04/2026',
      endDate: '24/04/2026',
      months: makeMonths([1]),
    },
    {
      id: 'ptap_r3',
      phase: 'ptap',
      numberLabel: '3',
      activity: 'Nombre del programa de estudios, integrantes',
      startDate: '20/04/2026',
      endDate: '24/04/2026',
      months: makeMonths([1]),
    },
    {
      id: 'ptap_r4',
      phase: 'ptap',
      numberLabel: '4',
      activity:
        'Determinación del problema\n- Planteamiento del problema\n- Formulación del problema (general y específicos)\n- Revisión (docente de aula)',
      startDate: '27/04/2026',
      endDate: '15/05/2026',
      months: makeMonths([1, 2]),
    },
    {
      id: 'ptap_r5',
      phase: 'ptap',
      numberLabel: '5',
      activity: 'Objetivos\n- Objetivo general\n- Objetivos específicos\n- Revisión (docente de aula)',
      startDate: '18/05/2026',
      endDate: '22/05/2026',
      months: makeMonths([2]),
    },
    {
      id: 'ptap_r6',
      phase: 'ptap',
      numberLabel: '6',
      activity: 'Justificación\n- Revisión (docente de aula)',
      startDate: '25/05/2026',
      endDate: '29/05/2026',
      months: makeMonths([2]),
    },
    {
      id: 'ptap_r7',
      phase: 'ptap',
      numberLabel: '7',
      activity:
        'Descripción técnica\n- Instrumentos que empleará para el recojo de información\n- Revisión (docente de aula)',
      startDate: '01/06/2026',
      endDate: '12/06/2026',
      months: makeMonths([3]),
    },
    {
      id: 'ptap_r8',
      phase: 'ptap',
      numberLabel: '8',
      activity: 'Cronograma de actividades\n- Revisión (docente de aula)',
      startDate: '15/06/2026',
      endDate: '19/06/2026',
      months: makeMonths([3]),
    },
    {
      id: 'ptap_r9',
      phase: 'ptap',
      numberLabel: '9',
      activity: 'Presupuesto, medios y materiales\n- Revisión (docente de aula)',
      startDate: '15/06/2026',
      endDate: '19/06/2026',
      months: makeMonths([3]),
    },
    {
      id: 'ptap_r10',
      phase: 'ptap',
      numberLabel: '10',
      activity: 'Referencias\n- Revisión (docente de aula)',
      startDate: '22/06/2026',
      endDate: '26/06/2026',
      months: makeMonths([3]),
    },
    {
      id: 'ptap_r11',
      phase: 'ptap',
      numberLabel: '11',
      activity:
        'Lugar y fecha, firma de integrantes y firma del coordinador o docente tutor del programa de estudios',
      startDate: '29/06/2026',
      endDate: '01/07/2026',
      months: makeMonths([3, 4]),
    },
    {
      id: 'ptap_r12',
      phase: 'ptap',
      numberLabel: '12',
      activity: 'Revisión final del PTAP (docente de aula)',
      startDate: '02/07/2026',
      endDate: '06/07/2026',
      months: makeMonths([4]),
    },
    {
      id: 'ptap_r13',
      phase: 'ptap',
      numberLabel: '13',
      activity: 'Presentación del PTAP (docente de aula)',
      startDate: '07/07/2026',
      endDate: '10/07/2026',
      months: makeMonths([4]),
    },
    {
      id: 'ptap_r14',
      phase: 'ptap',
      numberLabel: '14',
      activity:
        'Anexos: Documento de autorización del TAP y Declaración jurada (si forma grupo de 2 integrantes)',
      startDate: '07/07/2026',
      endDate: '10/07/2026',
      months: makeMonths([4]),
    },
    // TAP Phase rows (Guía p. 16)
    {
      id: 'tap_r1',
      phase: 'tap',
      numberLabel: '1',
      activity: 'Capítulo I: Determinación del problema',
      startDate: '03/08/2026',
      endDate: '28/08/2026',
      months: makeMonths([5]),
    },
    {
      id: 'tap_r2',
      phase: 'tap',
      numberLabel: '2',
      activity: 'Capítulo II: Marco teórico (Antecedentes internacionales/nacionales, Bases teóricas)',
      startDate: '01/09/2026',
      endDate: '30/09/2026',
      months: makeMonths([6]),
    },
    {
      id: 'tap_r3',
      phase: 'tap',
      numberLabel: '3',
      activity: 'Capítulo III: Desarrollo del TAP (Metodología, análisis, diseño y construcción)',
      startDate: '01/10/2026',
      endDate: '15/04/2027',
      months: makeMonths([7, 8, 9, 10, 11]),
    },
    {
      id: 'tap_r4',
      phase: 'tap',
      numberLabel: '4',
      activity: 'Capítulo IV: Resultados / Discusión de resultados',
      startDate: '19/04/2027',
      endDate: '14/05/2027',
      months: makeMonths([11, 12]),
    },
    {
      id: 'tap_r5',
      phase: 'tap',
      numberLabel: '5',
      activity: 'Capítulo V: Conclusiones y recomendaciones',
      startDate: '17/05/2027',
      endDate: '28/05/2027',
      months: makeMonths([12]),
    },
    {
      id: 'tap_r6',
      phase: 'tap',
      numberLabel: '6',
      activity: 'Referencias (Normas APA 7.ª edición)',
      startDate: '01/06/2027',
      endDate: '11/06/2027',
      months: makeMonths([13]),
    },
    {
      id: 'tap_r7',
      phase: 'tap',
      numberLabel: '7',
      activity: 'Apéndice (Instrumentos, manuales y documentación técnica)',
      startDate: '14/06/2027',
      endDate: '25/06/2027',
      months: makeMonths([13]),
    },
    {
      id: 'tap_r8',
      phase: 'tap',
      numberLabel: '8',
      activity: 'Revisión de páginas preliminares (Carátula, índices, resumen y abstract)',
      startDate: '28/06/2027',
      endDate: '09/07/2027',
      months: makeMonths([13, 14]),
    },
    {
      id: 'tap_r9',
      phase: 'tap',
      numberLabel: '9',
      activity: 'Presentación del TAP finalizado y entrega institucional',
      startDate: '12/07/2027',
      endDate: '23/07/2027',
      months: makeMonths([14]),
    },
  ];
}

export function createDefaultPtapData(projectTitle = ''): PtapProjectData {
  return {
    showInstitutionalBanner: true,
    title:
      projectTitle ||
      'Sistema web de gestión administrativa y atención de clientes para la empresa [Nombre de Empresa], Rímac, 2026',
    lineaInvestigacion: PTAP_LINEAS_INVESTIGACION[0],
    programaEstudios: 'Análisis de Sistemas',
    condicion: 'estudiante',
    cicloPeriodo: 'Semestre IV / ciclo 2026 - I',
    egresadoPeriodo: 'Egresado 2025 - II',
    integrantes: [
      {
        id: 'mem_1',
        matriculaDni: '70000001',
        apellidosNombres: 'Apellido Paterno Apellido Materno, Nombres',
        celular: '999 999 999',
        correo: 'estudiante1@iestpffaa.edu.pe',
      },
    ],
    planteamientoProblema:
      'En la actualidad, muchas organizaciones operan con registros manuales o en hojas de cálculo dispersas que generan demoras en la atención, duplicidad de información y dificultad para emitir reportes confiables en tiempo real.\nEn la entidad evaluada se ha observado que el control de inventario, la programación de citas o pedidos y el seguimiento de clientes presentan cuellos de botella críticos en horas de mayor demanda, afectando la calidad del servicio y la toma de decisiones gerenciales.',
    problemaGeneral:
      '¿De qué manera la implementación de un sistema web de gestión administrativa optimizará el control operativo y la atención al cliente en la empresa durante el periodo 2026?',
    problemasEspecificos: [
      '¿Cómo el análisis de los procesos actuales permitirá identificar las deficiencias en el registro de información operativa?',
      '¿De qué forma el diseño de una base de datos relacional normalizada garantizará la integridad y disponibilidad de los registros?',
      '¿Cómo influye la implementación de módulos de reportes automatizados en la toma de decisiones administrativas?',
    ],
    objetivoGeneral:
      'Implementar un sistema web de gestión administrativa que optimice el control operativo y la atención al cliente en la empresa durante el periodo 2026.',
    objetivosEspecificos: [
      'Diagnosticar los procesos operativos actuales para determinar los requerimientos funcionales y no funcionales del sistema.',
      'Diseñar e implementar una base de datos relacional normalizada con interfaz web responsiva adaptable a los usuarios.',
      'Validar el rendimiento del sistema implementado mediante pruebas de usabilidad y satisfacción de los colaboradores.',
    ],
    justificaciones: PTAP_JUSTIFICATION_PRESETS.guia.map((j) => ({...j})),
    descripcionTecnica:
      'El proyecto se desarrollará aplicando la metodología Proceso Unificado de Rational (RUP), estructurada en las fases de Inicio, Elaboración, Construcción y Transición, utilizando diagramas UML para el modelado de casos de uso y arquitectura.\nEn la capa de persistencia se empleará un motor de base de datos relacional (MySQL / PostgreSQL) y en la capa de aplicación tecnologías web modernas (HTML5, CSS3, TypeScript/React y servicios REST), garantizando seguridad de acceso por roles, respaldo de información e informes exportables.\nPara el diagnóstico inicial y validación se empleará la técnica de la encuesta y la entrevista estructurada dirigidas al personal operativo y administrativo de la entidad.',
    includeInstrumento: true,
    instrumentoTitle: 'CUESTIONARIO DE DIAGNÓSTICO DE PROCESOS OPERATIVOS',
    instrumentoIntro:
      'Estimado colaborador(a), el presente cuestionario tiene como finalidad recopilar información objetiva sobre la gestión actual de los procesos internos. La información es confidencial y se utilizará exclusivamente con fines académicos.',
    instrumentoQuestions: [
      {
        id: 'q1',
        prompt: '1. ¿Qué medio utiliza con mayor frecuencia para registrar las operaciones diarias?',
        options: [
          'a) Cuadernos o formatos impresos',
          'b) Hojas de cálculo (Excel)',
          'c) Sistema informático integrado',
        ],
      },
      {
        id: 'q2',
        prompt: '2. ¿Con qué frecuencia se producen demoras al buscar historial de clientes o servicios?',
        options: ['a) Siempre', 'b) A veces', 'c) Nunca'],
      },
      {
        id: 'q3',
        prompt: '3. ¿Considera necesario contar con un sistema web que centralice registros y reportes?',
        options: ['a) Sí, es urgente', 'b) Sería útil a mediano plazo', 'c) No es necesario'],
      },
    ],
    cronograma: {
      mode: 'table',
      includeTapPhaseInTable: true,
      semesterLabels: ['2026 - I', '2026 - II', '2027 - I'],
      rows: createDefaultPtapScheduleRows(),
      imageCaption: 'Figura 1. Diagrama de Gantt de planificación PTAP y TAP elaborado en MS Project.',
    },
    presupuesto: {
      materiales: [
        {id: 'mat_1', detalle: 'Computadora / Laptop de desarrollo', cantidad: 1, valorUnitario: 2500},
        {id: 'mat_2', detalle: 'Impresora multifuncional', cantidad: 1, valorUnitario: 600},
        {id: 'mat_3', detalle: 'Memoria USB 64 GB', cantidad: 1, valorUnitario: 40},
        {id: 'mat_4', detalle: 'Hojas bond A4 (millar)', cantidad: 1, valorUnitario: 30},
        {id: 'mat_5', detalle: 'Útiles de escritorio y tinta', cantidad: 1, valorUnitario: 80},
      ],
      servicios: [
        {id: 'srv_1', detalle: 'Servicio de Internet (mensualidad proyecto)', cantidad: 6, valorUnitario: 90},
        {id: 'srv_2', detalle: 'Movilidad y visitas de campo a la empresa', cantidad: 12, valorUnitario: 10},
        {id: 'srv_3', detalle: 'Impresiones y anillados de revisión', cantidad: 2, valorUnitario: 25},
      ],
      aportesFinancieros: 'Financiamiento propio (recursos propios de los integrantes del equipo).',
      recursosDisponibles:
        'Se cuenta con equipos de cómputo personales, acceso a laboratorios del programa de Análisis de Sistemas en el IESTPFFAA e infraestructura básica de red.',
      otros: 'Licencias educativas y software de código abierto.',
    },
    lugarFecha: 'Rímac, 1 de julio de 2026',
    tutorNombre: 'Ing. Romaní Palomino, Johan Pedro',
    tutorCargo: 'DOCENTE TUTOR DE ANÁLISIS DE SISTEMAS',
    anexos: {
      includeCartaAutorizacion: true,
      cartaFecha: 'Rímac, 1 de julio de 2026',
      cartaDestinatario: 'Sr. Gerente General / Representante Legal',
      cartaEmpresa: 'Empresa / Institución Receptora S.A.C.',
      includeDeclaracionJurada: true,
      declaracionFecha: '1 de julio de 2026',
      declaracionCiclo: 'IV',
    },
  };
}

export function createBlankPtapProject(customTitle?: string): TapProject {
  const base = createBlankTapProject();
  const ptap = createDefaultPtapData();
  const trimmed = (customTitle || '').trim();
  const isGeneric = !trimmed || /^(Mi PTAP|Nuevo PTAP)/i.test(trimmed);
  const title = isGeneric ? ptap.title : trimmed;
  ptap.title = title;
  const now = Date.now();
  return {
    ...base,
    id: `ptap_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: formatProjectDisplayName('ptap', title),
    projectType: 'ptap',
    createdAt: now,
    updatedAt: now,
    cover: {
      ...base.cover,
      title,
      program: ptap.programaEstudios,
      lineaInvestigacion: ptap.lineaInvestigacion,
    },
    ptap,
  };
}
