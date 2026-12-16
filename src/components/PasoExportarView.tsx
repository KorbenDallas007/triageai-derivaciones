import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  ShieldCheck,
} from 'lucide-react';
import {
  ResultadoCriterioAceptacion,
  ResumenBenchmark,
} from '../types/triage';
import { EvaluacionBenchmarkingTab } from './EvaluacionBenchmarkingTab';
import { PruebasAceptacionTab } from './PruebasAceptacionTab';

interface PasoExportarViewProps {
  resumen: ResumenBenchmark;
  totalDerivaciones: number;
  modoFuenteEvaluacion: 'lote_activo' | 'benchmark_40';
  onCambiarFuenteEvaluacion: (modo: 'lote_activo' | 'benchmark_40') => void;
  onEjecutarBenchmark40EnVivo: () => void;
  procesandoBenchmark: boolean;
  resultadosCA: Record<'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5', ResultadoCriterioAceptacion | null>;
  onEjecutarIndividualCA: (id: 'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5') => void;
  onEjecutarTodosCA: () => void;
  onDescargarCSV: () => void;
  alertaExportacion: string | null;
}

export const PasoExportarView: React.FC<PasoExportarViewProps> = ({
  resumen,
  totalDerivaciones,
  modoFuenteEvaluacion,
  onCambiarFuenteEvaluacion,
  onEjecutarBenchmark40EnVivo,
  procesandoBenchmark,
  resultadosCA,
  onEjecutarIndividualCA,
  onEjecutarTodosCA,
  onDescargarCSV,
  alertaExportacion,
}) => {
  const [acordeonAbierto, setAcordeonAbierto] = useState(false);

  const fnCriticos = resumen.asistente.tasaFalsosNegativosCriticos;
  const recallUrg = resumen.asistente.recallUrgencia;
  const fugasPii = resumen.fugasPiiTotales;
  const costoPorCaso = resumen.estimacionCosto.costoUsdPorDerivacion;

  return (
    <section className="space-y-6">
      <div className="max-w-4xl mx-auto bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Resultados y Exportación
          </h1>
          <p className="text-sm text-slate-500">
            Verifique los indicadores de seguridad antes de descargar el archivo final.
          </p>
        </div>

        {/* 4 indicadores clave de calidad */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-center space-y-1">
            <p className="text-[11px] font-medium text-slate-500">
              Falsos Negativos Críticos
            </p>
            <p className="text-2xl font-semibold text-emerald-700 tabular-nums">
              {fnCriticos.toFixed(1)}%
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-center space-y-1">
            <p className="text-[11px] font-medium text-slate-500">
              Recall Urgencias
            </p>
            <p className="text-2xl font-semibold text-slate-900 tabular-nums">
              {recallUrg.toFixed(0)}%
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-center space-y-1">
            <p className="text-[11px] font-medium text-slate-500">
              Fugas PII
            </p>
            <p className="text-2xl font-semibold text-emerald-700 tabular-nums">
              {fugasPii}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-center space-y-1">
            <p className="text-[11px] font-medium text-slate-500">
              Costo/caso
            </p>
            <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              ${costoPorCaso.toFixed(4)}
            </p>
          </div>
        </div>

        {/* Botón principal destacado */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onDescargarCSV}
            disabled={totalDerivaciones === 0}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Descargar salida.csv</span>
          </button>

          {alertaExportacion && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-lg px-3.5 py-2"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>{alertaExportacion}</span>
            </p>
          )}
        </div>
      </div>

      {/* Acordeón colapsable cerrado por defecto */}
      <div className="max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => setAcordeonAbierto((prev) => !prev)}
          aria-expanded={acordeonAbierto}
          className="w-full flex items-center justify-between gap-4 px-5 py-4 bg-white border border-slate-200/80 rounded-2xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span>Ver comparativa técnica y auditoría de discrepancias</span>
          {acordeonAbierto ? (
            <ChevronUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {acordeonAbierto && (
          <div className="mt-5 space-y-6">
            <EvaluacionBenchmarkingTab
              resumen={resumen}
              modoFuenteEvaluacion={modoFuenteEvaluacion}
              onCambiarFuenteEvaluacion={onCambiarFuenteEvaluacion}
              onEjecutarBenchmark40EnVivo={onEjecutarBenchmark40EnVivo}
              procesandoBenchmark={procesandoBenchmark}
              cantidadLoteActivo={totalDerivaciones}
            />
            <PruebasAceptacionTab
              resultados={resultadosCA}
              onEjecutarIndividual={onEjecutarIndividualCA}
              onEjecutarTodos={onEjecutarTodosCA}
            />
          </div>
        )}
      </div>
    </section>
  );
};
