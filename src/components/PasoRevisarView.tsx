import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  DerivacionProcesada,
  ESPECIALIDADES_CERRADAS,
  Especialidad,
  NIVELES_URGENCIA,
  NivelUrgencia,
  RegistroAuditoriaHumana,
} from '../types/triage';

type FiltroRevision = 'pendientes' | 'todos' | 'aprobados';

interface PasoRevisarViewProps {
  derivaciones: DerivacionProcesada[];
  revisorNombre: string;
  onRegistrarDecisionHumana: (
    derivacionId: string,
    auditoria: RegistroAuditoriaHumana
  ) => void;
  onContinuar: () => void;
}

export const PasoRevisarView: React.FC<PasoRevisarViewProps> = ({
  derivaciones,
  revisorNombre,
  onRegistrarDecisionHumana,
  onContinuar,
}) => {
  const [filtro, setFiltro] = useState<FiltroRevision>('pendientes');
  const [idSeleccionado, setIdSeleccionado] = useState<string | null>(null);
  const [modoCorreccion, setModoCorreccion] = useState(false);
  const [especialidadEdit, setEspecialidadEdit] = useState<Especialidad>('Otra');
  const [urgenciaEdit, setUrgenciaEdit] = useState<NivelUrgencia>('Preferente');
  const [nota, setNota] = useState('');

  const contadores = useMemo(() => {
    let pendientes = 0;
    let aprobados = 0;
    for (const d of derivaciones) {
      const resuelta = Boolean(d.auditoriaHumana && d.auditoriaHumana.estado !== 'pendiente');
      if (resuelta) {
        aprobados++;
      } else if (d.resultadoFinal?.revision_humana) {
        pendientes++;
      }
    }
    return { pendientes, todos: derivaciones.length, aprobados };
  }, [derivaciones]);

  const filasFiltradas = useMemo(() => {
    return derivaciones.filter((d) => {
      const resuelta = Boolean(d.auditoriaHumana && d.auditoriaHumana.estado !== 'pendiente');
      if (filtro === 'pendientes') {
        return Boolean(d.resultadoFinal?.revision_humana && !resuelta);
      }
      if (filtro === 'aprobados') {
        return resuelta;
      }
      return true;
    });
  }, [derivaciones, filtro]);

  // Seleccionar automáticamente la primera fila visible al cambiar filtro o lista
  useEffect(() => {
    if (filasFiltradas.length === 0) {
      setIdSeleccionado(null);
      return;
    }
    const existe = filasFiltradas.some((d) => d.input.derivacion_id === idSeleccionado);
    if (!existe) {
      setIdSeleccionado(filasFiltradas[0].input.derivacion_id);
    }
  }, [filasFiltradas, idSeleccionado]);

  const activa = useMemo(
    () => derivaciones.find((d) => d.input.derivacion_id === idSeleccionado) ?? null,
    [derivaciones, idSeleccionado]
  );

  useEffect(() => {
    setModoCorreccion(false);
    if (!activa) return;
    setEspecialidadEdit(
      activa.auditoriaHumana?.especialidadFinal ?? activa.resultadoFinal?.especialidad ?? 'Otra'
    );
    setUrgenciaEdit(
      activa.auditoriaHumana?.urgenciaFinal ?? activa.resultadoFinal?.urgencia ?? 'Preferente'
    );
    setNota(activa.auditoriaHumana?.notaClinica ?? '');
  }, [activa]);

  const handleAprobar = () => {
    if (!activa?.resultadoFinal) return;
    onRegistrarDecisionHumana(activa.input.derivacion_id, {
      estado: 'aprobada',
      especialidadFinal: activa.auditoriaHumana?.especialidadFinal ?? activa.resultadoFinal.especialidad,
      urgenciaFinal: activa.auditoriaHumana?.urgenciaFinal ?? activa.resultadoFinal.urgencia,
      revisor: revisorNombre,
      notaClinica: nota.trim() || undefined,
      timestamp: new Date().toLocaleString('es-CL'),
    });
    setModoCorreccion(false);
  };

  const handleGuardarCorreccion = () => {
    if (!activa) return;
    onRegistrarDecisionHumana(activa.input.derivacion_id, {
      estado: 'editada',
      especialidadFinal: especialidadEdit,
      urgenciaFinal: urgenciaEdit,
      revisor: revisorNombre,
      notaClinica: nota.trim() || undefined,
      timestamp: new Date().toLocaleString('es-CL'),
    });
    setModoCorreccion(false);
  };

  return (
    <section className="space-y-6">
      {/* Cabecera simple + filtro secundario discreto */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Revisión Clínica
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Valide los casos escalados por seguridad antes de descargar el archivo final.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filtrar casos de revisión"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl"
          >
            <button
              type="button"
              onClick={() => setFiltro('pendientes')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filtro === 'pendientes'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pendientes ({contadores.pendientes})
            </button>
            <button
              type="button"
              onClick={() => setFiltro('todos')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filtro === 'todos'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({contadores.todos})
            </button>
            <button
              type="button"
              onClick={() => setFiltro('aprobados')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filtro === 'aprobados'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Aprobados ({contadores.aprobados})
            </button>
          </div>

          <button
            type="button"
            onClick={onContinuar}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Continuar a Resultados</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Grilla limpia: tabla de 4 columnas + panel lateral sencillo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
          {filasFiltradas.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-900">
                {filtro === 'pendientes'
                  ? 'No quedan casos pendientes de revisión humana'
                  : 'No hay derivaciones en esta vista'}
              </p>
              <p className="text-xs text-slate-500">
                {filtro === 'pendientes'
                  ? 'Puede avanzar directamente a exportar los resultados o revisar la lista completa.'
                  : 'Cambie el filtro superior para ver otros registros.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                  <tr className="text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4 w-24">ID</th>
                    <th className="py-3 px-3">Síntesis Clínica Anonimizada</th>
                    <th className="py-3 px-3 whitespace-nowrap">Especialidad y Urgencia</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filasFiltradas.map((item) => {
                    const res = item.resultadoFinal;
                    const aud = item.auditoriaHumana;
                    const resuelta = Boolean(aud && aud.estado !== 'pendiente');
                    const esp = aud?.especialidadFinal ?? res?.especialidad ?? 'Otra';
                    const urg = aud?.urgenciaFinal ?? res?.urgencia ?? 'Preferente';
                    const seleccionada = item.input.derivacion_id === idSeleccionado;

                    return (
                      <tr
                        key={item.input.derivacion_id}
                        onClick={() => setIdSeleccionado(item.input.derivacion_id)}
                        className={`cursor-pointer transition-colors ${
                          seleccionada ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3.5 px-4 align-top font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {item.input.derivacion_id}
                        </td>
                        <td className="py-3.5 px-3 align-top text-slate-600 max-w-[280px]">
                          <p className="line-clamp-2 leading-relaxed">
                            {res?.explicacion || item.etapaA_pii.textoAnonimizado}
                          </p>
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <div className="font-medium text-slate-900">{esp}</div>
                          <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold">
                            {urg === 'Urgente' && (
                              <>
                                <AlertTriangle className="w-3 h-3 text-red-600" aria-hidden="true" />
                                <span className="text-red-700">Urgente</span>
                              </>
                            )}
                            {urg === 'Preferente' && (
                              <>
                                <Clock className="w-3 h-3 text-amber-600" aria-hidden="true" />
                                <span className="text-amber-700">Preferente</span>
                              </>
                            )}
                            {urg === 'Regular' && (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-teal-700" aria-hidden="true" />
                                <span className="text-teal-800">Regular</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          {resuelta ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800 text-[11px]">
                              <UserCheck className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              <span>Validado por revisor</span>
                            </span>
                          ) : res?.revision_humana ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 font-medium text-amber-800 text-[11px]">
                              <ShieldAlert className="w-3 h-3 text-amber-600" aria-hidden="true" />
                              <span>Por revisar</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Automática</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Panel lateral sencillo */}
        <aside className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-5">
          {activa && activa.resultadoFinal ? (
            <>
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-900">
                    {activa.input.derivacion_id}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Edad: {activa.input.edad_rango} · {activa.etapaA_pii.totalBloqueados} PII anonimizados
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Conf. {(activa.resultadoFinal.confianza * 100).toFixed(0)}%
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Texto anonimizado
                </p>
                <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-200/70 rounded-xl p-3.5">
                  {activa.etapaA_pii.textoAnonimizado}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Síntesis clínica
                </p>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {activa.resultadoFinal.explicacion}
                </p>
                {activa.resultadoFinal.motivo_revision && (
                  <p className="text-[11px] text-amber-800 bg-amber-50/80 border border-amber-200/70 rounded-lg px-3 py-2 mt-2">
                    {activa.resultadoFinal.motivo_revision}
                  </p>
                )}
              </div>

              {modoCorreccion ? (
                <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="edit-esp-simple"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Especialidad
                      </label>
                      <select
                        id="edit-esp-simple"
                        value={especialidadEdit}
                        onChange={(e) => setEspecialidadEdit(e.target.value as Especialidad)}
                        className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {ESPECIALIDADES_CERRADAS.map((esp) => (
                          <option key={esp} value={esp}>
                            {esp}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="edit-urg-simple"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Urgencia
                      </label>
                      <select
                        id="edit-urg-simple"
                        value={urgenciaEdit}
                        onChange={(e) => setUrgenciaEdit(e.target.value as NivelUrgencia)}
                        className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {NIVELES_URGENCIA.map((urg) => (
                          <option key={urg} value={urg}>
                            {urg}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Observación breve (opcional)"
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setModoCorreccion(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleGuardarCorreccion}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                    >
                      Guardar corrección
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleAprobar}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Aprobar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoCorreccion(true)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" aria-hidden="true" />
                    <span>Corregir</span>
                  </button>
                </div>
              )}

              {activa.auditoriaHumana && activa.auditoriaHumana.estado !== 'pendiente' && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-900">
                  <span className="font-semibold">Validado por revisor:</span>{' '}
                  {activa.auditoriaHumana.especialidadFinal} ·{' '}
                  {activa.auditoriaHumana.urgenciaFinal} ({activa.auditoriaHumana.revisor})
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400">
              Seleccione un caso de la lista para revisar y validar.
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
