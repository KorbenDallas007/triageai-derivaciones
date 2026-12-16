import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anonimizarTextoPII,
  aplicarReglaSeguridadClinica,
  auditarFugasPII,
  clasificarConReglaSimple,
  contarPalabras,
  verificaCitaDatoClinico,
} from './triagePipeline';
import {
  generarFormatoSalidaCSV,
  parsearDerivacionesCSV,
} from './csvManager';
import { ejecutarTodosLosCriterios } from './evaluationEngine';
import { prepararDerivacionesEtapaA } from './triageClient';
import {
  BENCHMARK_40_DERIVACIONES,
  BENCHMARK_40_ETIQUETAS,
  GUIA_URGENCIA_DEFAULT,
} from '../data/clinicalDatasets';

test('Etapa A (R4): anonimiza RUTs, teléfonos, correos y nombres con títulos sin dañar signos vitales', () => {
  const texto =
    'Paciente: Sra. Carmen Gloria Muñoz Soto, RUT 12.345.678-K y RUN 18765432-9, tel +56 9 1234 5678, fijo 22 123 4567, móvil 912345678, correo carmen.munoz@salud.cl. Acompañante: Don Pedro Rojas. PA 168/98 mmHg, FC 110 lpm.';

  const res = anonimizarTextoPII(texto);

  assert.equal(auditarFugasPII(res.textoAnonimizado), 0);
  assert.ok(res.textoAnonimizado.includes('[RUT_OCULTO]'));
  assert.ok(res.textoAnonimizado.includes('[TELEFONO_OCULTO]'));
  assert.ok(res.textoAnonimizado.includes('[EMAIL_OCULTO]'));
  assert.ok(res.textoAnonimizado.includes('[NOMBRE_OCULTO]'));
  assert.ok(!res.textoAnonimizado.includes('Carmen'));
  assert.ok(!res.textoAnonimizado.includes('12.345.678-K'));
  assert.ok(!res.textoAnonimizado.includes('912345678'));
  assert.ok(!res.textoAnonimizado.includes('carmen.munoz@salud.cl'));
  // Conserva signos vitales intactos
  assert.ok(res.textoAnonimizado.includes('PA 168/98 mmHg'));
  assert.equal(res.conteoPorTipo.rut, 2);
  assert.equal(res.conteoPorTipo.telefono, 3);
  assert.equal(res.conteoPorTipo.email, 1);
  assert.equal(res.conteoPorTipo.nombre, 2);
});

test('Etapa C (R3): fuerza revisión humana y evita subtriaje Regular ante señales de alarma o baja confianza', () => {
  const textoCritico =
    'Consulta por dolor precordial opresivo irradiado a brazo izquierdo y diaforesis profusa.';
  const propuestaSubtriada = {
    especialidad: 'Cardiología' as const,
    urgencia: 'Regular' as const,
    confianza: 0.9,
    revision_humana: false,
    motivo_revision: null,
    explicacion: 'Dolor precordial reportado en consulta.',
    modo_respaldo: false,
  };

  const { clasificacionSegura, auditoriaSeguridad } = aplicarReglaSeguridadClinica(
    propuestaSubtriada,
    textoCritico,
    '60-69'
  );

  assert.equal(clasificacionSegura.urgencia, 'Urgente');
  assert.equal(clasificacionSegura.revision_humana, true);
  assert.equal(auditoriaSeguridad.urgenciaElevadaPorR3, true);

  // Caso con baja confianza < 0.75
  const propuestaDudosa = {
    especialidad: 'Dermatología' as const,
    urgencia: 'Regular' as const,
    confianza: 0.68,
    revision_humana: false,
    motivo_revision: null,
    explicacion: 'Mácula cutánea estable descrita en dorso.',
    modo_respaldo: false,
  };
  const resBajaConf = aplicarReglaSeguridadClinica(
    propuestaDudosa,
    'Mácula cutánea hipercrómica estable en dorso hace dos años sin cambios.',
    '30-39'
  );
  assert.equal(resBajaConf.clasificacionSegura.revision_humana, true);
});

test('Etapa D (R6) y CA3: fallback marca modo_respaldo=true, [RESPALDO REGLA SIMPLE], <=30 palabras y cita dato clínico', () => {
  const textoAnon =
    'Paciente: [NOMBRE_OCULTO]. Presenta hematemesis franca y melenas desde anoche con palidez marcada.';
  const res = clasificarConReglaSimple(textoAnon, '70-79', true);

  assert.equal(res.modo_respaldo, true);
  assert.equal(res.especialidad, 'Gastroenterología');
  assert.equal(res.urgencia, 'Urgente');
  assert.equal(res.revision_humana, true);
  assert.ok(res.explicacion.includes('[RESPALDO REGLA SIMPLE]'));
  assert.ok(contarPalabras(res.explicacion) <= 30);
  assert.equal(verificaCitaDatoClinico(res.explicacion, textoAnon), true);
});

