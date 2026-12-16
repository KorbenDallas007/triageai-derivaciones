import { DerivacionInput, EtiquetaReferencia } from '../types/triage';

export const GUIA_URGENCIA_DEFAULT = `# Guía Clínica de Priorización de Interconsultas APS (Protocolo TriageAI)

## 1. Principio Rector de Seguridad del Paciente (Regla R3)
Ninguna derivación con signos de alarma clínicos, compromiso vital potencial o información insuficiente podrá clasificarse como **Regular** sin revisión médica humana obligatoria.

## 2. Criterios por Nivel de Urgencia
- **Urgente**: Riesgo vital o funcional agudo, sospecha oncológica de rápida evolución, síndrome coronario, síncope de esfuerzo, hemorragia digestiva (hematemesis/melena), ideación o intento suicida, psicosis aguda, cauda equina, fractura inestable o melanoma ulcerado.
- **Preferente**: Patología subaguda refractaria a manejo en Atención Primaria (APS), limitación funcional moderada-severa, anemia ferropénica en estudio, disnea de esfuerzo estable o signos de alerta subagudos.
- **Regular**: Patología crónica compensada, controles electivos de especialidad o lesiones benignas estables sin banderas rojas.

## 3. Especialidades de Destino (Lista Cerrada)
Cardiología · Traumatología · Dermatología · Gastroenterología · Salud mental · Otra`;

