import React from 'react';
import { Check } from 'lucide-react';

export type PasoWorkflow = 1 | 2 | 3 | 4;

interface StepperNavProps {
  pasoActivo: PasoWorkflow;
  onCambiarPaso: (paso: PasoWorkflow) => void;
  pasoMaximoDesbloqueado: PasoWorkflow;
}

const PASOS: Array<{ id: PasoWorkflow; titulo: string }> = [
  { id: 1, titulo: 'Cargar' },
  { id: 2, titulo: 'Clasificar' },
  { id: 3, titulo: 'Revisar' },
  { id: 4, titulo: 'Exportar y Validar' },
];

export const StepperNav: React.FC<StepperNavProps> = ({
  pasoActivo,
  onCambiarPaso,
  pasoMaximoDesbloqueado,
}) => {
  return (
    <nav
      aria-label="Flujo guiado de TriageAI"
      className="w-full max-w-3xl mx-auto"
    >
      <ol className="flex items-center justify-between gap-2 sm:gap-4">
        {PASOS.map((paso, idx) => {
          const activo = pasoActivo === paso.id;
          const completado = paso.id < pasoActivo;
          const desbloqueado = paso.id <= pasoMaximoDesbloqueado;

          return (
            <React.Fragment key={paso.id}>
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={() => onCambiarPaso(paso.id)}
                  disabled={!desbloqueado && paso.id > pasoActivo}
                  aria-current={activo ? 'step' : undefined}
                  className={`inline-flex items-center gap-2.5 py-2 px-2 sm:px-3 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                    activo
                      ? 'text-slate-900'
                      : completado
                        ? 'text-slate-700 hover:bg-white'
                        : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                      activo
                        ? 'bg-[#0F172A] text-white'
                        : completado
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-white border border-slate-200 text-slate-500'
                    }`}
                  >
                    {completado ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      paso.id
                    )}
                  </span>
                  <span
                    className={`text-xs sm:text-sm whitespace-nowrap ${
                      activo ? 'font-semibold text-slate-900' : 'font-medium'
                    }`}
                  >
                    <span className="hidden sm:inline">Paso {paso.id}: </span>
                    {paso.titulo}
                  </span>
                </button>
              </li>

              {idx < PASOS.length - 1 && (
                <li
                  aria-hidden="true"
                  className={`flex-1 h-px transition-colors ${
                    paso.id < pasoActivo ? 'bg-emerald-300' : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};
