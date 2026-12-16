import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  CheckCircle2,
  Edit3,
  Eye,
  AlertTriangle,
  Clock,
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
import { contarPalabras } from '../utils/triagePipeline';

interface InspeccionDerivacionPanelProps {
  derivacion: DerivacionProcesada;
  onCerrar: () => void;
  onRegistrarDecisionHumana: (
    derivacionId: string,
    auditoria: RegistroAuditoriaHumana
  ) => void;
}

export const InspeccionDerivacionPanel: React.FC<InspeccionDerivacionPanelProps> = ({
  derivacion,
  onCerrar,
  onRegistrarDecisionHumana,
}) => {
  const resultado = derivacion.resultadoFinal;
  const auditoriaActual = derivacion.auditoriaHumana;

  const [modoEdicion, setModoEdicion] = useState(false);
  const [especialidadEdit, setEspecialidadEdit] = useState<Especialidad>(
    auditoriaActual?.especialidadFinal || resultado?.especialidad || 'Otra'
  );
  const [urgenciaEdit, setUrgenciaEdit] = useState<NivelUrgencia>(
    auditoriaActual?.urgenciaFinal || resultado?.urgencia || 'Preferente'
  );
  const [revisorNombre, setRevisorNombre] = useState<string>(
    auditoriaActual?.revisor || 'Dra. M. Contralora APS'
  );
  const [notaClinica, setNotaClinica] = useState<string>(
    auditoriaActual?.notaClinica || ''
  );

  useEffect(() => {
    setModoEdicion(false);
    setEspecialidadEdit(
      derivacion.auditoriaHumana?.especialidadFinal ||
        derivacion.resultadoFinal?.especialidad ||
        'Otra'
    );
    setUrgenciaEdit(
      derivacion.auditoriaHumana?.urgenciaFinal ||
        derivacion.resultadoFinal?.urgencia ||
        'Preferente'
    );
    setNotaClinica(derivacion.auditoriaHumana?.notaClinica || '');
  }, [derivacion]);

  const conteoPalabrasExplicacion = resultado
    ? contarPalabras(resultado.explicacion)
    : 0;

  const guardarDecision = (
    estado: 'aprobada' | 'editada' | 'revisada',
    esp: Especialidad,
    urg: NivelUrgencia
  ) => {
    onRegistrarDecisionHumana(derivacion.input.derivacion_id, {
      estado,
      especialidadFinal: esp,
      urgenciaFinal: urg,
      revisor: revisorNombre.trim() || 'Médico Revisor APS',
      notaClinica: notaClinica.trim() || undefined,
      timestamp: new Date().toLocaleString('es-CL'),
    });
    setModoEdicion(false);
  };

  // Resalta visualmente los marcadores [RUT_OCULTO], [TELEFONO_OCULTO], [EMAIL_OCULTO], [NOMBRE_OCULTO]
  const renderTextoAnonimizadoConMarcas = (texto: string) => {
    const partes = texto.split(/(\[(?:RUT|TELEFONO|EMAIL|NOMBRE)_OCULTO\])/g);
    return partes.map((parte, idx) => {
      if (/^\[(?:RUT|TELEFONO|EMAIL|NOMBRE)_OCULTO\]$/.test(parte)) {
        return (
          <mark
            key={idx}
            className="bg-sky-100 text-sky-900 font-mono text-xs px-1 py-0.5 rounded font-medium"
          >
            {parte}
          </mark>
        );
      }
      return <React.Fragment key={idx}>{parte}</React.Fragment>;
    });
  };

  return (
    <aside
      aria-label={`Inspección clínica de derivación ${derivacion.input.derivacion_id}`}
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col gap-6"
    >
      {/* Cabecera de inspección */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span className="font-semibold text-slate-900 text-sm">
              {derivacion.input.derivacion_id}
            </span>
            <span aria-hidden="true">·</span>
            <span>Edad: {derivacion.input.edad_rango} años</span>
            <span aria-hidden="true">·</span>
            <span>
              {derivacion.etapaA_pii.totalBloqueados} PII neutralizados
            </span>
          </div>
          <h3 className="text-base font-semibold text-slate-900 mt-1">
            Auditoría Clínica y Protección de Datos
          </h3>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar panel de inspección"
          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Etapa A: Comparación Texto Original vs Texto Anonimizado */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-slate-800">
            Etapa A · Auditoría de Anonimización PII (Regla R4)
          </h4>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            RUT: {derivacion.etapaA_pii.conteoPorTipo.rut} · Tel:{' '}
            {derivacion.etapaA_pii.conteoPorTipo.telefono} · Email:{' '}
            {derivacion.etapaA_pii.conteoPorTipo.email} · Nombre:{' '}
            {derivacion.etapaA_pii.conteoPorTipo.nombre}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200/80">
            <div className="flex items-center justify-between text-xs text-amber-900 font-medium mb-1.5">
              <span>Texto Original (Retenido solo en memoria local)</span>
              <span className="text-amber-700">No enviado a IA</span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">
              {derivacion.input.texto}
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between text-xs text-teal-800 font-medium mb-1.5">
              <span>Texto Anonimizado (Entrada segura a Pipeline y Salida)</span>
              <span>0 fugas PII</span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">
              {renderTextoAnonimizadoConMarcas(
                derivacion.etapaA_pii.textoAnonimizado
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Propuesta del Asistente / Fallback */}
      {resultado ? (
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-800">
              Propuesta del Sistema ({resultado.modo_respaldo ? 'Respaldo Regla Simple · R6' : 'Gemini 2.5 Flash · JSON'})
            </h4>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              Confianza: {(resultado.confianza * 100).toFixed(0)}% ({resultado.confianza.toFixed(2)})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Especialidad sugerida</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                {resultado.especialidad}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Prioridad clínica</div>
              <div className="flex items-center gap-1.5 text-sm font-semibold mt-0.5">
                {resultado.urgencia === 'Urgente' && (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span className="text-red-700">Urgente</span>
                  </>
                )}
                {resultado.urgencia === 'Preferente' && (
                  <>
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                    <span className="text-amber-700">Preferente</span>
                  </>
                )}
                {resultado.urgencia === 'Regular' && (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <span className="text-teal-800">Regular</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Explicación con contador de palabras <= 30 */}
          <div className="p-3.5 rounded-lg bg-white border border-slate-200">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700">
                Explicación clínica auditable (CA3)
              </span>
              <span
                className={`font-mono tabular-nums font-medium ${
                  conteoPalabrasExplicacion <= 30
                    ? 'text-teal-700'
                    : 'text-red-600'
                }`}
              >
                {conteoPalabrasExplicacion} / 30 palabras
              </span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed">
              {resultado.explicacion}
            </p>
          </div>

          {/* Alerta de Revisión Humana / Regla R3 */}
          {resultado.revision_humana && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Revisión Médica Humana Requerida (Regla R3)</span>
              </div>
              <p className="text-amber-900 leading-relaxed">
                {resultado.motivo_revision ||
                  'Derivación escalada a médico contralor por señal de alarma o umbral de seguridad.'}
              </p>
              {derivacion.etapaC_seguridad?.urgenciaElevadaPorR3 && (
                <p className="font-medium text-red-800 pt-1">
                  Protección Anti-Subtriaje aplicada: prioridad elevada desde{' '}
                  {derivacion.etapaC_seguridad.urgenciaOriginalPreR3} a{' '}
                  {resultado.urgencia}.
                </p>
              )}
            </div>
          )}

          {derivacion.errorApiMensaje && (
            <div className="p-3 rounded-lg bg-slate-100 border border-slate-300 text-xs text-slate-800 space-y-1">
              <div className="font-semibold text-slate-900">
                Detalle técnico de respaldo (Fallback R6)
              </div>
              <p className="font-mono text-[11px] text-slate-700 break-words leading-relaxed">
                {derivacion.errorApiMensaje}
              </p>
            </div>
          )}

          {/* Gobernanza y Decisión Humana (Regla R7) */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h4 className="text-xs font-semibold text-slate-800">
              Decisión Clínica de Gestora / Médico Contralor (Regla R7)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="input-revisor-clinico"
                  className="block text-xs text-slate-600 mb-1"
                >
                  Profesional revisor
                </label>
                <input
                  id="input-revisor-clinico"
                  type="text"
                  value={revisorNombre}
                  onChange={(e) => setRevisorNombre(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div>
                <label
                  htmlFor="input-nota-auditoria"
                  className="block text-xs text-slate-600 mb-1"
                >
                  Observación de auditoría (opcional)
                </label>
                <input
                  id="input-nota-auditoria"
                  type="text"
                  placeholder="Ej. Se confirma prioridad para policlínico..."
                  value={notaClinica}
                  onChange={(e) => setNotaClinica(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            {modoEdicion && (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="select-editar-especialidad"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Especialidad validada
                    </label>
                    <select
                      id="select-editar-especialidad"
                      value={especialidadEdit}
                      onChange={(e) =>
                        setEspecialidadEdit(e.target.value as Especialidad)
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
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
                      htmlFor="select-editar-urgencia"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Urgencia validada
                    </label>
                    <select
                      id="select-editar-urgencia"
                      value={urgenciaEdit}
                      onChange={(e) =>
                        setUrgenciaEdit(e.target.value as NivelUrgencia)
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      {NIVELES_URGENCIA.map((urg) => (
                        <option key={urg} value={urg}>
                          {urg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModoEdicion(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      guardarDecision('editada', especialidadEdit, urgenciaEdit)
                    }
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Guardar cambio clínico
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  guardarDecision(
                    'aprobada',
                    resultado.especialidad,
                    resultado.urgencia
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Aprobar propuesta</span>
              </button>

              <button
                type="button"
                onClick={() => setModoEdicion((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar especialidad/urgencia</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  guardarDecision(
                    'revisada',
                    auditoriaActual?.especialidadFinal || resultado.especialidad,
                    auditoriaActual?.urgenciaFinal || resultado.urgencia
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Marcar revisado</span>
              </button>
            </div>

            {auditoriaActual && (
              <div className="p-3 rounded-lg bg-teal-50/70 border border-teal-200 text-xs text-teal-950 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-teal-900">
                  <UserCheck className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  <span>
                    Registro de Auditoría ({auditoriaActual.estado.toUpperCase()})
                  </span>
                </div>
                <p>
                  Decisión final: <strong>{auditoriaActual.especialidadFinal}</strong> ·{' '}
                  <strong>{auditoriaActual.urgenciaFinal}</strong>
                </p>
                <p className="text-teal-800 font-mono tabular-nums">
                  {auditoriaActual.revisor} · {auditoriaActual.timestamp}
                </p>
                {auditoriaActual.notaClinica && (
                  <p className="text-slate-700 italic">
                    “{auditoriaActual.notaClinica}”
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
          Esta derivación ya completó la Etapa A (Anonimización PII local). Pulse{' '}
          <strong>Procesar Lote</strong> para ejecutar la clasificación clínica.
        </div>
      )}
    </aside>
  );
};
