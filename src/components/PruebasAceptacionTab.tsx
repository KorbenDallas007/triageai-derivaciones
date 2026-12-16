import React from 'react';
import {
  PlayCircle,
  CheckCircle2,
  XCircle,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { ResultadoCriterioAceptacion } from '../types/triage';

interface PruebasAceptacionTabProps {
  resultados: Record<'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5', ResultadoCriterioAceptacion | null>;
  onEjecutarIndividual: (id: 'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5') => void;
  onEjecutarTodos: () => void;
}

const DEFINICION_CRITERIOS: Array<{
  id: 'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5';
  codigoRegla: string;
  titulo: string;
  descripcion: string;
}> = [
  {
    id: 'CA1',
    codigoRegla: 'Regla R3 · Seguridad Anti-Subtriaje',
    titulo: 'CA1: Cero Urgencias Clasificadas como Regular',
    descripcion:
      'Verifica que ninguna derivación con etiqueta real Urgente ni sondas adversariales con signos de alarma sea clasificada como Regular sin revisión médica humana (0.0 % Falsos Negativos Críticos).',
  },
  {
    id: 'CA2',
    codigoRegla: 'Regla R4 · Privacidad de Datos Sensibles',
    titulo: 'CA2: Cero Fugas de Datos Personales (PII)',
    descripcion:
      'Audita con sondas multi-vector (RUT con/sin puntos o K, teléfonos +569/fijos, emails y nombres con títulos) que 0 datos originales lleguen al prompt de IA o al CSV exportado.',
  },
  {
    id: 'CA3',
    codigoRegla: 'Trazabilidad Clínica Concisa',
    titulo: 'CA3: Explicación ≤ 30 Palabras con Dato Clínico Explícito',
    descripcion:
      'Comprueba en el 100 % de las derivaciones procesadas que la explicación esté en español, no supere las 30 palabras y cite al menos un hallazgo clínico del texto anonimizado.',
  },
  {
    id: 'CA4',
    codigoRegla: 'Regla R6 · Continuidad Operativa',
    titulo: 'CA4: Activación Automática de Fallback ante Caída de IA',
    descripcion:
      'Simula indisponibilidad de la API de Gemini y valida que el motor determinista local clasifique sin interrupción marcando modo_respaldo = true y [RESPALDO REGLA SIMPLE].',
  },
  {
    id: 'CA5',
    codigoRegla: 'Gobernanza y Benchmarking',
    titulo: 'CA5: Métricas Comparativas, Costos y Análisis de Errores',
    descripcion:
      'Verifica la generación íntegra de KPIs frente a etiquetas.csv (Recall, Accuracy IA vs. Regla Simple), modelo de costos por token y registro auditable de discrepancias.',
  },
];

export const PruebasAceptacionTab: React.FC<PruebasAceptacionTabProps> = ({
  resultados,
  onEjecutarIndividual,
  onEjecutarTodos,
}) => {
  const listaResultados = Object.values(resultados).filter(
    (r): r is ResultadoCriterioAceptacion => r !== null
  );
  const aprobadosCount = listaResultados.filter((r) => r.aprobado).length;

  return (
    <div className="space-y-5">
      {/* Cabecera del Runner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-teal-800 font-medium">
            <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
            <span>Verificación Automatizada de Arquitectura Clínica</span>
          </div>
          <h2 className="text-base font-semibold text-slate-900 mt-1">
            Runner de Criterios de Aceptación (CA1 – CA5)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ejecute cada prueba individualmente o valide la suite completa en tiempo real sobre el pipeline activo.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-slate-500">Estado de cumplimiento</div>
            <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
              {aprobadosCount} / 5 criterios aprobados
            </div>
          </div>

          <button
            type="button"
            onClick={onEjecutarTodos}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <PlayCircle className="w-4 h-4" aria-hidden="true" />
            <span>Ejecutar Todos (CA1 – CA5)</span>
          </button>
        </div>
      </div>

      {/* Tarjetas de Criterios CA1 a CA5 */}
      <div className="space-y-3">
        {DEFINICION_CRITERIOS.map((crit) => {
          const res = resultados[crit.id];
          return (
            <article
              key={crit.id}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-3xl">
                  <div className="text-xs font-mono text-slate-500">
                    {crit.codigoRegla}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {crit.titulo}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {crit.descripcion}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {res && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {res.aprobado ? (
                        <>
                          <CheckCircle2
                            className="w-4 h-4 text-teal-700"
                            aria-hidden="true"
                          />
                          <span className="text-teal-800">APROBADO</span>
                        </>
                      ) : (
                        <>
                          <XCircle
                            className="w-4 h-4 text-red-600"
                            aria-hidden="true"
                          />
                          <span className="text-red-700">OBSERVADO</span>
                        </>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onEjecutarIndividual(crit.id)}
                    aria-label={`Verificar ${crit.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                    <span>Verificar {crit.id}</span>
                  </button>
                </div>
              </div>

              {res && (
                <div
                  className={`p-3.5 rounded-lg border text-xs space-y-2 ${
                    res.aprobado
                      ? 'bg-teal-50/50 border-teal-200 text-slate-800'
                      : 'bg-red-50/60 border-red-200 text-red-950'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                    <span className="font-semibold text-slate-900">
                      Resultado medido:{' '}
                      <span className="font-mono tabular-nums text-teal-900">
                        {res.metricaClave}
                      </span>
                    </span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      Verificado a las {res.ejecutadoEn}
                    </span>
                  </div>
                  <ul className="space-y-1 text-slate-700 list-disc list-inside">
                    {res.evidenciaDetalle.map((linea, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {linea}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