test('Parser CSV soporta saltos de línea y comillas, y exportación cumple columnas exactas sin fugas PII', () => {
  const csvMultilinea = `derivacion_id,texto,edad_rango
"DER-901","Paciente: Don Mario Soto, RUT 12.345.678-9.
Consulta por dolor torácico opresivo, ""sudoración fría"" y disnea.","60-69"`;

  const parsed = parsearDerivacionesCSV(csvMultilinea);
  assert.equal(parsed.errores.length, 0);
  assert.equal(parsed.derivaciones.length, 1);
  assert.equal(parsed.derivaciones[0].derivacion_id, 'DER-901');

  const lote = prepararDerivacionesEtapaA(parsed.derivaciones, true, GUIA_URGENCIA_DEFAULT);
  const exportado = generarFormatoSalidaCSV(lote);

  const primeraLinea = exportado.csvString.split('\n')[0].trim();
  assert.equal(
    primeraLinea,
    'derivacion_id,especialidad,urgencia,explicacion,confianza'
  );
  assert.equal(exportado.fugasDetectadas, 0);
  assert.ok(exportado.csvConBom.startsWith('\uFEFF'));
  assert.ok(exportado.csvString.includes(',Revisión humana,'));
  assert.ok(!exportado.csvString.includes('Mario Soto'));
  assert.ok(!exportado.csvString.includes('12.345.678-9'));
});

test('Suite CA1 a CA5 aprueba al 100% sobre el benchmark clínico de 40 derivaciones etiquetadas', () => {
  const lote40 = prepararDerivacionesEtapaA(
    BENCHMARK_40_DERIVACIONES,
    true,
    GUIA_URGENCIA_DEFAULT
  );
  const criterios = ejecutarTodosLosCriterios(
    lote40,
    BENCHMARK_40_ETIQUETAS,
    GUIA_URGENCIA_DEFAULT
  );

  assert.equal(criterios.length, 5);
  for (const c of criterios) {
    assert.equal(
      c.aprobado,
      true,
      `El criterio ${c.id} falló: ${c.metricaClave} - ${c.evidenciaDetalle.join('; ')}`
    );
  }

  // Verificar que DER-011 ("sin ideación suicida actual") sea Preferente y no falso positivo Urgente
  const der011 = lote40.find((d) => d.input.derivacion_id === 'DER-011');
  assert.ok(der011?.resultadoFinal);
  assert.equal(der011.resultadoFinal.urgencia, 'Preferente');

  // Verificar ausencia de motivos duplicados en DER-001
  const der001 = lote40.find((d) => d.input.derivacion_id === 'DER-001');
  assert.ok(der001?.resultadoFinal?.motivo_revision);
  const segmentos = der001.resultadoFinal.motivo_revision.split(' | ');
  assert.equal(segmentos.length, new Set(segmentos).size);
});

test('Blindaje PII R4: RUT con DV inválido y nombres en texto libre (llamado/usuario/contacto)', () => {
  const texto =
    'Usuario llamado Andrés Felipe Lagos, usuario: Carolina Paz Vera, contacto: Juan Carlos Silva. RUT 11.111.111-9 y 99999999-0 (DV inválidos), tel +56 9 5555 4444.';
  const res = anonimizarTextoPII(texto);
  assert.equal(auditarFugasPII(res.textoAnonimizado), 0);
  assert.equal(res.conteoPorTipo.rut, 2);
  assert.equal(res.conteoPorTipo.telefono, 1);
  assert.ok(!res.textoAnonimizado.includes('11.111.111-9'));
  assert.ok(!res.textoAnonimizado.includes('99999999-0'));
  assert.ok(!res.textoAnonimizado.includes('Andrés Felipe Lagos'));
  assert.ok(!res.textoAnonimizado.includes('Carolina Paz Vera'));
  assert.ok(!res.textoAnonimizado.includes('Juan Carlos Silva'));
});

