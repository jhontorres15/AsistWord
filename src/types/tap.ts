export type ReferenceType =
  | 'libro'
  | 'libro_electronico'
  | 'articulo'
  | 'periodico'
  | 'tesis'
  | 'web'
  | 'video'
  | 'ley';

export type CitationMode =
  | 'parentetico_parafraseo'
  | 'narrativo_parafraseo'
  | 'cita_corta_parentetica'
  | 'cita_corta_narrativa'
  | 'cita_larga_bloque'
  | 'comunicacion_personal';

export interface ReferenceAuthor {
  apellidos: string;
  iniciales: string; // e.g., "J. P."
}

export interface TapReference {
  id: string;
  type: ReferenceType;
  isCorporateAuthor?: boolean;
  corporateName?: string;
  corporateAbbr?: string;
  authors: ReferenceAuthor[];
  year: string; // e.g. "2022" or "s. f."
  fullDate?: string; // e.g. "2023, 14 de mayo" for web/periodico/video
  title: string;
  sourceName?: string; // editorial, revista, periódico, plataforma, universidad
  volume?: string;
  issue?: string;
  pages?: string;
  edition?: string; // e.g., "2.ª ed." or "ed. rev."
  translator?: string; // e.g., "J. Pérez, trad."
  chapter?: string; // e.g., "cap. 3"
  supplement?: string; // e.g., "Supl. 1"
  doiOrUrl?: string;
  thesisDegree?: string; // e.g., "Tesis de maestría"
  lawJurisdiction?: string; // e.g., "Congreso de la República del Perú"
  secondarySourceCitation?: string; // optional note for "como se citó en"
  createdAt: number;
}

export interface TapAuthor {
  id: string;
  apellidos: string;
  nombres: string;
}

export interface TapAdvisor {
  grado: string; // e.g., "Mg." or "Ing." or ""
  apellidos: string;
  nombres: string;
}

export interface TapCover {
  institutionLine1: string;
  institutionLine2: string;
  title: string;
  program: string;
  lineaInvestigacion: string;
  authors: TapAuthor[];
  advisor: TapAdvisor;
  year: string;
  customLogoDataUrl?: string;
}

export interface TapPreliminaries {
  agradecimientos: string;
  resumen: string;
  palabrasClave: string[];
  abstract: string;
  introduccion: string;
}

export type BuiltInSectionNodeId =
  | 'caratula'
  | 'agradecimientos'
  | 'indices'
  | 'resumen'
  | 'abstract'
  | 'introduccion'
  | 'cap1_1_1'
  | 'cap1_1_2'
  | 'cap1_1_2_1'
  | 'cap1_1_2_2'
  | 'cap1_1_3'
  | 'cap1_1_3_1'
  | 'cap1_1_3_2'
  | 'cap1_1_4'
  | 'cap1_1_5'
  | 'cap2_2_1'
  | 'cap2_2_1_1'
  | 'cap2_2_1_2'
  | 'cap2_2_2'
  | 'cap3_3_1'
  | 'cap3_3_2'
  | 'cap3_3_3'
  | 'cap3_3_4'
  | 'cap4_4_1'
  | 'cap5_5_1'
  | 'cap5_5_2'
  | 'referencias'
  | 'apendices';

export type SectionNodeId = string;

export type ChapterBodyKey =
  | 'cap1_1_1'
  | 'cap1_1_2'
  | 'cap1_1_2_1'
  | 'cap1_1_2_2'
  | 'cap1_1_3'
  | 'cap1_1_3_1'
  | 'cap1_1_3_2'
  | 'cap1_1_4'
  | 'cap1_1_5'
  | 'cap2_2_1'
  | 'cap2_2_1_1'
  | 'cap2_2_1_2'
  | 'cap2_2_2'
  | 'cap3_3_1'
  | 'cap3_3_2'
  | 'cap3_3_3'
  | 'cap3_3_4'
  | 'cap4_4_1'
  | 'cap5_5_1'
  | 'cap5_5_2';

export interface TapCustomSection {
  id: string;
  chapterNumber: 1 | 2 | 3 | 4 | 5;
  code: string; // e.g., "3.4.3.6"
  title: string;
  level: 2 | 3 | 4; // 2 = Nivel 2, 3 = Nivel 3, 4 = Nivel 4
  content: string;
  order: number;
}

export interface TapAntecedentEntry {
  id: string;
  scope: 'internacional' | 'nacional';
  author: string;
  year: string;
  countryOrCity: string;
  institution: string;
  title: string;
}

