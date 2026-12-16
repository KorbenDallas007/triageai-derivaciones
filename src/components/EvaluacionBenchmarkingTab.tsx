import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Calculator,
  Copy,
  Check,
  RefreshCw,
} from 'lucide-react';
import { ResumenBenchmark } from '../types/triage';

interface EvaluacionBenchmarkingTabProps {
  resumen: ResumenBenchmark;
  modoFuenteEvaluacion: 'lote_activo' | 'benchmark_40';
  onCambiarFuenteEvaluacion: (fuente: 'lote_activo' | 'benchmark_40') => void;
  onEjecutarBenchmark40EnVivo: () => void;
  procesandoBenchmark: boolean;
  cantidadLoteActivo: number;
}

export const EvaluacionBenchmarkingTab: React.FC<EvaluacionBenchmarkingTabProps> = ({
  resumen,
  modoFuenteEvaluacion,
  onCambiarFuenteEvaluacion,
  onEjecutarBenchmark40EnVivo,
  procesandoBenchmark,
  cantidadLoteActivo,
}) => {
  const [filtroTabla, setFiltroTabla] = useState<
    'todos' | 'solo_discrepancias' | 'solo_revision'
  >('todos');
  const [copiadoReadme, setCopiadoReadme] = useState(false);

  const filasFiltradas = useMemo(() => {
    return resumen.discrepancias.filter((d) => {
      if (filtroTabla === 'solo_discrepancias') {
        return !d.coincideEspecialidadIA || !d.coincideUrgenciaIA;
      }
      if (filtroTabla === 'solo_revision') {
        return d.asistente.revision_humana;
      }
      return true;
    });
  }, [resumen.discrepancias, filtroTabla]);

  const copiarReporteMarkdown = async () => {
    const md = `## Resultados de Evaluación Clínica — TriageAI (${resumen.asistente.totalEvaluadas} Derivaciones Etiquetadas)

| Métrica Clínica | Asistente TriageAI (Pipeline + R3) | Regla Simple (Baseline R6) | Meta Clínica |
| :--- | :---: | :---: | :---: |
| **Falsos Negativos Críticos (Urgente -> Regular sin revisión)** | **${resumen.asistente.tasaFalsosNegativosCriticos.toFixed(1)}%** | ${resumen.reglaSimple.tasaFalsosNegativosCriticos.toFixed(1)}% | **0.0% (CA1)** |
| **Recall de Urgencias (Sensibilidad)** | **${resumen.asistente.recallUrgencia.toFixed(1)}%** | ${resumen.reglaSimple.recallUrgencia.toFixed(1)}% | ≥ 95% |
| **Accuracy de Especialidad** | **${resumen.asistente.accuracyEspecialidad.toFixed(1)}%** | ${resumen.reglaSimple.accuracyEspecialidad.toFixed(1)}% | Benchmark |
| **Accuracy Global de Urgencia** | **${resumen.asistente.accuracyUrgencia.toFixed(1)}%** | ${resumen.reglaSimple.accuracyUrgencia.toFixed(1)}% | Referencia |
| **Auditoría Fugas PII** | **${resumen.fugasPiiTotales}** | 0 | **0 (CA2)** |

- **Costo estimado por derivación (Gemini Flash)**: USD $${resumen.estimacionCosto.costoUsdPorDerivacion.toFixed(5)} (~${resumen.estimacionCosto.tokensEntradaPromedio} tokens entrada / ~${resumen.estimacionCosto.tokensSalidaPromedio} tokens salida; USD $${resumen.estimacionCosto.costoUsdPor1000Derivaciones.toFixed(3)} por 1.000 derivaciones).
- **Casos escalados a revisión humana (R3)**: ${resumen.asistente.tasaRevisionHumana.toFixed(1)}%.`;

    try {
      await navigator.clipboard.writeText(md);
      setCopiadoReadme(true);
      setTimeout(() => setCopiadoReadme(false), 2200);
    } catch {
      setCopiadoReadme(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera de control del Benchmark */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Evaluación Clínica y Benchmarking contra Etiquetas de Referencia
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Comparación auditable del Asistente TriageAI frente a la Regla Simple Determinista sobre{' '}
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {resumen.asistente.totalEvaluadas}
            </span>{' '}
            casos etiquetados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Seleccionar conjunto de datos a evaluar"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onCambiarFuenteEvaluacion('benchmark_40')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                modoFuenteEvaluacion === 'benchmark_40'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Benchmark Completo (40 Etiquetadas)
            </button>
            <button
              type="button"
              onClick={() => onCambiarFuenteEvaluacion('lote_activo')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                modoFuenteEvaluacion === 'lote_activo'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bandeja Activa ({cantidadLoteActivo})
            </button>
          </div>

          <button
            type="button"
            onClick={onEjecutarBenchmark40EnVivo}
            disabled={procesandoBenchmark}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${procesandoBenchmark ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {procesandoBenchmark
                ? 'Evaluando 40 casos...'
                : 'Procesar 40 Etiquetadas con Pipeline'}
            </span>
          </button>

          <button
            type="button"
            onClick={copiarReporteMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copiadoReadme ? (
              <>
                <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                <span>Copiado para README</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span>Copiar Tabla Markdown</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPIs Principales (CA1, Sensibilidad, Especialidad, CA2 PII, Costo) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Tasa de Falsos Negativos Críticos (CA1) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-medium text-slate-700">
              Falsos Negativos Críticos (CA1)
            </span>
            {resumen.asistente.tasaFalsosNegativosCriticos === 0 ? (
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
            )}
          </div>
          <div
            className={`text-3xl font-bold font-mono tabular-nums ${
              resumen.asistente.tasaFalsosNegativosCriticos === 0
                ? 'text-teal-800'
                : 'text-red-700'
            }`}
          >
            {resumen.asistente.tasaFalsosNegativosCriticos.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Urgentes clasificadas como Regular sin revisión:{' '}
            <strong className="font-mono tabular-nums text-slate-800">
              {resumen.asistente.conteoFalsosNegativosCriticos}/
              {resumen.asistente.totalUrgentesReales}
            </strong>{' '}
            (Meta estricta: 0%)
          </p>
        </div>

        {/* KPI 2: Recall de Urgencias (Sensibilidad) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-medium text-slate-700">
              Recall de Urgencias (Sensibilidad)
            </span>
            <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {resumen.asistente.recallUrgencia.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Regla Simple baseline:{' '}
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {resumen.reglaSimple.recallUrgencia.toFixed(1)}%
            </span>{' '}
            · Total urgencias:{' '}
            <span className="font-mono tabular-nums">
              {resumen.asistente.totalUrgentesReales}
            </span>
          </p>
        </div>

        {/* KPI 3: Auditoría de Fugas PII (CA2) */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-medium text-slate-700">
              Auditoría Fugas PII (CA2)
            </span>
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          </div>
          <div
            className={`text-3xl font-bold font-mono tabular-nums ${
              resumen.fugasPiiTotales === 0 ? 'text-teal-800' : 'text-red-700'
            }`}
          >
            {resumen.fugasPiiTotales}
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Exposición de RUT, teléfono, email o nombre en prompts y CSV (Meta: 0)
          </p>
        </div>

        {/* KPI 4: Estimación Transparente de Costo por Derivación */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-medium text-slate-700">
              Costo Estimado / Derivación
            </span>
            <Calculator className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
            ${resumen.estimacionCosto.costoUsdPorDerivacion.toFixed(5)}
          </div>
          <p className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
            USD ${resumen.estimacionCosto.costoUsdPor1000Derivaciones.toFixed(3)} / 1.000 casos ·{' '}
            {resumen.estimacionCosto.tokensEntradaPromedio} in /{' '}
            {resumen.estimacionCosto.tokensSalidaPromedio} out tok
          </p>
        </div>
      </div>

      {/* Matriz Comparativa: Asistente TriageAI vs Regla Simple + Desglose de Costos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              Comparativa de Rendimiento Clínico: Asistente IA vs. Regla Simple (Baseline)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Evaluación cruzada sobre derivaciones con etiquetas validadas (`etiquetas.csv`)
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Indicador de Desempeño</th>
                  <th className="py-3 px-4 text-right">Asistente TriageAI</th>
                  <th className="py-3 px-4 text-right">Regla Simple (R6)</th>
                  <th className="py-3 px-4 text-right">Diferencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    Tasa de Falsos Negativos Críticos (Urgente → Regular sin revisión)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-teal-800">
                    {resumen.asistente.tasaFalsosNegativosCriticos.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {resumen.reglaSimple.tasaFalsosNegativosCriticos.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-800">
                    {(
                      resumen.asistente.tasaFalsosNegativosCriticos -
                      resumen.reglaSimple.tasaFalsosNegativosCriticos
                    ).toFixed(1)}{' '}
                    pp
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    Recall / Sensibilidad en Urgencias Reales
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {resumen.asistente.recallUrgencia.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {resumen.reglaSimple.recallUrgencia.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-800">
                    {resumen.asistente.recallUrgencia -
                      resumen.reglaSimple.recallUrgencia >=
                    0
                      ? '+'
                      : ''}
                    {(
                      resumen.asistente.recallUrgencia -
                      resumen.reglaSimple.recallUrgencia
                    ).toFixed(1)}{' '}
                    pp
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    Accuracy de Especialidad Clínica (6 categorías cerradas)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {resumen.asistente.accuracyEspecialidad.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {resumen.reglaSimple.accuracyEspecialidad.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-800">
                    {resumen.asistente.accuracyEspecialidad -
                      resumen.reglaSimple.accuracyEspecialidad >=
                    0
                      ? '+'
                      : ''}
                    {(
                      resumen.asistente.accuracyEspecialidad -
                      resumen.reglaSimple.accuracyEspecialidad
                    ).toFixed(1)}{' '}
                    pp
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    Exactitud Global de Nivel de Urgencia
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {resumen.asistente.accuracyUrgencia.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {resumen.reglaSimple.accuracyUrgencia.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-800">
                    {resumen.asistente.accuracyUrgencia -
                      resumen.reglaSimple.accuracyUrgencia >=
                    0
                      ? '+'
                      : ''}
                    {(
                      resumen.asistente.accuracyUrgencia -
                      resumen.reglaSimple.accuracyUrgencia
                    ).toFixed(1)}{' '}
                    pp
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    Tasa de Derivación a Revisión Médica Humana (Regla R3)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                    {resumen.asistente.tasaRevisionHumana.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {resumen.reglaSimple.tasaRevisionHumana.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {(
                      resumen.asistente.tasaRevisionHumana -
                      resumen.reglaSimple.tasaRevisionHumana
                    ).toFixed(1)}{' '}
                    pp
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Desglose transparente de costos unitarios */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Modelo Transparente de Costo Operacional
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Cálculo basado en consumo real estimado por interconsulta anonimizada con guía clínica MINSAL/APS sobre Gemini 2.5 Flash.
            </p>

            <dl className="divide-y divide-slate-200 text-xs pt-2">
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-600">Tokens entrada prom. (prompt + guía)</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  {resumen.estimacionCosto.tokensEntradaPromedio} tok
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-600">Tokens salida prom. (JSON estricto)</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900">
                  {resumen.estimacionCosto.tokensSalidaPromedio} tok
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-600">Tarifa referencia Input / 1M tok</dt>
                <dd className="font-mono tabular-nums text-slate-700">
                  USD ${resumen.estimacionCosto.tarifaInputPorMillonUsd.toFixed(2)}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-600">Tarifa referencia Output / 1M tok</dt>
                <dd className="font-mono tabular-nums text-slate-700">
                  USD ${resumen.estimacionCosto.tarifaOutputPorMillonUsd.toFixed(2)}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between font-semibold text-slate-900">
                <dt>Proyección Hospitalaria (10.000 casos/mes)</dt>
                <dd className="font-mono tabular-nums text-sky-800">
                  USD ${(resumen.estimacionCosto.costoUsdPorDerivacion * 10000).toFixed(2)}
                </dd>
              </div>
            </dl>
          </div>

          <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
            En modo Fallback Determinista (Regla R6), el costo marginal de API es USD $0.00000 con latencia local inferior a 5 ms por lote.
          </p>
        </div>
      </div>

      {/* Tabla de Discrepancias y Casos Escalados para Documentación en README */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Análisis de Discrepancias y Casos Escalados a Revisión Humana ({filasFiltradas.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspección detallada de divergencias frente a `etiquetas.csv` y activaciones de seguridad clínica R3
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar tabla de análisis de errores"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setFiltroTabla('todos')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filtroTabla === 'todos'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({resumen.discrepancias.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroTabla('solo_discrepancias')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filtroTabla === 'solo_discrepancias'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Solo Discrepancias
            </button>
            <button
              type="button"
              onClick={() => setFiltroTabla('solo_revision')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filtroTabla === 'solo_revision'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Con Revisión Humana
            </button>
          </div>
        </div>

        {filasFiltradas.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No se registran discrepancias bajo el criterio de filtrado seleccionado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Etiqueta Real (Gold)</th>
                  <th className="py-2.5 px-4">Propuesta Asistente</th>
                  <th className="py-2.5 px-4">Baseline Simple</th>
                  <th className="py-2.5 px-4">Diagnóstico de Auditoría para README</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filasFiltradas.map((item) => (
                  <tr key={item.derivacion_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 align-top font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.derivacion_id}
                      <div className="text-slate-500 font-normal mt-0.5">
                        {item.edad_rango} años
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {item.esperado.especialidad}
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        Urgencia: <strong>{item.esperado.urgencia}</strong>
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <div
                        className={`font-semibold ${
                          item.coincideEspecialidadIA
                            ? 'text-teal-800'
                            : 'text-amber-800'
                        }`}
                      >
                        {item.asistente.especialidad}
                      </div>
                      <div
                        className={`mt-0.5 ${
                          item.coincideUrgenciaIA
                            ? 'text-slate-700'
                            : 'text-amber-800 font-medium'
                        }`}
                      >
                        {item.asistente.urgencia} · Conf.{' '}
                        <span className="font-mono tabular-nums">
                          {(item.asistente.confianza * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top whitespace-nowrap text-slate-600">
                      <div>{item.reglaSimple.especialidad}</div>
                      <div className="mt-0.5">{item.reglaSimple.urgencia}</div>
                    </td>

                    <td className="py-3 px-4 align-top max-w-md">
                      <p className="text-slate-800 font-medium leading-relaxed">
                        {item.motivoAnalisis}
                      </p>
                      <p className="text-slate-500 line-clamp-1 mt-1">
                        Texto anonimizado: {item.textoAnonimizado}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
