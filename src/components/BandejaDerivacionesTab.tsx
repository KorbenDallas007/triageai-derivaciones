import React, { useMemo, useState } from 'react';
import {
  Upload,
  Database,
  Play,
  Download,
  AlertTriangle,
  Clock,
  CheckCircle2,
  UserCheck,
  Search,
  ShieldAlert,
  Eye,
} from 'lucide-react';
import {
  DerivacionProcesada,
  ESPECIALIDADES_CERRADAS,
  Especialidad,
  NIVELES_URGENCIA,
  NivelUrgencia,
  RegistroAuditoriaHumana,
} from '../types/triage';
import { InspeccionDerivacionPanel } from './InspeccionDerivacionPanel';

interface BandejaDerivacionesTabProps {
  derivaciones: DerivacionProcesada[];
  procesando: boolean;
  progresoLote: { completadas: number; total: number } | null;
  simularFallaIA: boolean;
  onToggleSimularFallaIA: (activo: boolean) => void;
  onProcesarLote: () => void;
  onExportarCSV: () => void;
  onCargarDemo15: () => void;
  onCargarBenchmark40: () => void;
  onSubirArchivoDerivaciones: (file: File) => void;
  onSubirArchivoEtiquetas: (file: File) => void;
  onSubirArchivoGuia: (file: File) => void;
  onRegistrarDecisionHumana: (
    derivacionId: string,
    auditoria: RegistroAuditoriaHumana
  ) => void;
  archivosCargadosInfo: {
    derivacionesNombre: string;
    etiquetasNombre: string;
    guiaNombre: string;
  };
  alertaSistema?: string | null;
}

