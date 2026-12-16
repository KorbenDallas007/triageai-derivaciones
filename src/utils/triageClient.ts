import {
  ClasificacionTriage,
  DerivacionInput,
  DerivacionProcesada,
  SeguridadAuditMetadata,
} from '../types/triage';
import {
  anonimizarTextoPII,
  aplicarReglaSeguridadClinica,
  clasificarConReglaSimple,
  estimarTokensDerivacion,
} from './triagePipeline';

const TIMEOUT_GEMINI_MS = 30000;
const TAMANO_BLOQUE_CONCURRENTE = 5;
const PAUSA_ENTRE_BLOQUES_MS = 300;

/**
 * Prepara la Etapa A (Anonimización PII local) e inicializa el baseline determinista
 * sin exponer jamás datos personales fuera del navegador.
 */
export function prepararDerivacionesEtapaA(
  inputs: DerivacionInput[],
  preClasificarConBaseline = false,
  guiaUrgencia = ''
): DerivacionProcesada[] {
  return inputs.map((input) => {
    const etapaA_pii = anonimizarTextoPII(input.texto);
    const baseline = clasificarConReglaSimple(
      etapaA_pii.textoAnonimizado,
      input.edad_rango,
      false
    );

    if (!preClasificarConBaseline) {
      return {
        input,
        etapaA_pii,
        resultadoReglaSimpleBaseline: baseline,
      };
    }

    const fallbackInicial = clasificarConReglaSimple(
      etapaA_pii.textoAnonimizado,
      input.edad_rango,
      true
    );
    const { clasificacionSegura, auditoriaSeguridad } = aplicarReglaSeguridadClinica(
      fallbackInicial,
      etapaA_pii.textoAnonimizado,
      input.edad_rango
    );

    return {
      input,
      etapaA_pii,
      resultadoFinal: clasificacionSegura,
      etapaC_seguridad: auditoriaSeguridad,
      resultadoReglaSimpleBaseline: baseline,
      tokensEstimados: estimarTokensDerivacion(
        etapaA_pii.textoAnonimizado,
        guiaUrgencia,
        clasificacionSegura.explicacion
      ),
      procesadoEn: new Date().toISOString(),
    };
  });
}

/**
 * Ejecuta el pipeline completo de 4 etapas para una derivación individual:
 * Etapa A: Anonimización determinista local (PII bloqueado antes de cualquier red)
 * Etapa B: Clasificación con Gemini (server-side /api/triage/classify)
 * Etapa C: Regla de Seguridad Clínica Anti-Subtriaje (R3)
 * Etapa D: Fallback Determinista (R6) ante caída/timeout o interruptor "Simular falla de IA"
 */
