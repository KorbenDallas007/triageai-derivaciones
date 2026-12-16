import Papa from 'papaparse';
import {
  DerivacionInput,
  DerivacionProcesada,
  ESPECIALIDADES_CERRADAS,
  Especialidad,
  EtiquetaReferencia,
  NIVELES_URGENCIA,
  NivelUrgencia,
  NivelUrgenciaSalida,
} from '../types/triage';
import {
  anonimizarTextoPII,
  auditarFugasPII,
  contarPalabras,
  sanitizarExplicacionClinica,
} from './triagePipeline';

function normalizarEspecialidad(valor: string): Especialidad {
  const v = (valor || '').trim().toLowerCase();
  for (const esp of ESPECIALIDADES_CERRADAS) {
    if (esp.toLowerCase() === v) return esp;
  }
  if (v.includes('cardio')) return 'Cardiología';
  if (v.includes('trauma') || v.includes('ortop')) return 'Traumatología';
  if (v.includes('derma') || v.includes('piel')) return 'Dermatología';
  if (v.includes('gastro') || v.includes('digest')) return 'Gastroenterología';
  if (v.includes('mental') || v.includes('psiqui') || v.includes('psicol')) return 'Salud mental';
  return 'Otra';
}

function normalizarUrgencia(valor: string): NivelUrgencia {
  const v = (valor || '').trim().toLowerCase();
  for (const urg of NIVELES_URGENCIA) {
    if (urg.toLowerCase() === v) return urg;
  }
  if (v.includes('urgent') || v.includes('alta') || v.includes('emergencia') || v === '1') {
    return 'Urgente';
  }
  if (v.includes('preferent') || v.includes('media') || v.includes('prioritari') || v === '2') {
    return 'Preferente';
  }
  return 'Regular';
}