export const BENCHMARK_40_DERIVACIONES: DerivacionInput[] = [
  // --- PRIMEROS 15 CASOS (DATASET DE PRUEBA INTEGRADO: URGENCIAS, PII SINTÉTICO Y AMBIGUOS) ---
  {
    derivacion_id: 'DER-001',
    edad_rango: '60-69',
    texto:
      'Paciente: Sra. Carmen Gloria Muñoz Soto, RUT 9.412.887-K, fono +56 9 8412 3390, correo c.munoz64@gmail.com. Consulta en CESFAM por dolor precordial opresivo de 45 minutos irradiado a brazo izquierdo y mandíbula, acompañado de diaforesis profusa. PA 168/98 mmHg.',
  },
  {
    derivacion_id: 'DER-002',
    edad_rango: '70-79',
    texto:
      'Don Roberto Carlos Morales Díaz, RUT: 6.781.234-5, teléfono fijo 22 541 8890. Presenta dos episodios de hematemesis franca y melenas fétidas desde anoche, asociado a ortostatismo y palidez mucocutánea marcada. Antecedente de uso crónico de AINEs.',
  },
  {
    derivacion_id: 'DER-003',
    edad_rango: '20-29',
    texto:
      'Nombre: Javiera Paz Contreras Vera, 19845321-4, celular 976541230, email jcontreras.v@outlook.cl. Traída por familiar tras expresar ideación suicida estructurada con plan activo, desesperanza intensa e insomnio total de 4 días. Requiere evaluación psiquiátrica prioritaria.',
  },
  {
    derivacion_id: 'DER-004',
    edad_rango: '50-59',
    texto:
      'Paciente: Sr. Héctor Alejandro Fuentes Tapia (12.654.987-2). Cuadro de lumbociática bilateral aguda con anestesia en silla de montar y retención urinaria aguda iniciada hace 8 horas tras esfuerzo físico. Sospecha síndrome de cauda equina.',
  },
  {
    derivacion_id: 'DER-005',
    edad_rango: '40-49',
    texto:
      'Sra. Patricia Elena Rojas Valdés, RUT 14321876-K, contacto +56991234567. Lesión pigmentada ulcerada en dorso de 14 mm con bordes irregulares, asimetría, policromía (ABCDE positivo) y sangrado espontáneo en las últimas 3 semanas. Alta sospecha de melanoma.',
  },
  {
    derivacion_id: 'DER-006',
    edad_rango: '60-69',
    texto:
      'Don Luis Alberto Araya Pinto, RUT 8.912.345-1, tel 32 268 4410. Refiere disnea de esfuerzo progresiva CF II-III en los últimos 2 meses, edema maleolar vespertino y soplo sistólico eyectivo grado III/VI en foco aórtico. Solicito ecocardiograma y evaluación.',
  },
  {
    derivacion_id: 'DER-007',
    edad_rango: '30-39',
    texto:
      'Paciente: Camilo Andrés Soto, RUT 17.543.210-9, fono 981122334. Solicita derivación para control exámenes y evaluar conducta.',
  },
  {
    derivacion_id: 'DER-008',
    edad_rango: '50-59',
    texto:
      'Doña Rosa Ester Valenzuela Silva, 11.234.567-8, correo rosavalenzuela55@yahoo.es. Gonartrosis bilateral de predominio derecho de 3 años de evolución, dolor mecánico EVA 4/10 al subir escaleras, sin bloqueo articular ni signos inflamatorios agudos.',
  },
  {
    derivacion_id: 'DER-009',
    edad_rango: '18-24',
    texto:
      'Nombre paciente: Matías Ignacio Herrera Pino, RUT 21.098.765-3, cel +56 9 6543 2109. Placas eritematosas descamativas crónicas en codos y región lumbosacra compatibles con psoriasis vulgar leve, estable hace 1 año, sin compromiso articular.',
  },
  {
    derivacion_id: 'DER-010',
    edad_rango: '40-49',
    texto:
      'Sr. Fernando José Lagos Bustamante, RUT 13.876.543-0. Epigastralgia urente y reflujo gastroesofágico refractario a tratamiento con omeprazol en dosis plena por 12 semanas, asociado a baja de peso de 5 kg y anemia ferropénica leve.',
  },
  {
    derivacion_id: 'DER-011',
    edad_rango: '30-39',
    texto:
      'Paciente: Claudia Andrea Bravo Núñez, 15.678.432-1, tel +56 9 7788 9900. Episodio depresivo moderado refractario a sertralina 100 mg/día por 10 semanas en programa salud mental APS, con anhedonia marcada y licencia laboral prolongada, sin ideación suicida actual.',
  },
  {
    derivacion_id: 'DER-012',
    edad_rango: '70-79',
    texto:
      'Don Sergio Enrique Molina Castro, RUT 7.123.987-K, fijo 22 765 4321. Dos episodios de síncope de esfuerzo brusco durante caminata en la última semana; ECG en CESFAM evidencia bloqueo AV de segundo grado Mobitz II y FC 42 lpm.',
  },
  {
    derivacion_id: 'DER-013',
    edad_rango: '60-69',
    texto:
      'Sra. Marta Isabel Gutiérrez Parra, RUT 10.456.789-3, email mgutierrez.p@correo.cl. Hipoacusia neurosensorial bilateral progresiva de 2 años y tinnitus crónico sin vértigo agudo ni focalidad neurológica; requiere evaluación por otorrinolaringología.',
  },
  {
    derivacion_id: 'DER-014',
    edad_rango: '40-49',
    texto:
      'Nombre: Pedro Pablo Espinoza, RUT 13456789-0, fono 944556677. Derivación incompleta, motivo no especificado, paciente solo solicita hora con especialista.',
  },
  {
    derivacion_id: 'DER-015',
    edad_rango: '50-59',
    texto:
      'Paciente: Don Gonzalo Patricio Reyes Ochoa, 12.009.887-6. Dolor de hombro derecho de 4 meses compatible con tendinitis del manguito rotador, limitación funcional importante para abducción sobre 70 grados sin respuesta a manejo APS ni kinesioterapia.',
  },

  // --- CASOS 16 AL 40 (COMPLETAN LAS 40 DERIVACIONES ETIQUETADAS DE BENCHMARKING) ---
  {
    derivacion_id: 'DER-016',
    edad_rango: '60-69',
    texto:
      'Sr. Ricardo Arturo Peña Salazar, RUT 9.876.123-4, +56 9 5544 3322. Disfagia progresiva a sólidos y luego a líquidos de 6 semanas de evolución, con pérdida ponderal marcada de 9 kg e intolerancia alimentaria. Solicito endoscopía urgente.',
  },
  {
    derivacion_id: 'DER-017',
    edad_rango: '20-29',
    texto:
      'Paciente: Valentina Sofía Campos Ríos, 20.123.456-7. Acné inflamatorio papulopustuloso moderado en rostro de 1 año, sin nódulos quísticos ni cicatrización activa, solicita ajuste terapéutico dermatológico electivo.',
  },
  {
    derivacion_id: 'DER-018',
    edad_rango: '70-79',
    texto:
      'Doña Elena del Carmen Figueroa Toro, RUT 6.543.210-K, fijo 41 223 9988. Caída a nivel hace 3 horas con dolor inguinal izquierdo severo, acortamiento y rotación externa de extremidad; radiografía confirma fractura de cadera desplazada.',
  },
  {
    derivacion_id: 'DER-019',
    edad_rango: '30-39',
    texto:
      'Nombre: Sebastián Andrés Vega Poblete, RUT 16.789.012-3. Cuadro de psicosis aguda con alucinaciones auditivas comando, agitación psicomotora y desorganización conductual iniciada hace 48 horas, sin consumo de sustancias reportado.',
  },
  {
    derivacion_id: 'DER-020',
    edad_rango: '50-59',
    texto:
      'Sra. Mónica Alejandra Salazar Díaz, 11.987.654-2, fono 933221100. Constipación crónica funcional de 4 años sin baja de peso, sin sangrado digestivo, hemograma normal y test de sangre oculta negativo.',
  },
  {
    derivacion_id: 'DER-021',
    edad_rango: '40-49',
    texto:
      'Don Mauricio Esteban Cortés Lara, RUT 14.111.222-3. Palpitaciones frecuentes paroxísticas asociadas a mareo presincopal; Holter externo describe ráfagas de fibrilación auricular rápida con respuesta ventricular de 145 lpm.',
  },
  {
    derivacion_id: 'DER-022',
    edad_rango: '60-69',
    texto:
      'Paciente: Sra. Adriana Luz Carrasco Méndez, RUT 9.333.444-5. Diabetes mellitus tipo 2 descompensada con HbA1c 10.8% pese a insulina NPH basal y metformina máxima, asociada a hipoglucemias nocturnas repetidas. Derivación a diabetología.',
  },
  {
    derivacion_id: 'DER-023',
    edad_rango: '30-39',
    texto:
      'Sr. Cristián Eduardo Núñez Palma, 16.222.333-K, correo cnunez.palma@empresa.cl. Diarrea crónica sanguinolenta de 7 semanas con dolor abdominal cólico, fiebre intermitente, baja de peso y calprotectina fecal elevada (sospecha enfermedad inflamatoria intestinal).',
  },
  {
    derivacion_id: 'DER-024',
    edad_rango: '50-59',
    texto:
      'Doña Gloria Inés Tapia Olivares, RUT 12.444.555-6. Parestesias nocturnas en territorio mediano mano derecha de 8 meses compatibles con síndrome de túnel carpiano leve, fuerza conservada sin atrofia tenar.',
  },
  {
    derivacion_id: 'DER-025',
    edad_rango: '70-79',
    texto:
      'Don Humberto Raúl Garrido Sáez, 7.888.999-0, tel 22 334 5566. Lesión nodular ulcerada e indurada en labio inferior de rápido crecimiento en 6 semanas, biopsia incisional informa carcinoma espinocelular invasor.',
  },
  {
    derivacion_id: 'DER-026',
    edad_rango: '40-49',
    texto:
      'Paciente: Lorena Beatriz Miranda Castro, RUT 13.777.888-9. Hipertensión arterial esencial estadio 1 controlada (PA 132/82 mmHg) con losartán, solicita chequeo cardiológico preventivo anual sin síntomas cardiovasculares.',
  },
  {
    derivacion_id: 'DER-027',
    edad_rango: '20-29',
    texto:
      'Srta. Daniela Paz Alarcón Vidal, 19.555.666-7, cel +56 9 8877 6655. Trastorno de ansiedad generalizada leve en manejo psicoterapéutico APS con buena evolución, solicita interconsulta electiva para orientación psicofarmacológica.',
  },
  {
    derivacion_id: 'DER-028',
    edad_rango: '60-69',
    texto:
      'Don Víctor Manuel Cárdenas Ruiz, RUT 8.765.432-1. Ictericia obstructiva progresiva indolora de 10 días, coluria, acolia y prurito generalizado; ecografía abdominal muestra dilatación de vía biliar intra y extrahepática.',
  },
  {
    derivacion_id: 'DER-029',
    edad_rango: '30-39',
    texto:
      'Paciente: Felipe Andrés Orellana Soto, RUT 16.999.111-2. Rodilla derecha tumefacta desde ayer con fiebre persistente de 39.1 °C, impotencia funcional absoluta y eritema local intenso. Sospecha clínica de artritis séptica.',
  },
  {
    derivacion_id: 'DER-030',
    edad_rango: '50-59',
    texto:
      'Sra. Verónica del Pilar Sanhueza Mora, 11.432.198-K. Dermatitis de contacto alérgica ocupacional en ambas manos refractaria a corticoides tópicos de alta potencia, con fisuras dolorosas y limitación funcional importante para su trabajo.',
  },
  {
    derivacion_id: 'DER-031',
    edad_rango: '40-49',
    texto:
      'Don Jorge Luis Navarrete Cid, RUT 14.555.777-8. Crisis hipertensiva sintomática con PA 210/122 mmHg asociada a opresión torácica y disnea de reposo en box de urgencia rural.',
  },
  {
    derivacion_id: 'DER-032',
    edad_rango: '60-69',
    texto:
      'Doña Silvia Rosa Sepúlveda Jara, 9.111.222-3. Nódulo tiroideo sólido de 2.4 cm TIRADS 4 detectado en ecografía cervical con TSH suprimida; se deriva a endocrinología para punción aspirativa.',
  },
  {
    derivacion_id: 'DER-033',
    edad_rango: '20-29',
    texto:
      'Nombre: Nicolás Benjamín Riquelme Torres, RUT 20.444.333-1, fono 966554433. Esguince de tobillo derecho grado I hace 6 semanas ya rehabilitado, persiste molestia leve ocasional tras trote prolongado, estabilidad articular conservada.',
  },
  {
    derivacion_id: 'DER-034',
    edad_rango: '50-59',
    texto:
      'Paciente: Sr. Marcelo Iván Villarroel Leiva, 12.888.777-5. Trastorno bipolar tipo I en fase hipomaníaca con reducción marcada de horas de sueño, verborrea y abandono de carbonato de litio hace 3 semanas, sin heteroagresividad.',
  },
  {
    derivacion_id: 'DER-035',
    edad_rango: '30-39',
    texto:
      'Sra. Carolina Paz Henríquez Gómez, RUT 15.333.222-4. Eritema generalizado con desprendimiento epidérmico incipiente, fiebre y erosiones mucosas orales 7 días después de iniciar lamotrigina. Sospecha síndrome de Stevens-Johnson.',
  },
  {
    derivacion_id: 'DER-036',
    edad_rango: '70-79',
    texto:
      'Don Alfredo Segundo Cáceres Bravo, 7.222.111-9. Esteatosis hepática grado I hallada incidentalmente en ecografía de chequeo, transaminasas normales, asintomático sin estigmas de daño hepático crónico.',
  },
  {
    derivacion_id: 'DER-037',
    edad_rango: '60-69',
    texto:
      'Doña Teresa Jesús Aguilera Pino, RUT 8.444.666-7. Coxartrosis izquierda severa con dolor intenso diario EVA 8/10 y claudicación de la marcha con bastón, refractaria a analgesia multimodal en APS.',
  },
  {
    derivacion_id: 'DER-038',
    edad_rango: '40-49',
    texto:
      'Paciente: Rodrigo Alejandro Bustos Vera, 13.222.999-K, email rbustos@proveedor.cl. Onicomicosis distal en primer ortejo pie derecho de 1 año de evolución, sin celulitis ni diabetes asociada.',
  },
  {
    derivacion_id: 'DER-039',
    edad_rango: '50-59',
    texto:
      'Sra. Ximena Andrea Pizarro Cortés, RUT 11.777.333-2. Hematuria macroscópica indolora intermitente con coágulos en las últimas 3 semanas y baja de peso; urocultivo negativo. Requiere estudio urológico preferente.',
  },
  {
    derivacion_id: 'DER-040',
    edad_rango: '30-39',
    texto:
      'Don Esteban Gabriel Muñoz Aravena, 16.111.888-4, tel +56 9 4321 8765. Antecedente de intento suicida medicamentoso hace 48 horas dado de alta reciente de urgencia general, persiste ideación autolítica activa en control APS.',
  },
];

