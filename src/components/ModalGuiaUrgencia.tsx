import React, { useEffect, useState } from 'react';
import { X, RotateCcw, Check, Lock } from 'lucide-react';
import { GUIA_URGENCIA_DEFAULT } from '../data/clinicalDatasets';

interface ModalGuiaUrgenciaProps {
  abierto: boolean;
  guiaTexto: string;
  nombreGuia: string;
  soloLectura?: boolean;
  onGuardar: (nuevoTexto: string, nuevoNombre: string) => void;
  onCerrar: () => void;
}

export const ModalGuiaUrgencia: React.FC<ModalGuiaUrgenciaProps> = ({
  abierto,
  guiaTexto,
  nombreGuia,
  soloLectura = false,
  onGuardar,
  onCerrar,
}) => {
  const [borrador, setBorrador] = useState(guiaTexto);

  useEffect(() => {
    setBorrador(guiaTexto);
  }, [guiaTexto, abierto]);

  if (!abierto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-guia"
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-lg">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
          <div>
            <h3 id="titulo-modal-guia" className="text-base font-semibold text-slate-900">
              Contexto Clínico de Priorización ({nombreGuia})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Este protocolo se inyecta anonimizado en la Etapa B (Gemini 2.5 Flash) para alinear los criterios de urgencia.
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar protocolo de urgencia"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {soloLectura && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              Modo Operador · Solo lectura. La edición de umbrales y reglas del protocolo requiere perfil Administrador.
            </span>
          </div>
        )}

        <div>
          <label htmlFor="textarea-guia-clinica" className="sr-only">
            Contenido Markdown de la guía clínica de urgencia
          </label>
          <textarea
            id="textarea-guia-clinica"
            rows={12}
            value={borrador}
            readOnly={soloLectura}
            onChange={(e) => setBorrador(e.target.value)}
            className={`w-full p-3.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-300 rounded-lg leading-relaxed ${
              soloLectura
                ? 'cursor-default opacity-90'
                : 'focus:outline-none focus:ring-2 focus:ring-sky-600'
            }`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {!soloLectura ? (
            <button
              type="button"
              onClick={() => setBorrador(GUIA_URGENCIA_DEFAULT)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restaurar protocolo MINSAL/APS base</span>
            </button>
          ) : (
            <span className="text-xs text-slate-400">
              Visualización auditable de reglas vigentes
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCerrar}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {soloLectura ? 'Cerrar' : 'Cancelar'}
            </button>
            {!soloLectura && (
              <button
                type="button"
                onClick={() => {
                  onGuardar(borrador, 'guia_urgencia_editada.md');
                  onCerrar();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Aplicar Guía Clínica</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