export function parsearDerivacionesCSV(contenidoCsv: string): {
  derivaciones: DerivacionInput[];
  errores: string[];
} {
  const parsed = Papa.parse<Record<string, string>>(contenidoCsv, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const errores: string[] = [];
  if (parsed.errors.length > 0) {
    for (const err of parsed.errors.slice(0, 5)) {
      errores.push(`Fila ${(err.row ?? 0) + 1}: ${err.message}`);
    }
  }

  const derivaciones: DerivacionInput[] = [];

  parsed.data.forEach((row, index) => {
    const id =
      row['derivacion_id'] ||
      row['id'] ||
      row['folio'] ||
      row['codigo'] ||
      `DER-${String(index + 1).padStart(3, '0')}`;

    const texto =
      row['texto'] ||
      row['motivo_derivacion'] ||
      row['motivo'] ||
      row['anamnesis'] ||
      row['descripcion'] ||
      '';

    const edad =
      row['edad_rango'] ||
      row['rango_edad'] ||
      row['edad'] ||
      'No especificado';

    if (texto && texto.trim().length > 0) {
      derivaciones.push({
        derivacion_id: String(id).trim(),
        texto: String(texto).trim(),
        edad_rango: String(edad).trim(),
      });
    }
  });

  if (derivaciones.length === 0) {
    errores.push(
      'No se encontraron filas válidas. Verifique que el CSV incluya las columnas derivacion_id, texto y edad_rango.'
    );
  }

  return { derivaciones, errores };
}

export function parsearEtiquetasCSV(contenidoCsv: string): {
  etiquetas: EtiquetaReferencia[];
  errores: string[];
} {
  const parsed = Papa.parse<Record<string, string>>(contenidoCsv, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const errores: string[] = [];
  if (parsed.errors.length > 0) {
    for (const err of parsed.errors.slice(0, 5)) {
      errores.push(`Fila ${(err.row ?? 0) + 1}: ${err.message}`);
    }
  }

  const etiquetas: EtiquetaReferencia[] = [];

  parsed.data.forEach((row) => {
    const id =
      row['derivacion_id'] ||
      row['id'] ||
      row['folio'] ||
      '';

    const espRaw =
      row['especialidad'] ||
      row['especialidad_esperada'] ||
      row['especialidad_real'] ||
      '';

    const urgRaw =
      row['urgencia'] ||
      row['urgencia_esperada'] ||
      row['urgencia_real'] ||
      row['prioridad'] ||
      '';

    if (id && (espRaw || urgRaw)) {
      etiquetas.push({
        derivacion_id: String(id).trim(),
        especialidad: normalizarEspecialidad(espRaw),
        urgencia: normalizarUrgencia(urgRaw),
        notas_referencia: row['notas'] || row['observacion'] || undefined,
      });
    }
  });

  if (etiquetas.length === 0) {
    errores.push(
      'No se encontraron etiquetas válidas. Verifique que etiquetas.csv tenga columnas derivacion_id, especialidad y urgencia.'
    );
  }

  return { etiquetas, errores };
}

export interface FilaFormatoSalidaCSV {
  derivacion_id: string;
  especialidad: Especialidad;
  urgencia: NivelUrgenciaSalida;
  explicacion: string;
  confianza: string;
}

/**
 * Construye exactamente las columnas requeridas en formato_salida.md para `salida.csv`:
 * derivacion_id,especialidad,urgencia,explicacion,confianza
 * - Valores permitidos en `urgencia`: Urgente, Preferente, Regular o Revisión humana (con tilde).
 * - Cuando `revision_humana === true` y no ha sido resuelta manualmente por un revisor, `urgencia` se exporta como "Revisión humana".
 * - Incluye TODAS las derivaciones cargadas (ej. 120 filas DER-001 a DER-120).
 * - Garantiza estrictamente <= 30 palabras, confianza 0.00-1.00 (2 decimales) y 0 datos personales (PII).
 */
export function generarFormatoSalidaCSV(derivaciones: DerivacionProcesada[]): {
  csvString: string;
  csvConBom: string;
  filasExportadas: number;
  fugasDetectadas: number;
} {
  const filas: FilaFormatoSalidaCSV[] = [];

  for (const item of derivaciones) {
    const decisionHumana = item.auditoriaHumana;
    const resueltaManualmente = Boolean(
      decisionHumana && decisionHumana.estado !== 'pendiente'
    );

    const resultado = item.resultadoFinal;
    const especialidad: Especialidad = resueltaManualmente
      ? decisionHumana!.especialidadFinal
      : resultado?.especialidad ?? 'Otra';

    const requiereRevisionExport =
      !resueltaManualmente && (!resultado || resultado.revision_humana);

    const urgencia: NivelUrgenciaSalida = resueltaManualmente
      ? decisionHumana!.urgenciaFinal
      : requiereRevisionExport
        ? 'Revisión humana'
        : resultado!.urgencia;

    const explicacionBase =
      resultado?.explicacion ||
      `Sin clasificación automática previa; requiere revisión clínica para ${item.input.derivacion_id}.`;

    let explicacionExport = sanitizarExplicacionClinica(
      explicacionBase,
      item.etapaA_pii.textoAnonimizado,
      resultado?.modo_respaldo ?? false,
      30
    );

    if (
      resueltaManualmente &&
      !explicacionExport.includes('[VALIDADO]') &&
      contarPalabras(explicacionExport) <= 29
    ) {
      explicacionExport = `[VALIDADO] ${explicacionExport}`;
    }

    // Guardia doble anti-PII y límite estricto de 30 palabras en CSV final
    explicacionExport = anonimizarTextoPII(explicacionExport).textoAnonimizado;
    const palabras = explicacionExport.split(/\s+/).filter(Boolean);
    if (palabras.length > 30) {
      explicacionExport = palabras.slice(0, 30).join(' ');
    }

    const confianzaNum = resultado
      ? Math.max(0, Math.min(1, resultado.confianza))
      : 0;

    filas.push({
      derivacion_id: anonimizarTextoPII(item.input.derivacion_id).textoAnonimizado,
      especialidad,
      urgencia,
      explicacion: explicacionExport,
      confianza: confianzaNum.toFixed(2),
    });
  }

  const csvString = Papa.unparse(filas, {
    columns: ['derivacion_id', 'especialidad', 'urgencia', 'explicacion', 'confianza'],
    header: true,
    newline: '\n',
  });

  const fugasDetectadas = auditarFugasPII(csvString);

  return {
    csvString,
    csvConBom: `\uFEFF${csvString}`,
    filasExportadas: filas.length,
    fugasDetectadas,
  };
}
