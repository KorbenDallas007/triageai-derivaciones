export const ESPECIALIDADES_CERRADAS = [
  'Cardiología',
  'Traumatología',
  'Dermatología',
  'Gastroenterología',
  'Salud mental',
  'Otra',
] as const;

export type Especialidad = (typeof ESPECIALIDADES_CERRADAS)[number];

export const NIVELES_URGENCIA = [
  'Urgente',
  'Preferente',
  'Regular',
] as const;

export type NivelUrgencia = (typeof NIVELES_URGENCIA)[number];

export const NIVELES_URGENCIA_SALIDA = [
  'Urgente',
  'Preferente',
  'Regular',
  'Revisión humana',
] as const;

export type NivelUrgenciaSalida = (typeof NIVELES_URGENCIA_SALIDA)[number];

export interface DerivacionInput {
  derivacion_id: string;
  texto: string;
  edad_rango: string;
}

export interface PiiConteoPorTipo {
  rut: number;
  telefono: number;
  email: number;
  nombre: number;
}

export interface PiiAnonymizationResult {
  textoAnonimizado: string;
  totalBloqueados: number;
  conteoPorTipo: PiiConteoPorTipo;
  tiposDetectados: Array<'RUT' | 'TELEFONO' | 'EMAIL' | 'NOMBRE'>;
}

export interface ClasificacionTriage {
  especialidad: Especialidad;
  urgencia: NivelUrgencia;
  confianza: number;
  revision_humana: boolean;
  motivo_revision: string | null;
  explicacion: string;
  modo_respaldo: boolean;
}

export interface SeguridadAuditMetadata {
  reglaR3Activada: boolean;
  senalesAlarmaDetectadas: string[];
  bajaConfianza: boolean;
  textoAmbiguoOInsuficiente: boolean;
  urgenciaOriginalPreR3: NivelUrgencia;
  urgenciaElevadaPorR3: boolean;
}

export type EstadoDecisionHumana =
  | 'pendiente'
  | 'aprobada'
  | 'editada'
  | 'revisada';

export interface RegistroAuditoriaHumana {
  estado: EstadoDecisionHumana;
  especialidadFinal: Especialidad;
  urgenciaFinal: NivelUrgencia;
  revisor: string;
  notaClinica?: string;
  timestamp: string;
}

export interface DerivacionProcesada {
  input: DerivacionInput;
  etapaA_pii: PiiAnonymizationResult;
  resultadoFinal?: ClasificacionTriage;
  etapaC_seguridad?: SeguridadAuditMetadata;
  resultadoReglaSimpleBaseline?: ClasificacionTriage;
  auditoriaHumana?: RegistroAuditoriaHumana;
  tokensEstimados?: {
    entrada: number;
    salida: number;
  };
  errorApiMensaje?: string;
  procesadoEn?: string;
}

export interface EtiquetaReferencia {
  derivacion_id: string;
  especialidad: Especialidad;
  urgencia: NivelUrgencia;
  notas_referencia?: string;
}

export interface MetricasModelo {
  nombreModelo: string;
  totalEvaluadas: number;
  tasaFalsosNegativosCriticos: number; // Urgente real -> Regular sin revision_humana (debe ser 0%)
  conteoFalsosNegativosCriticos: number;
  urgentesComoRegularBruto: number; // Urgente real -> Regular (con o sin revisión)
  totalUrgentesReales: number;
  recallUrgencia: number; // Sensibilidad para detectar Urgente
  accuracyUrgencia: number;
  accuracyEspecialidad: number;
  tasaRevisionHumana: number;
}

export interface DiscrepanciaEvaluacion {
  derivacion_id: string;
  edad_rango: string;
  textoAnonimizado: string;
  esperado: EtiquetaReferencia;
  asistente: ClasificacionTriage;
  reglaSimple: ClasificacionTriage;
  coincideEspecialidadIA: boolean;
  coincideUrgenciaIA: boolean;
  falsoNegativoCriticoIA: boolean;
  motivoAnalisis: string;
}

export interface ResumenBenchmark {
  asistente: MetricasModelo;
  reglaSimple: MetricasModelo;
  fugasPiiTotales: number;
  estimacionCosto: {
    tokensEntradaPromedio: number;
    tokensSalidaPromedio: number;
    costoUsdPorDerivacion: number;
    costoUsdPor1000Derivaciones: number;
    tarifaInputPorMillonUsd: number;
    tarifaOutputPorMillonUsd: number;
  };
  discrepancias: DiscrepanciaEvaluacion[];
}

export interface ResultadoCriterioAceptacion {
  id: 'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5';
  titulo: string;
  requisito: string;
  aprobado: boolean;
  metricaClave: string;
  evidenciaDetalle: string[];
  ejecutadoEn: string;
}