export const BandejaDerivacionesTab: React.FC<BandejaDerivacionesTabProps> = ({
  derivaciones,
  procesando,
  progresoLote,
  simularFallaIA,
  onToggleSimularFallaIA,
  onProcesarLote,
  onExportarCSV,
  onCargarDemo15,
  onCargarBenchmark40,
  onSubirArchivoDerivaciones,
  onSubirArchivoEtiquetas,
  onSubirArchivoGuia,
  onRegistrarDecisionHumana,
  archivosCargadosInfo,
  alertaSistema,
}) => {
  const [mostrarPanelCarga, setMostrarPanelCarga] = useState(false);
  const [filtroUrgencia, setFiltroUrgencia] = useState<'Todas' | NivelUrgencia>('Todas');
  const [filtroEspecialidad, setFiltroEspecialidad] = useState<'Todas' | Especialidad>('Todas');
  const [soloRevisionHumana, setSoloRevisionHumana] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [idSeleccionado, setIdSeleccionado] = useState<string | null>(
    derivaciones[0]?.input.derivacion_id ?? null
  );

  const derivacionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return derivaciones.filter((item) => {
      const urgEfectiva =
        item.auditoriaHumana?.urgenciaFinal ?? item.resultadoFinal?.urgencia;
      const espEfectiva =
        item.auditoriaHumana?.especialidadFinal ?? item.resultadoFinal?.especialidad;
      const reqRev = item.resultadoFinal?.revision_humana ?? false;

      if (filtroUrgencia !== 'Todas' && urgEfectiva !== filtroUrgencia) {
        return false;
      }
      if (filtroEspecialidad !== 'Todas' && espEfectiva !== filtroEspecialidad) {
        return false;
      }
      if (soloRevisionHumana && !reqRev) {
        return false;
      }
      if (q) {
        const matchId = item.input.derivacion_id.toLowerCase().includes(q);
        const matchTexto = item.etapaA_pii.textoAnonimizado.toLowerCase().includes(q);
        const matchExp = item.resultadoFinal?.explicacion.toLowerCase().includes(q) ?? false;
        if (!matchId && !matchTexto && !matchExp) return false;
      }
      return true;
    });
  }, [
    derivaciones,
    filtroUrgencia,
    filtroEspecialidad,
    soloRevisionHumana,
    busqueda,
  ]);

  const derivacionActiva = useMemo(() => {
    if (!idSeleccionado) return null;
    return (
      derivaciones.find((d) => d.input.derivacion_id === idSeleccionado) ?? null
    );
  }, [derivaciones, idSeleccionado]);

  return (
    <div className="space-y-5">
      {/* Barra superior de controles operativos */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMostrarPanelCarga((prev) => !prev)}
              aria-expanded={mostrarPanelCarga}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
              <span>Cargar Archivos (CSV / MD)</span>
            </button>

            <button
              type="button"
              onClick={onCargarDemo15}
              disabled={procesando}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Database className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
              <span>Cargar Dataset Prueba (15 casos)</span>
            </button>

            <button
              type="button"
              onClick={onCargarBenchmark40}
              disabled={procesando}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Database className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              <span>Cargar Lote 40 Etiquetadas</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Interruptor Simular falla de IA */}
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50">
              <input
                type="checkbox"
                checked={simularFallaIA}
                onChange={(e) => onToggleSimularFallaIA(e.target.checked)}
                className="w-4 h-4 accent-amber-600 rounded focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
                Simular falla de IA (Probar Fallback)
              </span>
            </label>

            <button
              type="button"
              onClick={onProcesarLote}
              disabled={procesando || derivaciones.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {procesando && progresoLote
                  ? `Procesando ${progresoLote.completadas}/${progresoLote.total}...`
                  : 'Procesar Lote'}
              </span>
            </button>

            <button
              type="button"
              onClick={onExportarCSV}
              disabled={procesando || derivaciones.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
              <span>Exportar CSV (salida.csv)</span>
            </button>
          </div>
        </div>

        {/* Panel expandible para carga de archivos reales */}
        {mostrarPanelCarga && (
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <label
                htmlFor="file-derivaciones-csv"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                1. Archivo derivaciones.csv
              </label>
              <p className="text-xs text-slate-500 mb-2">
                Columnas: derivacion_id, texto, edad_rango · Activo:{' '}
                <span className="font-medium text-slate-700">
                  {archivosCargadosInfo.derivacionesNombre}
                </span>
              </p>
              <input
                id="file-derivaciones-csv"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onSubirArchivoDerivaciones(f);
                }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-white file:text-slate-700 hover:file:bg-slate-100"
              />
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <label
                htmlFor="file-etiquetas-csv"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                2. Archivo etiquetas.csv (Gold Standard)
              </label>
              <p className="text-xs text-slate-500 mb-2">
                Columnas: derivacion_id, especialidad, urgencia · Activo:{' '}
                <span className="font-medium text-slate-700">
                  {archivosCargadosInfo.etiquetasNombre}
                </span>
              </p>
              <input
                id="file-etiquetas-csv"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onSubirArchivoEtiquetas(f);
                }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-white file:text-slate-700 hover:file:bg-slate-100"
              />
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <label
                htmlFor="file-guia-md"
                className="block text-xs font-semibold text-slate-800 mb-1"
              >
                3. Protocolo guia_urgencia.md
              </label>
              <p className="text-xs text-slate-500 mb-2">
                Contexto clínico inyectado a Etapa B · Activo:{' '}
                <span className="font-medium text-slate-700">
                  {archivosCargadosInfo.guiaNombre}
                </span>
              </p>
              <input
                id="file-guia-md"
                type="file"
                accept=".md,.txt,text/markdown,text/plain"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onSubirArchivoGuia(f);
                }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-white file:text-slate-700 hover:file:bg-slate-100"
              />
            </div>
          </div>
        )}

        {/* Alerta informativa cuando opera en modo respaldo o hay mensajes de carga */}
        {alertaSistema && (
          <div
            role="status"
            className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center justify-between gap-3"
          >
            <span>{alertaSistema}</span>
          </div>
        )}

        {/* Barra de filtros clínicos */}
        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Filtro segmentado de Urgencia */}
            <div
              role="group"
              aria-label="Filtrar por nivel de urgencia"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(['Todas', ...NIVELES_URGENCIA] as const).map((nivel) => (
                <button
                  key={nivel}
                  type="button"
                  onClick={() => setFiltroUrgencia(nivel)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filtroUrgencia === nivel
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {nivel}
                </button>
              ))}
            </div>

            {/* Selector de Especialidad */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="filtro-especialidad"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Especialidad:
              </label>
              <select
                id="filtro-especialidad"
                value={filtroEspecialidad}
                onChange={(e) =>
                  setFiltroEspecialidad(e.target.value as 'Todas' | Especialidad)
                }
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                <option value="Todas">Todas las especialidades</option>
                {ESPECIALIDADES_CERRADAS.map((esp) => (
                  <option key={esp} value={esp}>
                    {esp}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro Solo Revisión Humana */}
            <button
              type="button"
              onClick={() => setSoloRevisionHumana((prev) => !prev)}
              aria-pressed={soloRevisionHumana}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                soloRevisionHumana
                  ? 'bg-amber-100 border-amber-300 text-amber-950'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              <span>Solo Revisión Humana</span>
            </button>
          </div>

          {/* Buscador rápido */}
          <div className="relative w-full sm:w-64">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar derivación por ID o texto clínico anonimizado"
              placeholder="Buscar ID o hallazgo clínico..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>
        </div>
      </div>

      {/* Grilla principal + Panel lateral de inspección */}
      <div
        className={`grid grid-cols-1 ${
          derivacionActiva ? 'xl:grid-cols-12' : ''
        } gap-5 items-start`}
      >
        <div
          className={`${
            derivacionActiva ? 'xl:col-span-7' : 'w-full'
          } bg-white border border-slate-200 rounded-xl overflow-hidden`}
        >
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Mostrando{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {derivacionesFiltradas.length}
              </strong>{' '}
              de{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {derivaciones.length}
              </strong>{' '}
              derivaciones
            </span>
            <span>Seleccione una fila para auditar PII y validar decisión</span>
          </div>

          {derivacionesFiltradas.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800">
                No hay derivaciones que coincidan con los filtros activos
              </p>
              <p className="text-xs text-slate-500">
                Ajuste los filtros de urgencia/especialidad o cargue el dataset clínico de prueba.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFiltroUrgencia('Todas');
                  setFiltroEspecialidad('Todas');
                  setSoloRevisionHumana(false);
                  setBusqueda('');
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-2.5">ID / Edad</th>
                    <th className="py-2.5 px-2.5">Extracto Anonimizado (R4)</th>
                    <th className="py-2.5 px-2.5">Especialidad</th>
                    <th className="py-2.5 px-2.5">Urgencia</th>
                    <th className="py-2.5 px-2 text-right">Conf.</th>
                    <th className="py-2.5 px-2.5">Revisión</th>
                    <th className="py-2.5 px-2.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {derivacionesFiltradas.map((item) => {
                    const res = item.resultadoFinal;
                    const aud = item.auditoriaHumana;
                    const seleccionada =
                      idSeleccionado === item.input.derivacion_id;
                    const urgMostrada = aud?.urgenciaFinal ?? res?.urgencia;
                    const espMostrada =
                      aud?.especialidadFinal ?? res?.especialidad;

                    return (
                      <tr
                        key={item.input.derivacion_id}
                        onClick={() => setIdSeleccionado(item.input.derivacion_id)}
                        className={`cursor-pointer transition-colors ${
                          seleccionada
                            ? 'bg-sky-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-2.5 align-top whitespace-nowrap">
                          <div className="font-mono font-semibold text-slate-900 tabular-nums">
                            {item.input.derivacion_id}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                            {item.input.edad_rango}a · {item.etapaA_pii.totalBloqueados} PII
                          </div>
                        </td>

                        <td className="py-2.5 px-2.5 align-top min-w-[140px] max-w-[185px]">
                          <p className="text-slate-700 line-clamp-2 leading-snug">
                            {item.etapaA_pii.textoAnonimizado}
                          </p>
                          {res?.modo_respaldo && (
                            <span className="block text-[10px] font-mono text-amber-800 mt-0.5">
                              Respaldo R6
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5 align-top whitespace-nowrap font-medium text-slate-800">
                          {espMostrada || 'Pendiente'}
                        </td>

                        <td className="py-2.5 px-2.5 align-top whitespace-nowrap">
                          {urgMostrada === 'Urgente' && (
                            <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                              <span>Urgente</span>
                            </span>
                          )}
                          {urgMostrada === 'Preferente' && (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                              <span>Preferente</span>
                            </span>
                          )}
                          {urgMostrada === 'Regular' && (
                            <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                              <span>Regular</span>
                            </span>
                          )}
                          {!urgMostrada && (
                            <span className="text-slate-400">Sin clasificar</span>
                          )}
                        </td>

                        <td className="py-2.5 px-2 align-top text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {res ? `${(res.confianza * 100).toFixed(0)}%` : '—'}
                        </td>

                        <td className="py-2.5 px-2.5 align-top whitespace-nowrap">
                          {aud && aud.estado !== 'pendiente' ? (
                            <span
                              title={`Validado por ${aud.revisor} (${aud.estado})`}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800 text-[10px] leading-tight"
                            >
                              <UserCheck className="w-3 h-3 text-emerald-700 shrink-0" aria-hidden="true" />
                              <span>Validado por revisor</span>
                            </span>
                          ) : res?.revision_humana ? (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                              <span>Revisión</span>
                            </span>
                          ) : res ? (
                            <span className="text-slate-500">Automática</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIdSeleccionado(item.input.derivacion_id);
                            }}
                            aria-label={`Inspeccionar ${item.input.derivacion_id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100 rounded-md transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Ver</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Panel lateral de auditoría e inspección */}
        {derivacionActiva && (
          <div className="xl:col-span-5">
            <InspeccionDerivacionPanel
              derivacion={derivacionActiva}
              onCerrar={() => setIdSeleccionado(null)}
              onRegistrarDecisionHumana={onRegistrarDecisionHumana}
            />
          </div>
        )}
      </div>
    </div>
  );
};
