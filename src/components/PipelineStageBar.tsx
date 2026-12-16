import React from 'react';
import { ShieldCheck, Cpu, AlertTriangle, GitBranch, FileText } from 'lucide-react';
import { DerivacionProcesada } from '../types/triage';

interface PipelineStageBarProps {
  derivaciones: DerivacionProcesada[];
  simularFallaIA: boolean;
  nombreGuiaActiva: string;
  onVerGuia: () => void;
}

export const PipelineStageBar: React.FC<PipelineStageBarProps> = ({
  derivaciones,
  simularFallaIA,
  nombreGuiaActiva,
  onVerGuia,
}) => {
  const totalCasos = derivaciones.length;
  const totalPiiBloqueados = derivaciones.reduce(
    (acc, d) => acc + d.etapaA_pii.totalBloqueados,
    0
  );
  const procesadas = derivaciones.filter((d) => Boolean(d.resultadoFinal));
  const enModoRespaldo = procesadas.filter((d) => d.resultadoFinal?.modo_respaldo).length;
  const enModoGemini = procesadas.length - enModoRespaldo;
  const activacionesR3 = derivaciones.filter(
    (d) => d.etapaC_seguridad?.reglaR3Activada
  ).length;
  const requierenRevision = procesadas.filter(
    (d) => d.resultadoFinal?.revision_humana
  ).length;

  return (
    <section
      aria-label="Estado auditable del pipeline clínico en 4 etapas"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Arquitectura de Procesamiento Clínico Auditable (4 Etapas)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Trazabilidad local de datos sensibles, inferencia estructurada y protección anti-subtriaje
          </p>
        </div>
        <button
          type="button"
          onClick={onVerGuia}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
          <span>Protocolo activo: {nombreGuiaActiva}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-medium text-slate-700">1. Anonimización PII (R4)</span>
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {totalPiiBloqueados} bloqueados
          </div>
          <p className="text-xs text-slate-500 mt-1">
            En <span className="font-mono tabular-nums">{totalCasos}</span> derivaciones · 0 fugas
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-medium text-slate-700">2. Clasificación Gemini JSON</span>
            <Cpu className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {simularFallaIA ? 'Simulando caída' : `${enModoGemini}/${totalCasos} vía IA`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Esquema cerrado · Explicación ≤ 30 palabras
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-medium text-slate-700">3. Seguridad Clínica (R3)</span>
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {requierenRevision} a revisión
          </div>
          <p className="text-xs text-slate-500 mt-1">
            <span className="font-mono tabular-nums">{activacionesR3}</span> alertas anti-subtriaje activas
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-medium text-slate-700">4. Fallback Regla Simple (R6)</span>
            <GitBranch className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {enModoRespaldo > 0 ? `${enModoRespaldo} en respaldo` : 'Listo (Baseline)'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Continuidad determinista local garantizada
          </p>
        </div>
      </div>
    </section>
  );
};
