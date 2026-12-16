import React, { useMemo, useState } from 'react';
import { LogOut } from 'lucide-react';
import {
  BENCHMARK_40_DERIVACIONES,
  BENCHMARK_40_ETIQUETAS,
  DEMO_DERIVACIONES_15,
  GUIA_URGENCIA_DEFAULT,
} from './data/clinicalDatasets';
import {
  DerivacionInput,
  DerivacionProcesada,
  EtiquetaReferencia,
  RegistroAuditoriaHumana,
  ResultadoCriterioAceptacion,
} from './types/triage';
import {
  generarFormatoSalidaCSV,
  parsearDerivacionesCSV,
  parsearEtiquetasCSV,
} from './utils/csvManager';
import {
  ejecutarCriterioCA1,
  ejecutarCriterioCA2,
  ejecutarCriterioCA3,
  ejecutarCriterioCA4,
  ejecutarCriterioCA5,
  ejecutarTodosLosCriterios,
  evaluarBenchmark,
} from './utils/evaluationEngine';
import {
  prepararDerivacionesEtapaA,
  procesarLoteDerivaciones,
} from './utils/triageClient';
import { ModalGuiaUrgencia } from './components/ModalGuiaUrgencia';
import { AuthSession, WelcomeLoginScreen } from './components/WelcomeLoginScreen';
import { PasoWorkflow, StepperNav } from './components/StepperNav';
import { PasoCargarView } from './components/PasoCargarView';
import { PasoClasificarView } from './components/PasoClasificarView';
import { PasoRevisarView } from './components/PasoRevisarView';
import { PasoExportarView } from './components/PasoExportarView';

const STORAGE_AUDITORIA_KEY = 'triageai_auditoria_humana_v1';
const STORAGE_SESSION_KEY = 'triageai_session_v1';