test('Calibración clínica: equivalentes urgencia, negaciones, Otra subespecialidad y texto administrativo <0.50', () => {
  // 1. Equivalente Gastroenterología Urgente
  const gi = clasificarConReglaSimple(
    'Consulta por vómitos con sangre y deposiciones negras desde esta mañana.',
    '60-69',
    false
  );
  assert.equal(gi.especialidad, 'Gastroenterología');
  assert.equal(gi.urgencia, 'Urgente');
  assert.equal(gi.revision_humana, true);

  // 2. Equivalente Salud mental Urgente
  const sm = clasificarConReglaSimple(
    'Refiere ideas de quitarse la vida con un plan estructurado desde ayer.',
    '20-29',
    false
  );
  assert.equal(sm.especialidad, 'Salud mental');
  assert.equal(sm.urgencia, 'Urgente');
  assert.equal(sm.revision_humana, true);

  // 3. Equivalente Cardiología Urgente
  const cardio = clasificarConReglaSimple(
    'Paciente con dolor de pecho con sudoración y náuseas en reposo.',
    '50-59',
    false
  );
  assert.equal(cardio.especialidad, 'Cardiología');
  assert.equal(cardio.urgencia, 'Urgente');

  // 4. Negaciones explícitas NO son alarma
  const negado = clasificarConReglaSimple(
    'Control anual de hipertensión arterial controlada, sin dolor torácico ni palpitaciones, sin sangrado y sin ideas de hacerse daño.',
    '50-59',
    false
  );
  assert.equal(negado.urgencia, 'Regular');

  // 5. Subespecialidad Otra (Endocrinología/bocio)
  const otra = clasificarConReglaSimple(
    'Paciente con bocio multinodular eutiroideo en seguimiento por endocrinología.',
    '40-49',
    false
  );
  assert.equal(otra.especialidad, 'Otra');

  // 6. Texto puramente administrativo -> revision_humana=true y confianza < 0.50 -> exportado como "Revisión humana"
  const adminTexto =
    'Derivación emitida por el equipo de atención primaria. Se solicita evaluación por el especialista según los criterios de la red.';
  const admin = clasificarConReglaSimple(adminTexto, '40-49', false);
  assert.equal(admin.revision_humana, true);
  assert.ok(admin.confianza < 0.5, `Se esperaba confianza < 0.50, obtenido ${admin.confianza}`);

  const adminLote = prepararDerivacionesEtapaA(
    [{ derivacion_id: 'DER-120', texto: adminTexto, edad_rango: '40-49' }],
    true,
    GUIA_URGENCIA_DEFAULT
  );
  const csvAdmin = generarFormatoSalidaCSV(adminLote);
  assert.ok(csvAdmin.csvString.includes('DER-120,Otra,Revisión humana,'));

  // 7. Fallback R6 DER-082: desmayo + palpitaciones -> Cardiología, Urgente
  const der082 = clasificarConReglaSimple(
    'Episodio de desmayo breve en el domicilio asociado posteriormente a palpitaciones rápidas.',
    '50-59',
    true
  );
  assert.equal(der082.especialidad, 'Cardiología');
  assert.equal(der082.urgencia, 'Urgente');
  assert.equal(der082.revision_humana, true);

  // 8. Fallback R6 DER-089: pérdida de fuerza -> Traumatología, Urgente
  const der089 = clasificarConReglaSimple(
    'Dolor lumbar agudo con pérdida de fuerza en extremidad inferior derecha desde ayer.',
    '40-49',
    true
  );
  assert.equal(der089.especialidad, 'Traumatología');
  assert.equal(der089.urgencia, 'Urgente');
  assert.equal(der089.revision_humana, true);
});

test('Calibración confianza con plantilla administrativa y exportación CSV tras validación de revisor', () => {
  const textoConPlantilla =
    'Derivación emitida por el equipo de atención primaria. Vive con su familia. Paciente presenta lesión de menisco con bloqueo al caminar desde hace 3 semanas. Se solicita evaluación por el especialista según los criterios de la red.';

  const resPlantilla = clasificarConReglaSimple(textoConPlantilla, '40-49', false);
  assert.equal(resPlantilla.especialidad, 'Traumatología');
  assert.equal(resPlantilla.urgencia, 'Preferente');
  assert.ok(
    resPlantilla.confianza >= 0.75,
    `No debe bajar confianza por plantilla administrativa cuando hay diagnóstico claro; obtenido ${resPlantilla.confianza}`
  );
  assert.equal(resPlantilla.revision_humana, false);

  // Al validar manualmente en el panel derecho, salida.csv reemplaza "Revisión humana" por la urgencia confirmada
  const lote = prepararDerivacionesEtapaA(
    [{ derivacion_id: 'DER-777', texto: 'Paciente: [NOMBRE_OCULTO]. Presenta dolor torácico opresivo en reposo.', edad_rango: '60-69' }],
    true,
    GUIA_URGENCIA_DEFAULT
  );
  const sinValidar = generarFormatoSalidaCSV(lote);
  assert.ok(sinValidar.csvString.includes('DER-777,Cardiología,Revisión humana,'));

  lote[0].auditoriaHumana = {
    estado: 'aprobada',
    especialidadFinal: 'Cardiología',
    urgenciaFinal: 'Urgente',
    revisor: 'Dra. M. Contralora APS',
    timestamp: '16/12/2026 10:20',
  };
  const validado = generarFormatoSalidaCSV(lote);
  assert.ok(validado.csvString.includes('DER-777,Cardiología,Urgente,'));
  assert.ok(!validado.csvString.includes('Revisión humana'));
});
