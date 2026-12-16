import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  ShieldAlert,
} from 'lucide-react';

interface PasoClasificarViewProps {
  totalDerivaciones: number;
  procesadasCount: number;
  urgentesCount: number;
  revisionHumanaCount: number;
  procesando: boolean;
  progresoLote: { completadas: number; total: number } | null;
  simularFallaIA: boolean;
  onToggleSimularFallaIA: (activo: boolean) => void;
  onIniciarClasificacion: () => void;
  onContinuar: () => void;
  yaClasificadoPorLote: boolean;
  enRespaldoCount: number;
}

export const PasoClasificarView: React.FC<PasoClasificarViewProps> = ({
  totalDerivaciones,
  procesadasCount,
  urgentesCount,
  revisionHumanaCount,
  procesando,
  progresoLote,
  simularFallaIA,
  onToggleSimularFallaIA,
  onIniciarClasificacion,
  onContinuar,
  yaClasificadoPorLote,
  enRespaldoCount,
}) => {
  const totalBloques = Math.max(1, Math.ceil((progresoLote?.total || totalDerivaciones) / 5));
  const bloqueActual = progresoLote
    ? Math.min(totalBloques, Math.max(1, Math.ceil(progresoLote.completadas / 5)))
    : 0;
  const porcentaje = progresoLote && progresoLote.total > 0
    ? Math.round((progresoLote.completadas / progresoLote.total) * 100)
    : 0;

  return (
    <section className="max-w-3xl mx-auto">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Clasificación Clínica
          </h1>
          <p className="text-sm text-slate-500">
            Ejecuta el triaje estructurado en bloques de 5 derivaciones con reintentos automáticos y regla anti-subtriaje.
          </p>
        </div>

        {/* Control principal */}
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={onIniciarClasificacion}
            disabled={procesando || totalDerivaciones === 0}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
          >
            {procesando ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {procesando
                ? 'Clasificando derivaciones...'
                : 'Iniciar Clasificación Clínica'}
            </span>
          </button>

          <label className="inline-flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={simularFallaIA}
              onChange={(e) => onToggleSimularFallaIA(e.target.checked)}
              disabled={procesando}
              className="w-3.5 h-3.5 accent-slate-900 rounded"
            />
            <span>Probar respaldo local (sin API)</span>
          </label>
        </div>

        {/* Barra de progreso en tiempo real */}
        {procesando && progresoLote && (
          <div className="max-w-lg mx-auto space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-600 font-medium tabular-nums">
              <span>
                Procesando bloque {bloqueActual} de {totalBloques}...
              </span>
              <span>{porcentaje}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-700 transition-all duration-300 rounded-full"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
          </div>
        )}

        {/* Solo 3 tarjetas compactas de resultado */}
        {!procesando && yaClasificadoPorLote && (
          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-center space-y-1">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 mx-auto" aria-hidden="true" />
                <p className="text-2xl font-semibold text-slate-900 tabular-nums">
                  {procesadasCount}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  {procesadasCount} Procesadas
                </p>
              </div>

              <div className="p-5 rounded-xl bg-red-50/50 border border-red-200/70 text-center space-y-1">
                <AlertTriangle className="w-5 h-5 text-red-600 mx-auto" aria-hidden="true" />
                <p className="text-2xl font-semibold text-red-700 tabular-nums">
                  {urgentesCount}
                </p>
                <p className="text-xs font-medium text-red-700/80">
                  Urgentes
                </p>
              </div>

              <div className="p-5 rounded-xl bg-amber-50/50 border border-amber-200/70 text-center space-y-1">
                <ShieldAlert className="w-5 h-5 text-amber-600 mx-auto" aria-hidden="true" />
                <p className="text-2xl font-semibold text-amber-800 tabular-nums">
                  {revisionHumanaCount}
                </p>
                <p className="text-xs font-medium text-amber-800/80">
                  Para Revisión Humana
                </p>
              </div>
            </div>

            {enRespaldoCount > 0 && (
              <p className="text-center text-xs text-slate-500">
                {enRespaldoCount} de {procesadasCount} resueltas mediante respaldo local determinista.
              </p>
            )}

            <div className="flex justify-center">
              <button
                type="button"
                onClick={onContinuar}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <span>Continuar a Revisión</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
