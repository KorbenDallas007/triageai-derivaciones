import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  Lock,
  Upload,
} from 'lucide-react';

interface PasoCargarViewProps {
  cantidadDerivaciones: number;
  totalPiiAnonimizados: number;
  archivosInfo: {
    derivacionesNombre: string;
    etiquetasNombre: string;
    guiaNombre: string;
  };
  esTester: boolean;
  onSubirDerivaciones: (file: File) => void;
  onSubirEtiquetas: (file: File) => void;
  onSubirGuia: (file: File) => void;
  onCargarDemo120: () => void;
  onVerGuia: () => void;
  onContinuar: () => void;
}

export const PasoCargarView: React.FC<PasoCargarViewProps> = ({
  cantidadDerivaciones,
  totalPiiAnonimizados,
  archivosInfo,
  esTester,
  onSubirDerivaciones,
  onSubirEtiquetas,
  onSubirGuia,
  onCargarDemo120,
  onVerGuia,
  onContinuar,
}) => {
  return (
    <section className="max-w-3xl mx-auto">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 shadow-xs space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Cargar datos clínicos
          </h1>
          <p className="text-sm text-slate-500">
            Los datos personales se anonimizan localmente antes de enviar cualquier información al modelo.
          </p>
        </div>

        {/* Zona única centrada de carga */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label
            htmlFor="step1-derivaciones"
            className="group flex flex-col items-center justify-center text-center gap-2.5 p-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-6 h-6 text-slate-500 group-hover:text-sky-700 transition-colors" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                derivaciones.csv
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[160px]">
                {archivosInfo.derivacionesNombre}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700">
              <Upload className="w-3 h-3" />
              Subir archivo
            </span>
            <input
              id="step1-derivaciones"
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onSubirDerivaciones(f);
              }}
            />
          </label>

          <label
            htmlFor="step1-etiquetas"
            className="group flex flex-col items-center justify-center text-center gap-2.5 p-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-6 h-6 text-slate-500 group-hover:text-sky-700 transition-colors" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                etiquetas.csv
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[160px]">
                {archivosInfo.etiquetasNombre}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700">
              <Upload className="w-3 h-3" />
              Subir archivo
            </span>
            <input
              id="step1-etiquetas"
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onSubirEtiquetas(f);
              }}
            />
          </label>

          <label
            htmlFor="step1-guia"
            className="group flex flex-col items-center justify-center text-center gap-2.5 p-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition-colors cursor-pointer"
          >
            <FileText className="w-6 h-6 text-slate-500 group-hover:text-sky-700 transition-colors" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                guia_urgencia.md
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[160px]">
                {archivosInfo.guiaNombre}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700">
              <Upload className="w-3 h-3" />
              Subir archivo
            </span>
            <input
              id="step1-guia"
              type="file"
              accept=".md,.txt,text/markdown,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onSubirGuia(f);
              }}
            />
          </label>
        </div>

        {/* Botón secundario demo 120 casos + acceso discreto al protocolo */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCargarDemo120}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span>Cargar dataset de demostración (120 casos)</span>
          </button>

          <button
            type="button"
            onClick={onVerGuia}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            {esTester && <Lock className="w-3 h-3" aria-hidden="true" />}
            <span>{esTester ? 'Ver protocolo clínico (solo lectura)' : 'Editar protocolo clínico'}</span>
          </button>
        </div>

        {/* Aviso limpio de confirmación */}
        {cantidadDerivaciones > 0 && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-sm text-emerald-900"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="font-medium tabular-nums">
              {cantidadDerivaciones} derivaciones cargadas · {totalPiiAnonimizados} registros PII anonimizados
            </span>
          </div>
        )}

        {/* Acción principal */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onContinuar}
            disabled={cantidadDerivaciones === 0}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 disabled:opacity-45 rounded-xl transition-colors cursor-pointer"
          >
            <span>Continuar al Paso 2</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