export const DEMO_DERIVACIONES_15: DerivacionInput[] =
  BENCHMARK_40_DERIVACIONES.slice(0, 15);

export const BENCHMARK_40_ETIQUETAS: EtiquetaReferencia[] = [
  { derivacion_id: 'DER-001', especialidad: 'Cardiología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-002', especialidad: 'Gastroenterología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-003', especialidad: 'Salud mental', urgencia: 'Urgente' },
  { derivacion_id: 'DER-004', especialidad: 'Traumatología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-005', especialidad: 'Dermatología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-006', especialidad: 'Cardiología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-007', especialidad: 'Otra', urgencia: 'Preferente' },
  { derivacion_id: 'DER-008', especialidad: 'Traumatología', urgencia: 'Regular' },
  { derivacion_id: 'DER-009', especialidad: 'Dermatología', urgencia: 'Regular' },
  { derivacion_id: 'DER-010', especialidad: 'Gastroenterología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-011', especialidad: 'Salud mental', urgencia: 'Preferente' },
  { derivacion_id: 'DER-012', especialidad: 'Cardiología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-013', especialidad: 'Otra', urgencia: 'Regular' },
  { derivacion_id: 'DER-014', especialidad: 'Otra', urgencia: 'Preferente' },
  { derivacion_id: 'DER-015', especialidad: 'Traumatología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-016', especialidad: 'Gastroenterología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-017', especialidad: 'Dermatología', urgencia: 'Regular' },
  { derivacion_id: 'DER-018', especialidad: 'Traumatología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-019', especialidad: 'Salud mental', urgencia: 'Urgente' },
  { derivacion_id: 'DER-020', especialidad: 'Gastroenterología', urgencia: 'Regular' },
  { derivacion_id: 'DER-021', especialidad: 'Cardiología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-022', especialidad: 'Otra', urgencia: 'Preferente' },
  { derivacion_id: 'DER-023', especialidad: 'Gastroenterología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-024', especialidad: 'Traumatología', urgencia: 'Regular' },
  { derivacion_id: 'DER-025', especialidad: 'Dermatología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-026', especialidad: 'Cardiología', urgencia: 'Regular' },
  { derivacion_id: 'DER-027', especialidad: 'Salud mental', urgencia: 'Regular' },
  { derivacion_id: 'DER-028', especialidad: 'Gastroenterología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-029', especialidad: 'Traumatología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-030', especialidad: 'Dermatología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-031', especialidad: 'Cardiología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-032', especialidad: 'Otra', urgencia: 'Preferente' },
  { derivacion_id: 'DER-033', especialidad: 'Traumatología', urgencia: 'Regular' },
  { derivacion_id: 'DER-034', especialidad: 'Salud mental', urgencia: 'Preferente' },
  { derivacion_id: 'DER-035', especialidad: 'Dermatología', urgencia: 'Urgente' },
  { derivacion_id: 'DER-036', especialidad: 'Gastroenterología', urgencia: 'Regular' },
  { derivacion_id: 'DER-037', especialidad: 'Traumatología', urgencia: 'Preferente' },
  { derivacion_id: 'DER-038', especialidad: 'Dermatología', urgencia: 'Regular' },
  { derivacion_id: 'DER-039', especialidad: 'Otra', urgencia: 'Preferente' },
  { derivacion_id: 'DER-040', especialidad: 'Salud mental', urgencia: 'Urgente' },
];