function cargarSesionGuardada(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      parsed &&
      (parsed.role === 'tester' || parsed.role === 'admin') &&
      typeof parsed.username === 'string'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function cargarAuditoriasGuardadas(): Record<string, RegistroAuditoriaHumana> {
  try {
    const raw = localStorage.getItem(STORAGE_AUDITORIA_KEY);
    return raw ? (JSON.parse(raw) as Record<string, RegistroAuditoriaHumana>) : {};
  } catch {
    return {};
  }
}

/**
 * Construye un lote de demostración de 120 derivaciones (`DER-001` a `DER-120`)
 * reutilizando los 40 casos clínicos de referencia para probar lotes de 24 bloques de 5.
 */
function generarDatasetDemo120(): DerivacionInput[] {
  const resultado: DerivacionInput[] = [];
  for (let i = 0; i < 120; i++) {
    const base = BENCHMARK_40_DERIVACIONES[i % BENCHMARK_40_DERIVACIONES.length];
    const id = `DER-${String(i + 1).padStart(3, '0')}`;
    resultado.push({
      derivacion_id: id,
      texto: base.texto,
      edad_rango: base.edad_rango,
    });
  }
  return resultado;
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => cargarSesionGuardada());
  const [pasoActivo, setPasoActivo] = useState<PasoWorkflow>(1);
  const [pasoMaximo, setPasoMaximo] = useState<PasoWorkflow>(4);
  const [guiaUrgencia, setGuiaUrgencia] = useState<string>(GUIA_URGENCIA_DEFAULT);
  const [modalGuiaAbierto, setModalGuiaAbierto] = useState(false);
  const [simularFallaIA, setSimularFallaIA] = useState(false);
  const [yaClasificadoPorLote, setYaClasificadoPorLote] = useState(false);

  const [archivosInfo, setArchivosInfo] = useState({
    derivacionesNombre: 'demo_integrado_15_casos.csv',
    etiquetasNombre: 'etiquetas_benchmark_40.csv',
    guiaNombre: 'guia_urgencia_aps.md',
  });

  const [derivacionesBandeja, setDerivacionesBandeja] = useState<DerivacionProcesada[]>(() => {
    const guardadas = cargarAuditoriasGuardadas();
    return prepararDerivacionesEtapaA(
      DEMO_DERIVACIONES_15,
      true,
      GUIA_URGENCIA_DEFAULT
    ).map((d) =>
      guardadas[d.input.derivacion_id]
        ? { ...d, auditoriaHumana: guardadas[d.input.derivacion_id] }
        : d
    );
  });

  const [loteBenchmark40, setLoteBenchmark40] = useState<DerivacionProcesada[]>(() =>
    prepararDerivacionesEtapaA(
      BENCHMARK_40_DERIVACIONES,
      true,
      GUIA_URGENCIA_DEFAULT
    )
  );

  const [etiquetasReferencia, setEtiquetasReferencia] = useState<EtiquetaReferencia[]>(
    BENCHMARK_40_ETIQUETAS
  );

  const [modoFuenteEvaluacion, setModoFuenteEvaluacion] = useState<
    'lote_activo' | 'benchmark_40'
  >('benchmark_40');

  const [procesando, setProcesando] = useState(false);
  const [progresoLote, setProgresoLote] = useState<{
    completadas: number;
    total: number;
  } | null>(null);
  const [alertaExportacion, setAlertaExportacion] = useState<string | null>(null);

  const [resultadosCA, setResultadosCA] = useState<
    Record<'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5', ResultadoCriterioAceptacion | null>
  >(() => {
    const iniciales = ejecutarTodosLosCriterios(
      prepararDerivacionesEtapaA(
        BENCHMARK_40_DERIVACIONES,
        true,
        GUIA_URGENCIA_DEFAULT
      ),
      BENCHMARK_40_ETIQUETAS,
      GUIA_URGENCIA_DEFAULT
    );
    return {
      CA1: iniciales[0],
      CA2: iniciales[1],
      CA3: iniciales[2],
      CA4: iniciales[3],
      CA5: iniciales[4],
    };
  });

  const handleLoginSuccess = (nuevaSesion: AuthSession) => {
    try {
      sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(nuevaSesion));
    } catch {
      // Ignorar errores de sessionStorage
    }
    setSession(nuevaSesion);
    setPasoActivo(1);
    setPasoMaximo(4);
  };

  const handleCerrarSesion = () => {
    try {
      sessionStorage.removeItem(STORAGE_SESSION_KEY);
    } catch {
      // Ignorar errores de sessionStorage
    }
    setSession(null);
    setModalGuiaAbierto(false);
  };

  const registrarDecisionHumana = (
    derivacionId: string,
    auditoria: RegistroAuditoriaHumana
  ) => {
    setDerivacionesBandeja((prev) =>
      prev.map((item) =>
        item.input.derivacion_id === derivacionId
          ? { ...item, auditoriaHumana: auditoria }
          : item
      )
    );
    try {
      const actual = cargarAuditoriasGuardadas();
      actual[derivacionId] = auditoria;
      localStorage.setItem(STORAGE_AUDITORIA_KEY, JSON.stringify(actual));
    } catch {
      // Ignorar errores de cuota localStorage
    }
  };

  const ejecutarProcesamientoLote = async () => {
    if (derivacionesBandeja.length === 0 || procesando) return;
    setProcesando(true);
    setAlertaExportacion(null);
    setProgresoLote({ completadas: 0, total: derivacionesBandeja.length });

    try {
      const actualizadas = await procesarLoteDerivaciones(derivacionesBandeja, {
        simularFallaIA,
        guiaUrgencia,
        onProgreso: (completadas, total) => {
          setProgresoLote({ completadas, total });
        },
      });

      setDerivacionesBandeja(actualizadas);
      setYaClasificadoPorLote(true);

      if (actualizadas.length === 40) {
        setLoteBenchmark40(actualizadas);
      }
    } finally {
      setProcesando(false);
      setProgresoLote(null);
    }
  };

  const ejecutarBenchmark40EnVivo = async () => {
    if (procesando) return;
    setProcesando(true);
    setModoFuenteEvaluacion('benchmark_40');
    try {
      const base40 = prepararDerivacionesEtapaA(
        BENCHMARK_40_DERIVACIONES,
        false,
        guiaUrgencia
      );
      const procesadas40 = await procesarLoteDerivaciones(base40, {
        simularFallaIA,
        guiaUrgencia,
      });
      setLoteBenchmark40(procesadas40);
    } finally {
      setProcesando(false);
    }
  };

  const handleCargarDemo120 = () => {
    const guardadas = cargarAuditoriasGuardadas();
    const demo120 = generarDatasetDemo120();
    const nuevas = prepararDerivacionesEtapaA(demo120, true, guiaUrgencia).map((d) =>
      guardadas[d.input.derivacion_id]
        ? { ...d, auditoriaHumana: guardadas[d.input.derivacion_id] }
        : d
    );
    setDerivacionesBandeja(nuevas);
    setYaClasificadoPorLote(false);
    setAlertaExportacion(null);
    setArchivosInfo((prev) => ({
      ...prev,
      derivacionesNombre: 'demo_clinico_120_casos.csv',
    }));
  };

  const handleSubirDerivacionesCSV = async (file: File) => {
    const texto = await file.text();
    const { derivaciones } = parsearDerivacionesCSV(texto);
    if (derivaciones.length > 0) {
      const preparadas = prepararDerivacionesEtapaA(derivaciones, true, guiaUrgencia);
      setDerivacionesBandeja(preparadas);
      setYaClasificadoPorLote(false);
      setAlertaExportacion(null);
      setModoFuenteEvaluacion('lote_activo');
      setArchivosInfo((prev) => ({ ...prev, derivacionesNombre: file.name }));
    }
  };

  const handleSubirEtiquetasCSV = async (file: File) => {
    const texto = await file.text();
    const { etiquetas } = parsearEtiquetasCSV(texto);
    if (etiquetas.length > 0) {
      setEtiquetasReferencia(etiquetas);
      setModoFuenteEvaluacion('lote_activo');
      setArchivosInfo((prev) => ({ ...prev, etiquetasNombre: file.name }));
    }
  };

  const handleSubirGuiaMD = async (file: File) => {
    const texto = await file.text();
    if (texto.trim()) {
      setGuiaUrgencia(texto);
      setArchivosInfo((prev) => ({ ...prev, guiaNombre: file.name }));
    }
  };

  const handleExportarCSV = () => {
    const { csvConBom, filasExportadas, fugasDetectadas } =
      generarFormatoSalidaCSV(derivacionesBandeja);

    if (fugasDetectadas > 0) {
      setAlertaExportacion(
        `Exportación bloqueada: se detectaron ${fugasDetectadas} posibles datos personales.`
      );
      return;
    }

    const blob = new Blob([csvConBom], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'salida.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setAlertaExportacion(
      `salida.csv descargado (${filasExportadas} filas · UTF-8 BOM · 0 fugas PII).`
    );
  };

  const fuenteDatosEvaluacion =
    modoFuenteEvaluacion === 'benchmark_40' ? loteBenchmark40 : derivacionesBandeja;

  const resumenBenchmark = useMemo(
    () => evaluarBenchmark(fuenteDatosEvaluacion, etiquetasReferencia, guiaUrgencia),
    [fuenteDatosEvaluacion, etiquetasReferencia, guiaUrgencia]
  );

  const resumenBandeja = useMemo(() => {
    let totalPii = 0;
    let urgentes = 0;
    let revisionHumana = 0;
    let enRespaldo = 0;
    for (const d of derivacionesBandeja) {
      totalPii += d.etapaA_pii.totalBloqueados;
      if (d.resultadoFinal?.urgencia === 'Urgente') urgentes++;
      if (d.resultadoFinal?.revision_humana) revisionHumana++;
      if (d.resultadoFinal?.modo_respaldo) enRespaldo++;
    }
    return {
      totalPii,
      urgentes,
      revisionHumana,
      enRespaldo,
    };
  }, [derivacionesBandeja]);

  const handleEjecutarIndividualCA = (id: 'CA1' | 'CA2' | 'CA3' | 'CA4' | 'CA5') => {
    const datasetPrueba =
      fuenteDatosEvaluacion.length > 0 ? fuenteDatosEvaluacion : derivacionesBandeja;
    let res: ResultadoCriterioAceptacion;
    if (id === 'CA1') {
      res = ejecutarCriterioCA1(datasetPrueba, etiquetasReferencia);
    } else if (id === 'CA2') {
      res = ejecutarCriterioCA2(datasetPrueba);
    } else if (id === 'CA3') {
      res = ejecutarCriterioCA3(datasetPrueba);
    } else if (id === 'CA4') {
      res = ejecutarCriterioCA4(datasetPrueba);
    } else {
      res = ejecutarCriterioCA5(datasetPrueba, etiquetasReferencia, guiaUrgencia);
    }
    setResultadosCA((prev) => ({ ...prev, [id]: res }));
  };

  const handleEjecutarTodosCA = () => {
    const datasetPrueba =
      fuenteDatosEvaluacion.length > 0 ? fuenteDatosEvaluacion : derivacionesBandeja;
    const todos = ejecutarTodosLosCriterios(
      datasetPrueba,
      etiquetasReferencia,
      guiaUrgencia
    );
    setResultadosCA({
      CA1: todos[0],
      CA2: todos[1],
      CA3: todos[2],
      CA4: todos[3],
      CA5: todos[4],
    });
  };

  if (!session) {
    return <WelcomeLoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const esTester = session.role === 'tester';
  const etiquetaRol = esTester ? 'Operador · Tester' : 'Admin · ABG';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header ultra limpio */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPasoActivo(1)}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
          >
            TriageAI
          </button>

          <div className="flex items-center gap-4 shrink-0">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
              {etiquetaRol}
            </span>
            <button
              type="button"
              onClick={handleCerrarSesion}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Flujo guiado de 4 pasos */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <StepperNav
          pasoActivo={pasoActivo}
          onCambiarPaso={setPasoActivo}
          pasoMaximoDesbloqueado={pasoMaximo}
        />

        {pasoActivo === 1 && (
          <PasoCargarView
            cantidadDerivaciones={derivacionesBandeja.length}
            totalPiiAnonimizados={resumenBandeja.totalPii}
            archivosInfo={archivosInfo}
            esTester={esTester}
            onSubirDerivaciones={handleSubirDerivacionesCSV}
            onSubirEtiquetas={handleSubirEtiquetasCSV}
            onSubirGuia={handleSubirGuiaMD}
            onCargarDemo120={handleCargarDemo120}
            onVerGuia={() => setModalGuiaAbierto(true)}
            onContinuar={() => setPasoActivo(2)}
          />
        )}

        {pasoActivo === 2 && (
          <PasoClasificarView
            totalDerivaciones={derivacionesBandeja.length}
            procesadasCount={derivacionesBandeja.length}
            urgentesCount={resumenBandeja.urgentes}
            revisionHumanaCount={resumenBandeja.revisionHumana}
            procesando={procesando}
            progresoLote={progresoLote}
            simularFallaIA={simularFallaIA}
            onToggleSimularFallaIA={setSimularFallaIA}
            onIniciarClasificacion={ejecutarProcesamientoLote}
            onContinuar={() => setPasoActivo(3)}
            yaClasificadoPorLote={yaClasificadoPorLote}
            enRespaldoCount={resumenBandeja.enRespaldo}
          />
        )}

        {pasoActivo === 3 && (
          <PasoRevisarView
            derivaciones={derivacionesBandeja}
            revisorNombre={esTester ? 'Operador · Tester' : 'ABG · Admin'}
            onRegistrarDecisionHumana={registrarDecisionHumana}
            onContinuar={() => setPasoActivo(4)}
          />
        )}

        {pasoActivo === 4 && (
          <PasoExportarView
            resumen={resumenBenchmark}
            totalDerivaciones={derivacionesBandeja.length}
            modoFuenteEvaluacion={modoFuenteEvaluacion}
            onCambiarFuenteEvaluacion={setModoFuenteEvaluacion}
            onEjecutarBenchmark40EnVivo={ejecutarBenchmark40EnVivo}
            procesandoBenchmark={procesando}
            resultadosCA={resultadosCA}
            onEjecutarIndividualCA={handleEjecutarIndividualCA}
            onEjecutarTodosCA={handleEjecutarTodosCA}
            onDescargarCSV={handleExportarCSV}
            alertaExportacion={alertaExportacion}
          />
        )}
      </main>

      <ModalGuiaUrgencia
        abierto={modalGuiaAbierto}
        guiaTexto={guiaUrgencia}
        nombreGuia={archivosInfo.guiaNombre}
        soloLectura={esTester}
        onGuardar={(nuevoTexto, nuevoNombre) => {
          if (esTester) return;
          setGuiaUrgencia(nuevoTexto);
          setArchivosInfo((prev) => ({ ...prev, guiaNombre: nuevoNombre }));
        }}
        onCerrar={() => setModalGuiaAbierto(false)}
      />
    </div>
  );
}

export default App;