export interface TapFigure {
  id: string;
  sectionId: string;
  title: string; // Arial 11 italic
  note: string; // Arial 10 Nota. ...
  sourceUrl: string; // Mandatory per guide
  imageDataUrl: string; // Stored offline in IndexedDB
  createdAt: number;
}

export interface TapTable {
  id: string;
  sectionId: string;
  title: string; // Arial 11 italic
  headers: string[];
  rows: string[][];
  boldRows?: number[]; // 0-based row indices styled in bold
  note: string; // Arial 10 Nota. ...
  createdAt: number;
}

export interface TapAppendixImage {
  id: string;
  dataUrl: string;
  caption?: string;
}

export interface TapAppendix {
  id: string;
  letter: string; // A, B, C...
  title: string;
  content: string;
  imageDataUrl?: string;
  images?: TapAppendixImage[];
}

export interface PtapMember {
  id: string;
  matriculaDni: string;
  apellidosNombres: string;
  celular: string;
  correo: string;
}

export interface PtapJustificationItem {
  id: string;
  code: string; // e.g., "7.1."
  title: string; // e.g., "Justificación social"
  content: string;
}

export interface PtapSurveyQuestion {
  id: string;
  prompt: string;
  options: string[]; // e.g., ["a) Sí", "b) No"] or empty for open line
}

export interface PtapScheduleRow {
  id: string;
  phase: 'ptap' | 'tap';
  numberLabel: string; // e.g., "1", "14", ""
  activity: string;
  startDate: string;
  endDate: string;
  /** 15 boolean cells: [0..4] = Semestre 1 (M A M J J), [5..9] = Semestre 2 (A S O N D), [10..14] = Semestre 3 (M A M J J) */
  months: boolean[];
}

export interface PtapBudgetItem {
  id: string;
  detalle: string;
  cantidad: number;
  valorUnitario: number;
}

export interface PtapProjectData {
  showInstitutionalBanner: boolean;
  title: string;
  lineaInvestigacion: string;
  programaEstudios: string;
  condicion: 'estudiante' | 'egresado';
  cicloPeriodo: string;
  egresadoPeriodo: string;
  integrantes: PtapMember[];
  planteamientoProblema: string;
  problemaGeneral: string;
  problemasEspecificos: string[];
  objetivoGeneral: string;
  objetivosEspecificos: string[];
  justificaciones: PtapJustificationItem[];
  descripcionTecnica: string;
  includeInstrumento: boolean;
  instrumentoTitle: string;
  instrumentoIntro: string;
  instrumentoQuestions: PtapSurveyQuestion[];
  cronograma: {
    mode: 'table' | 'image';
    includeTapPhaseInTable: boolean;
    semesterLabels: [string, string, string];
    rows: PtapScheduleRow[];
    imageDataUrl?: string;
    imageCaption?: string;
  };
  presupuesto: {
    materiales: PtapBudgetItem[];
    servicios: PtapBudgetItem[];
    aportesFinancieros: string;
    recursosDisponibles: string;
    otros: string;
  };
  lugarFecha: string;
  tutorNombre: string;
  tutorCargo: string;
  anexos: {
    includeCartaAutorizacion: boolean;
    cartaFecha: string;
    cartaDestinatario: string;
    cartaEmpresa: string;
    includeDeclaracionJurada: boolean;
    declaracionFecha: string;
    declaracionCiclo: string;
  };
}

export interface TapProject {
  id: string;
  name: string;
  projectType?: 'tap' | 'ptap';
  updatedAt: number;
  createdAt: number;
  cover: TapCover;
  preliminaries: TapPreliminaries;
  sections: Record<ChapterBodyKey, string>;
  customSections: TapCustomSection[];
  antecedents: TapAntecedentEntry[];
  figures: TapFigure[];
  tables: TapTable[];
  references: TapReference[];
  appendices: TapAppendix[];
  ptap?: PtapProjectData;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'Carátula' | 'Preliminares' | 'Capítulos' | 'APA 7' | 'Figuras y Tablas' | 'Apéndices';
  targetNode: string;
  title: string;
  detail: string;
}

export interface TapMetrics {
  totalEstimatedPages: number;
  prelimPages: number;
  bodyPages: number;
  chapterPages: Record<1 | 2 | 3 | 4 | 5, number>;
  basesTeoricasPages: number;
  resultadosPages: number;
  totalWords: number;
  chapter3PhotosCount: number;
  specificObjectivesCount: number;
  conclusionsCount: number;
  internationalAntecedentsCount: number;
  nationalAntecedentsCount: number;
}