export async function procesarDerivacionPipeline(
  itemExistente: DerivacionProcesada,
  opciones: {
    simularFallaIA: boolean;
    guiaUrgencia: string;
  }
): Promise<DerivacionProcesada> {
  // Etapa A siempre re-verificada localmente
  const etapaA_pii = anonimizarTextoPII(itemExistente.input.texto);
  const baseline = clasificarConReglaSimple(
    etapaA_pii.textoAnonimizado,
    itemExistente.input.edad_rango,
    false
  );

  if (opciones.simularFallaIA) {
    const respuestaFallback = clasificarConReglaSimple(
      etapaA_pii.textoAnonimizado,
      itemExistente.input.edad_rango,
      true
    );
    const { clasificacionSegura, auditoriaSeguridad } = aplicarReglaSeguridadClinica(
      respuestaFallback,
      etapaA_pii.textoAnonimizado,
      itemExistente.input.edad_rango
    );

    return {
      ...itemExistente,
      etapaA_pii,
      resultadoFinal: clasificacionSegura,
      etapaC_seguridad: auditoriaSeguridad,
      resultadoReglaSimpleBaseline: baseline,
      tokensEstimados: estimarTokensDerivacion(
        etapaA_pii.textoAnonimizado,
        opciones.guiaUrgencia,
        clasificacionSegura.explicacion
      ),
      errorApiMensaje: 'Simulación activa de caída de API IA (Modo Respaldo Regla R6)',
      procesadoEn: new Date().toISOString(),
    };
  }

  // Etapa B: Llamada al servidor con timeout controlado y payload estrictamente anonimizado
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_GEMINI_MS);

  try {
    const response = await fetch('/api/triage/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        textoAnonimizado: etapaA_pii.textoAnonimizado,
        edad_rango: itemExistente.input.edad_rango,
        guiaUrgencia: opciones.guiaUrgencia,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(
        errBody.error || `Error HTTP ${response.status} desde servicio IA`
      );
    }

    const data = (await response.json()) as {
      clasificacion: ClasificacionTriage;
      auditoriaSeguridad: SeguridadAuditMetadata;
    };

    // Etapa C verificada localmente sobre la salida del servidor
    const { clasificacionSegura, auditoriaSeguridad } = aplicarReglaSeguridadClinica(
      data.clasificacion,
      etapaA_pii.textoAnonimizado,
      itemExistente.input.edad_rango
    );

    return {
      ...itemExistente,
      etapaA_pii,
      resultadoFinal: clasificacionSegura,
      etapaC_seguridad: auditoriaSeguridad,
      resultadoReglaSimpleBaseline: baseline,
      tokensEstimados: estimarTokensDerivacion(
        etapaA_pii.textoAnonimizado,
        opciones.guiaUrgencia,
        clasificacionSegura.explicacion
      ),
      errorApiMensaje: undefined,
      procesadoEn: new Date().toISOString(),
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    const msg =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Tiempo de espera agotado en Gemini API (>18s). Respaldo determinista R6 activado.'
          : err.message
        : 'Fallo de red con Gemini API';

    console.error(
      `[TriageAI] Error de API Gemini en ${itemExistente.input.derivacion_id}: ${msg}. Activando Fallback R6.`
    );

    // Etapa D: Fallback automático ante error o timeout real
    const respuestaFallback = clasificarConReglaSimple(
      etapaA_pii.textoAnonimizado,
      itemExistente.input.edad_rango,
      true
    );
    const { clasificacionSegura, auditoriaSeguridad } = aplicarReglaSeguridadClinica(
      respuestaFallback,
      etapaA_pii.textoAnonimizado,
      itemExistente.input.edad_rango
    );

    return {
      ...itemExistente,
      etapaA_pii,
      resultadoFinal: clasificacionSegura,
      etapaC_seguridad: auditoriaSeguridad,
      resultadoReglaSimpleBaseline: baseline,
      tokensEstimados: estimarTokensDerivacion(
        etapaA_pii.textoAnonimizado,
        opciones.guiaUrgencia,
        clasificacionSegura.explicacion
      ),
      errorApiMensaje: msg,
      procesadoEn: new Date().toISOString(),
    };
  }
}

/**
 * Procesa un lote completo en bloques de 5 derivaciones concurrentes con pausa de 300 ms
 * entre bloques para evitar errores de límite de cuota (429) al correr lotes de 120 filas.
 */
export async function procesarLoteDerivaciones(
  items: DerivacionProcesada[],
  opciones: {
    simularFallaIA: boolean;
    guiaUrgencia: string;
    onProgreso?: (completadas: number, total: number, ultimoItem: DerivacionProcesada) => void;
  }
): Promise<DerivacionProcesada[]> {
  const total = items.length;
  const resultados: DerivacionProcesada[] = [...items];
  let completadas = 0;

  // En modo fallback simulado, resolvemos en micro-lotes rápidos para fluidez visual inmediata
  const concurrencia = opciones.simularFallaIA ? 15 : TAMANO_BLOQUE_CONCURRENTE;

  for (let i = 0; i < total; i += concurrencia) {
    const ventanaIndices = [];
    for (let j = i; j < Math.min(total, i + concurrencia); j++) {
      ventanaIndices.push(j);
    }

    await Promise.all(
      ventanaIndices.map(async (idx) => {
        const procesada = await procesarDerivacionPipeline(items[idx], {
          simularFallaIA: opciones.simularFallaIA,
          guiaUrgencia: opciones.guiaUrgencia,
        });
        resultados[idx] = procesada;
        completadas++;
        opciones.onProgreso?.(completadas, total, procesada);
      })
    );

    if (!opciones.simularFallaIA && i + concurrencia < total) {
      await new Promise((resolve) => setTimeout(resolve, PAUSA_ENTRE_BLOQUES_MS));
    }
  }

  return resultados;
}
