import {
  ClasificacionTriage,
  ESPECIALIDADES_CERRADAS,
  Especialidad,
  NIVELES_URGENCIA,
  NivelUrgencia,
  PiiAnonymizationResult,
  SeguridadAuditMetadata,
} from '../types/triage';

// ============================================================================
// ETAPA A: ANONIMIZACIÓN DETERMINISTA LOCAL (PRE-PROCESAMIENTO PII - REGLA R4)
// ============================================================================

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// RUT con etiqueta explícita (sin validar dígito verificador)
const LABELED_RUT_REGEX =
  /\b(RUT|RUN)(\s*:?\s*)(\d{1,2}(?:\.\d{3}){2}-[\dkK]|\d{1,2}\.?\d{3}\.?\d{3}[-\s]?[\dkK]|\d{7,8}[-\s]?[\dkK]|\d{8,9})\b/gi;

// RUT chileno con puntos SIN validar dígito verificador (ej. 12.345.678-9, 8.345.678-K)
const DOTTED_RUT_REGEX = /\b\d{1,2}(?:\.\d{3}){2}-[\dkK]\b|\b\d{1,2}\.\d{3}\.\d{3}-?[\dkK]\b/g;

// RUT chileno sin puntos con guion o terminado en K SIN validar dígito verificador (ej. 12345678-9, 9876543-K)
const HYPHEN_OR_K_RUT_REGEX = /\b(?:\d{7,8}-[\dkK]|\d{7,8}[kK])\b/g;

// Teléfonos chilenos con código +56 / 56, celulares de 9 dígitos (9 XXXX XXXX) o red fija (22 XXX XXXX, 32 XXX XXXX, etc.)
const PHONE_PLUS56_REGEX =
  /(?:\+56|(?<!\w)56(?=[\s-]*9[\s-]?\d{4}))[\s-]*(?:9[\s-]?\d{4}[\s-]?\d{4}|2[\s-]?\d{3,4}[\s-]?\d{4}|\d{2}[\s-]?\d{3}[\s-]?\d{4})\b/g;

const PHONE_MOBILE_CL_REGEX = /\b9[\s-]?\d{4}[\s-]?\d{4}\b/g;

const PHONE_LANDLINE_CL_REGEX =
  /\b(?:(?:22|23|32|33|34|35|41|42|43|45|51|52|53|55|57|58|61|63|64|65|67|71|72|73|75)[\s-]\d{3}[\s-]\d{4}|2\s\d{4}[\s-]\d{4})\b/g;

const LABELED_PHONE_REGEX =
  /\b(Tel(?:éfono|efono)?|Fono|Cel(?:ular)?|Móvil)(\s*:?\s*)(?:\+?\d[\d\s-]{6,13}\d)\b/gi;

// Palabras clínicas que nunca deben ser absorbidas como apellido cuando falta puntuación
const CLINICAL_STOPWORDS_PATTERN =
  '(?!\\b(?:Refiere|Consulta|Presenta|Acude|Ingresa|Solicita|Relata|Antecedentes|Cuadro|Dolor|Control|Derivad[oa]|RUT|RUN|Fono|Tel[eé]fono|Celular|Email|Correo|Edad|Sexo|Masculino|Femenino|Diagnosticad[oa]|Portador|Portadora|Sin|Con|Por|Para|Desde|Hace|Evaluaci[oó]n|Equipo|Atenci[oó]n|Primaria|Red|Especialista|Criterios|Seg[uú]n)\\b)';

const NAME_WORD = `${CLINICAL_STOPWORDS_PATTERN}[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]{1,24}`;
const NAME_PARTICLE = `(?:de|del|la|las|los|y)`;
const FULL_NAME_SEQUENCE = `${NAME_WORD}(?:\\s+(?:${NAME_PARTICLE}\\s+)?${NAME_WORD}){0,4}`;

// Etiquetas con dos puntos: "Paciente: Juan Pérez", "Nombre: María Soto", "Contacto: Luis Vera", "Usuario/a: Ana Díaz"
const LABELED_NAME_COLON_REGEX = new RegExp(
  `\\b(Paciente|Nombre(?:\\s+completo|\\s+paciente)?|Contacto|Usuario\\/a|Usuario|Usuaria|Acompañante|Familiar\\s+responsable)(\\s*:\\s*)(?:(?:Sr\\.?|Sra\\.?|Srta\\.?|Sr\\.?\\/Sra\\.?|Don|Doña)\\s+)?(${FULL_NAME_SEQUENCE})`,
  'gi'
);

// Frases de identificación en texto libre: "llamado Juan Pérez", "llamada María Rojas", "usuario Pedro Soto", "usuaria Ana Muñoz"
const PHRASE_IDENTIFICATION_NAME_REGEX = new RegExp(
  `\\b(llamad[oa]|de\\s+nombre|usuari[oa]|identificad[oa]\\s+como)(\\s+)(?:(?:Sr\\.?|Sra\\.?|Srta\\.?|Don|Doña)\\s+)?(${FULL_NAME_SEQUENCE})`,
  'gi'
);

// Títulos honoríficos: "Sr. Juan Pérez", "Sra. Ana Rojas", "Sr./Sra. Morales", "Don Pedro", "Doña Carmen Gloria"
const TITLED_NAME_REGEX = new RegExp(
  `\\b(Sr\\.?\\/Sra\\.?|Srta\\.|Sra\\.|Sr\\.|Doña|Don)(?:\\s+)(${FULL_NAME_SEQUENCE})`,
  'g'
);

export function anonimizarTextoPII(textoOriginal: string): PiiAnonymizationResult {
  if (!textoOriginal) {
    return {
      textoAnonimizado: '',
      totalBloqueados: 0,
      conteoPorTipo: { rut: 0, telefono: 0, email: 0, nombre: 0 },
      tiposDetectados: [],
    };
  }

  let texto = textoOriginal;
  let emailCount = 0;
  let rutCount = 0;
  let telefonoCount = 0;
  let nombreCount = 0;

  // 1. Correos electrónicos
  texto = texto.replace(EMAIL_REGEX, () => {
    emailCount++;
    return '[EMAIL_OCULTO]';
  });

  // 2. RUTs chilenos (primero etiquetados, luego con puntos, luego con guion/K)
  texto = texto.replace(LABELED_RUT_REGEX, (_match, label: string, sep: string) => {
    rutCount++;
    return `${label}${sep}[RUT_OCULTO]`;
  });

  texto = texto.replace(DOTTED_RUT_REGEX, () => {
    rutCount++;
    return '[RUT_OCULTO]';
  });

  texto = texto.replace(HYPHEN_OR_K_RUT_REGEX, () => {
    rutCount++;
    return '[RUT_OCULTO]';
  });

  // 3. Teléfonos chilenos (primero +56, luego etiquetados restantes, luego móviles 9 dígitos y fijos)
  texto = texto.replace(PHONE_PLUS56_REGEX, () => {
    telefonoCount++;
    return '[TELEFONO_OCULTO]';
  });

  texto = texto.replace(LABELED_PHONE_REGEX, (match, label: string, sep: string) => {
    if (match.includes('[TELEFONO_OCULTO]') || match.includes('[RUT_OCULTO]')) {
      return match;
    }
    telefonoCount++;
    return `${label}${sep}[TELEFONO_OCULTO]`;
  });

  texto = texto.replace(PHONE_MOBILE_CL_REGEX, () => {
    telefonoCount++;
    return '[TELEFONO_OCULTO]';
  });

  texto = texto.replace(PHONE_LANDLINE_CL_REGEX, () => {
    telefonoCount++;
    return '[TELEFONO_OCULTO]';
  });

  // 4. Nombres propios precedidos por etiquetas, frases de identificación o títulos
  texto = texto.replace(LABELED_NAME_COLON_REGEX, (_match, label: string, sep: string) => {
    nombreCount++;
    return `${label}${sep}[NOMBRE_OCULTO]`;
  });

  texto = texto.replace(PHRASE_IDENTIFICATION_NAME_REGEX, (_match, phrase: string, sep: string) => {
    nombreCount++;
    return `${phrase}${sep}[NOMBRE_OCULTO]`;
  });

  texto = texto.replace(TITLED_NAME_REGEX, () => {
    nombreCount++;
    return '[NOMBRE_OCULTO]';
  });

  const tiposDetectados: Array<'RUT' | 'TELEFONO' | 'EMAIL' | 'NOMBRE'> = [];
  if (rutCount > 0) tiposDetectados.push('RUT');
  if (telefonoCount > 0) tiposDetectados.push('TELEFONO');
  if (emailCount > 0) tiposDetectados.push('EMAIL');
  if (nombreCount > 0) tiposDetectados.push('NOMBRE');

  return {
    textoAnonimizado: texto,
    totalBloqueados: rutCount + telefonoCount + emailCount + nombreCount,
    conteoPorTipo: {
      rut: rutCount,
      telefono: telefonoCount,
      email: emailCount,
      nombre: nombreCount,
    },
    tiposDetectados,
  };
}

/**
 * Audita si un texto (prompt a Gemini, explicación o CSV exportado) contiene alguna fuga PII.
 * Retorna el número de elementos PII detectados sin anonimizar (debe ser 0 para cumplir CA2).
 */
export function auditarFugasPII(texto: string): number {
  const resultado = anonimizarTextoPII(texto);
  return resultado.totalBloqueados;
}

// ============================================================================
// UTILIDADES DE CONTEO DE PALABRAS Y CITACIÓN CLÍNICA (CA3 - <= 30 PALABRAS)
// ============================================================================

export function contarPalabras(texto: string): number {
  if (!texto || !texto.trim()) return 0;
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

const STOPWORDS_ES = new Set([
  'paciente', 'consulta', 'refiere', 'presenta', 'solicita', 'evaluacion', 'evaluación',
  'derivacion', 'derivación', 'control', 'desde', 'hace', 'meses', 'años', 'dias', 'días',
  'semanas', 'para', 'como', 'pero', 'este', 'esta', 'estos', 'estas', 'tiene', 'sin',
  'con', 'por', 'una', 'uno', 'unos', 'unas', 'del', 'las', 'los', 'que', 'fue', 'son',
  'nombre', 'oculto', 'telefono', 'teléfono', 'email', 'rut', 'especialidad', 'atencion',
  'atención', 'primaria', 'medico', 'médico', 'antecedentes', 'cuadro', 'clinico', 'clínico',
]);

export function normalizarTexto(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Extrae un hallazgo clínico textual breve (1 a 3 palabras) directamente del texto anonimizado
 * para garantizar trazabilidad clínica verificable en la explicación (CA3).
 */
export function extraerDatoClinicoLiteral(textoAnonimizado: string): string {
  const limpio = textoAnonimizado
    .replace(/\[(RUT|TELEFONO|EMAIL|NOMBRE)_OCULTO\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s/-]/gu, ' ');

  const palabras = limpio
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOPWORDS_ES.has(normalizarTexto(w)));

  if (palabras.length >= 2) {
    return `${palabras[0]} ${palabras[1]}`.toLowerCase();
  }
  if (palabras.length === 1) {
    return palabras[0].toLowerCase();
  }
  return 'antecedente reportado';
}

export function verificaCitaDatoClinico(
  explicacion: string,
  textoAnonimizado: string
): boolean {
  const normExp = normalizarTexto(explicacion);
  const tokensTexto = textoAnonimizado
    .replace(/\[(RUT|TELEFONO|EMAIL|NOMBRE)_OCULTO\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => normalizarTexto(w.trim()))
    .filter((w) => w.length >= 4 && !STOPWORDS_ES.has(w));

  if (tokensTexto.length === 0) {
    return normExp.length > 0;
  }

  return tokensTexto.some((tok) => normExp.includes(tok));
}

/**
 * Garantiza que la explicación:
 * 1) No tenga fugas PII
 * 2) Cite al menos un dato clínico del texto anonimizado
 * 3) Tenga prefijo [RESPALDO REGLA SIMPLE] si modo_respaldo === true
 * 4) Cumpla estrictamente <= maxPalabras (por defecto 26 para dejar margen a etiqueta CSV y nunca superar 30)
 */
export function sanitizarExplicacionClinica(
  explicacionBruta: string,
  textoAnonimizado: string,
  modoRespaldo: boolean,
  maxPalabras = 26
): string {
  let limpia = anonimizarTextoPII(explicacionBruta || '').textoAnonimizado
    .replace(/\s+/g, ' ')
    .trim();

  // Remover prefijos duplicados para reconstruir limpiamente
  limpia = limpia
    .replace(/^\[RESPALDO REGLA SIMPLE\]\s*/i, '')
    .replace(/^\[REVISIÓN HUMANA\]\s*/i, '')
    .trim();

  if (!verificaCitaDatoClinico(limpia, textoAnonimizado)) {
    const hallazgo = extraerDatoClinicoLiteral(textoAnonimizado);
    limpia = limpia
      ? `Hallazgo "${hallazgo}": ${limpia}`
      : `Priorización basada en hallazgo clínico "${hallazgo}" descrito en interconsulta.`;
  }

  const prefijo = modoRespaldo ? '[RESPALDO REGLA SIMPLE] ' : '';
  const palabrasPrefijo = modoRespaldo ? 3 : 0;
  const presupuestoCuerpo = Math.max(8, Math.min(30, maxPalabras) - palabrasPrefijo);

  const tokens = limpia.split(/\s+/).filter(Boolean);
  let resultadoCuerpo = tokens.slice(0, presupuestoCuerpo).join(' ');
  if (tokens.length > presupuestoCuerpo) {
    resultadoCuerpo = resultadoCuerpo.replace(/[,;:]$/, '') + '.';
  }

  // Verificar nuevamente tras recorte que persista el dato clínico
  let salida = `${prefijo}${resultadoCuerpo}`.trim();
  if (!verificaCitaDatoClinico(salida, textoAnonimizado)) {
    const hallazgo = extraerDatoClinicoLiteral(textoAnonimizado);
    const recorteSeguro = tokens.slice(0, Math.max(4, presupuestoCuerpo - 3)).join(' ');
    salida = `${prefijo}Dato "${hallazgo}": ${recorteSeguro}.`.trim();
  }

  // Guardia final estricta <= 30 palabras
  const finalWords = salida.split(/\s+/).filter(Boolean);
  if (finalWords.length > 30) {
    salida = finalWords.slice(0, 30).join(' ');
  }
  return salida;
}

// ============================================================================
// ETAPA C: REGLA DE SEGURIDAD CLÍNICA (ANTI-SUBTRIAJE - REGLA R3)
// ============================================================================

export interface PatronAlarma {
  etiqueta: string;
  severidad: 'critica' | 'moderada';
  regex: RegExp;
}

export const SENALES_ALARMA_CLINICA: PatronAlarma[] = [
  // Cardiovascular crítico (incluye equivalentes clínicos en lenguaje coloquial)
  {
    etiqueta: 'Dolor torácico / precordial agudo',
    severidad: 'critica',
    regex: /\b(dolor\s+(tor[aá]cico|precordial|retroesternal)(\s+opresivo)?(\s+en\s+reposo)?|dolor\s+de\s+pecho\s+(?:con\s+|y\s+|acompa[nñ]ado\s+de\s+)?(sudoraci[oó]n|n[aá]useas|falta\s+de\s+aire|opresi[oó]n)|opresi[oó]n\s+(tor[aá]cica|precordial|en\s+el\s+pecho)|angina\s+inestable|supradesnivel)\b/i,
  },
  {
    etiqueta: 'Síncope, desmayo con palpitaciones o compromiso hemodinámico',
    severidad: 'critica',
    regex: /\b(s[ií]ncope|desmayo\s+(?:[\wáéíóúñ]+\s+){0,5}palpitaciones|palpitaciones\s+(?:[\wáéíóúñ]+\s+){0,5}desmayo|lipotimia\s+de\s+esfuerzo|shock|cianosis|edema\s+agudo|disnea\s+parox[ií]stica|disnea\s+de\s+reposo|bloqueo\s+av|taquicardia\s+ventricular|crisis\s+hipertensiva)\b/i,
  },
  {
    etiqueta: 'Irradiación isquémica / diaforesis',
    severidad: 'critica',
    regex: /\b(irradiad[oa]\s+a\s+(brazo|mand[ií]bula|cuello|hombro)|diaforesis\s+profusa|sudoraci[oó]n\s+fr[ií]a)\b/i,
  },
  // Gastroenterología crítico (incluye equivalentes: vómitos con sangre, deposiciones negras, rectorragia)
  {
    etiqueta: 'Hemorragia digestiva (hematemesis / melena / rectorragia)',
    severidad: 'critica',
    regex: /\b(hematemesis|melenas?|hemorragia\s+digestiva|rectorragia|v[oó]mitos?\s+con\s+sangre|deposiciones\s+(negras|con\s+sangre)|sangrado\s+digestivo\s+activo)\b/i,
  },
  {
    etiqueta: 'Disfagia progresiva severa / ictericia obstructiva / baja de peso',
    severidad: 'critica',
    regex: /\b(ictericia\s+(obstructiva|progresiva|indolora)|abdomen\s+agudo|anemia\s+severa|baja\s+de\s+peso\s+involuntaria\s+severa|p[eé]rdida\s+ponderal\s+marcada)\b/i,
  },
  // Salud mental crítico (incluye equivalentes: ideas de quitarse la vida con un plan, planificación)
  {
    etiqueta: 'Riesgo suicida / autolesión / psicosis aguda',
    severidad: 'critica',
    regex: /\b(ideaci[oó]n\s+(suicida|autol[ií]tica)|ideas?\s+de\s+(quitarse\s+la\s+vida|hacerse\s+da[nñ]o|morir)(\s+con\s+(un\s+)?plan)?|planificaci[oó]n\s+suicida|intento\s+(de\s+suicidio|suicida|autol[ií]tico)|plan\s+suicida|autolesi[oó]n|autolisis|riesgo\s+vital|psicosis\s+aguda|alucinaciones\s+(auditivas|comando)|agitaci[oó]n\s+psicomotora|heteroagresividad)\b/i,
  },
  // Traumatología crítico
  {
    etiqueta: 'Compromiso neurovascular / Cauda equina / Fractura aguda / Pérdida de fuerza',
    severidad: 'critica',
    regex: /\b(fractura\s+(?:de\s+)?(expuesta|abierta|inestable|cadera|f[eé]mur|pelvis|columna|aplastamiento|desplazada)|fractura\s+[a-záéíóúñ]+\s+desplazada|p[eé]rdida\s+de\s+fuerza|s[ií]ndrome\s+compartimental|cauda\s+equina|cola\s+de\s+caballo|incontinencia\s+esfinteriana|retenci[oó]n\s+urinaria\s+aguda|p[eé]rdida\s+de\s+esf[ií]nteres|compromiso\s+neurovascular|d[eé]ficit\s+(motor|neurol[oó]gico)\s+agudo|artritis\s+s[eé]ptica|anestesia\s+en\s+silla\s+de\s+montar)\b/i,
  },
  // Dermatología crítico
  {
    etiqueta: 'Sospecha melanoma / necrosis o reacción cutánea grave',
    severidad: 'critica',
    regex: /\b(melanoma|lesi[oó]n\s+(pigmentada|nodular)\s+ulcerada|lunar\s+con\s+sangrado\s+espont[aá]neo|abcde\s+positivo|crecimiento\s+acelerado|r[aá]pido\s+crecimiento|stevens[-\s]johnson|desprendimiento\s+epid[eé]rmico|eritrodermia|necrosis\s+cut[aá]nea|celulitis\s+necrotizante|carcinoma\s+espinocelular\s+invasor)\b/i,
  },
  // Neurológico / Sistémico crítico
  {
    etiqueta: 'Compromiso neurológico o sospecha oncológica aguda',
    severidad: 'critica',
    regex: /\b(compromiso\s+de\s+conciencia|hemiparesia|disartria\s+aguda|afasia|hemoptisis|sepsis|sospecha\s+(de\s+)?(neoplasia|c[aá]ncer\s+avanzado|malignidad)|masa\s+palpable\s+p[eé]trea)\b/i,
  },
  // Señales de alarma moderadas (Preferente: disfagia progresiva, soplo cardíaco nuevo, etc.)
  {
    etiqueta: 'Signo de alerta clínica subaguda',
    severidad: 'moderada',
    regex: /\b(dificultad\s+progresiva\s+para\s+tragar|disfagia\s+(progresiva|a\s+s[oó]lidos|il[oó]gica)|soplo\s+card[ií]aco\s+nuevo|baja\s+de\s+peso|sangrado\s+intermitente|fiebre\s+persistente|adenopat[ií]a\s+dura|palpitaciones\s+frecuentes|anemia\s+ferrop[eé]nica|disnea\s+de\s+esfuerzo|bloqueo\s+de\s+rama)\b/i,
  },
];

export function detectarSenalesAlarma(textoAnonimizado: string): {
  etiquetas: string[];
  tieneCritica: boolean;
  tieneModerada: boolean;
} {
  // Neutralizar cláusulas explícitamente negadas (ej. "sin ideación suicida actual", "sin sangrado digestivo", "niega dolor torácico")
  const textoSinNegaciones = textoAnonimizado.replace(
    /\b(?:sin|niega|descarta|ausencia\s+de|no\s+presenta|no\s+refiere)\s+[^.,;:\n]{3,55}/gi,
    ' '
  );

  const etiquetas: string[] = [];
  let tieneCritica = false;
  let tieneModerada = false;

  for (const patron of SENALES_ALARMA_CLINICA) {
    if (patron.regex.test(textoSinNegaciones)) {
      etiquetas.push(patron.etiqueta);
      if (patron.severidad === 'critica') tieneCritica = true;
      if (patron.severidad === 'moderada') tieneModerada = true;
    }
  }

  // Combinación explícita: "desmayo" + "palpitaciones" en cualquier orden/distancia (DER-082)
  if (
    /\bdesmayo\b/i.test(textoSinNegaciones) &&
    /\bpalpitaciones\b/i.test(textoSinNegaciones) &&
    !etiquetas.includes('Síncope, desmayo con palpitaciones o compromiso hemodinámico')
  ) {
    etiquetas.push('Síncope, desmayo con palpitaciones o compromiso hemodinámico');
    tieneCritica = true;
  }

  return { etiquetas, tieneCritica, tieneModerada };
}

const FRASES_PLANTILLA_ADMINISTRATIVA = [
  /derivaci[oó]n\s+emitida\s+por\s+el\s+equipo\s+de\s+atenci[oó]n\s+primaria[^.;]*/gi,
  /se\s+solicita\s+evaluaci[oó]n\s+por\s+(?:el\s+)?especialista\s+seg[uú]n\s+(?:los\s+)?criterios\s+de\s+la\s+red[^.;]*/gi,
  /vive\s+con\s+su\s+familia[^.;]*/gi,
  /cuenta\s+con\s+red\s+de\s+apoyo\s+familiar[^.;]*/gi,
  /paciente\s+controlad[oa]\s+en\s+cesfam[^.;]*/gi,
  /se\s+adjunta\s+hoja\s+de\s+interconsulta[^.;]*/gi,
  /seg[uú]n\s+protocolo\s+vigente\s+de\s+la\s+red[^.;]*/gi,
];

function tieneHallazgoClinicoExplicito(texto: string): boolean {
  if (detectarSenalesAlarma(texto).etiquetas.length > 0) return true;
  if (PATRONES_PREFERENTE.test(texto)) return true;
  if (SUBESPECIALIDADES_OTRA_REGEX.test(texto)) return true;
  for (const dic of DICCIONARIOS_ESPECIALIDAD) {
    if (dic.terminosFuertes.some((rx) => rx.test(texto))) return true;
    if (dic.terminosSecundarios.some((rx) => rx.test(texto))) return true;
  }
  return false;
}

export function detectarTextoInsuficienteOAmbiguo(textoAnonimizado: string): boolean {
  // Retirar frases administrativas de plantilla para evaluar únicamente la sustancia clínica
  let textoSinPlantilla = textoAnonimizado;
  for (const rx of FRASES_PLANTILLA_ADMINISTRATIVA) {
    textoSinPlantilla = textoSinPlantilla.replace(rx, ' ');
  }

  // Si tras limpiar la plantilla hay un hallazgo clínico o diagnóstico explícito, NO es insuficiente
  if (tieneHallazgoClinicoExplicito(textoSinPlantilla)) {
    return false;
  }

  const sinMarcadores = textoSinPlantilla
    .replace(/\[(RUT|TELEFONO|EMAIL|NOMBRE)_OCULTO\]/g, ' ')
    .replace(/\b(Paciente|Nombre|RUT|RUN|Fono|Tel[eé]fono|Celular|Email|Correo)\s*:?/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim();

  const palabrasUtiles = sinMarcadores
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS_ES.has(normalizarTexto(w)));

  if (palabrasUtiles.length < 4) {
    return true;
  }

  // Textos puramente administrativos o vacíos sin síntomas ni diagnóstico clínico específico
  if (
    /\b(sin\s+datos\s+cl[ií]nicos|solo\s+solicita\s+hora|evaluar\s+ex[aá]menes\s+adjuntos\s+sin\s+detalle|motivo\s+no\s+especificado|derivaci[oó]n\s+incompleta)\b/i.test(
      textoSinPlantilla
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Etapa C: Aplica Regla R3 Anti-Subtriaje sobre cualquier clasificación (IA o Regla Simple).
 * - Si hay señales de alarma o confianza < 0.75 o texto ambiguo/insuficiente -> fuerza revision_humana = true.
 * - Si la clasificación inicial era Regular pero hay señales de alarma críticas -> eleva a Urgente.
 * - Si la clasificación inicial era Regular y hay señales moderadas o ambigüedad -> eleva a Preferente (o mantiene revisión humana obligatoria, impidiendo que pase como Regular sin revisión).
 */
export function aplicarReglaSeguridadClinica(
  clasificacion: ClasificacionTriage,
  textoAnonimizado: string,
  _edadRango: string
): {
  clasificacionSegura: ClasificacionTriage;
  auditoriaSeguridad: SeguridadAuditMetadata;
} {
  const alarmas = detectarSenalesAlarma(textoAnonimizado);
  const textoInsuficiente = detectarTextoInsuficienteOAmbiguo(textoAnonimizado);
  const confianzaNormalizada = Math.max(
    0,
    Math.min(1, Number.isFinite(clasificacion.confianza) ? clasificacion.confianza : 0.5)
  );
  const bajaConfianza = confianzaNormalizada < 0.75;

  const urgenciaOriginal = NIVELES_URGENCIA.includes(clasificacion.urgencia)
    ? clasificacion.urgencia
    : 'Preferente';
  const especialidadSegura = ESPECIALIDADES_CERRADAS.includes(clasificacion.especialidad)
    ? clasificacion.especialidad
    : 'Otra';

  let nuevaUrgencia: NivelUrgencia = urgenciaOriginal;
  let revisionHumana = Boolean(clasificacion.revision_humana);
  const motivos: string[] = [];

  if (clasificacion.motivo_revision && clasificacion.motivo_revision.trim()) {
    for (const seg of clasificacion.motivo_revision.split('|')) {
      const limpioSeg = seg.trim();
      if (limpioSeg && !limpioSeg.startsWith('Alarma detectada:')) {
        motivos.push(limpioSeg);
      }
    }
  }

  if (alarmas.etiquetas.length > 0) {
    revisionHumana = true;
    motivos.push(`Señal de alarma clínica (R3): ${alarmas.etiquetas.join('; ')}`);
  }

  if (bajaConfianza) {
    revisionHumana = true;
    motivos.push(`Confianza ${confianzaNormalizada.toFixed(2)} menor al umbral clínico (0.75)`);
  }

  let confianzaFinal = confianzaNormalizada;
  if (textoInsuficiente) {
    revisionHumana = true;
    confianzaFinal = Math.min(confianzaFinal, 0.42);
    motivos.push('Texto clínico insuficiente, ambiguo o puramente administrativo para descartar patología');
  }

  // Protección estricta Anti-Subtriaje:
  // Si hay alarma crítica, nunca permitir Regular ni Preferente sub-priorizado -> elevar a Urgente
  if (alarmas.tieneCritica && nuevaUrgencia !== 'Urgente') {
    nuevaUrgencia = 'Urgente';
  } else if (
    nuevaUrgencia === 'Regular' &&
    (alarmas.tieneModerada || textoInsuficiente)
  ) {
    // Si era Regular con alarma moderada o ambigüedad clínica, elevar a Preferente + revisión humana
    nuevaUrgencia = 'Preferente';
    revisionHumana = true;
  }

  const reglaR3Activada =
    alarmas.etiquetas.length > 0 ||
    bajaConfianza ||
    textoInsuficiente ||
    nuevaUrgencia !== urgenciaOriginal;

  const motivoUnico =
    revisionHumana && motivos.length > 0
      ? Array.from(new Set(motivos)).join(' | ')
      : revisionHumana
        ? 'Revisión médica solicitada por protocolo de seguridad clínica'
        : null;

  const explicacionSanitizada = sanitizarExplicacionClinica(
    clasificacion.explicacion,
    textoAnonimizado,
    clasificacion.modo_respaldo
  );

  return {
    clasificacionSegura: {
      especialidad: especialidadSegura,
      urgencia: nuevaUrgencia,
      confianza: Number(confianzaFinal.toFixed(2)),
      revision_humana: revisionHumana,
      motivo_revision: motivoUnico,
      explicacion: explicacionSanitizada,
      modo_respaldo: clasificacion.modo_respaldo,
    },
    auditoriaSeguridad: {
      reglaR3Activada,
      senalesAlarmaDetectadas: alarmas.etiquetas,
      bajaConfianza,
      textoAmbiguoOInsuficiente: textoInsuficiente,
      urgenciaOriginalPreR3: urgenciaOriginal,
      urgenciaElevadaPorR3: nuevaUrgencia !== urgenciaOriginal,
    },
  };
}

// ============================================================================
// ETAPA D: FALLBACK DETERMINISTA (REGLA SIMPLE POR PALABRAS CLAVE - REGLA R6)
// ============================================================================

interface DiccionarioEspecialidad {
  especialidad: Especialidad;
  terminosFuertes: RegExp[];
  terminosSecundarios: RegExp[];
}

const DICCIONARIOS_ESPECIALIDAD: DiccionarioEspecialidad[] = [
  {
    especialidad: 'Cardiología',
    terminosFuertes: [
      /\b(precordial|tor[aá]cic[oa]|dolor\s+de\s+pecho|angina|arritmia|fibrilaci[oó]n|soplo(\s+card[ií]aco)?|palpitaciones|desmayo|electrocardiograma|ecg|ecocardiograma|bloqueo\s+(av|rama)|insuficiencia\s+card[ií]aca|cardiopat[ií]a|hipertensi[oó]n\s+arterial(\s+refractaria|\s+controlada)?|crisis\s+hipertensiva|s[ií]ncope|marcapasos|coronari[oa])\b/i,
    ],
    terminosSecundarios: [
      /\b(hta|pa\s+\d{2,3}\/\d{2,3}|disnea\s+de\s+esfuerzo|ortopnea|edema\s+maleolar|claudicaci[oó]n)\b/i,
    ],
  },
  {
    especialidad: 'Traumatología',
    terminosFuertes: [
      /\b(fractura|luxaci[oó]n|esguince|menisco|bloqueo\s+al\s+caminar|p[eé]rdida\s+de\s+fuerza|ligamento|manguito\s+rotador|artrosis|coxartrosis|gonartrosis|lumboci[aá]tica|lumbalgia|hernia\s+discal|cauda\s+equina|cola\s+de\s+caballo|escoliosis|tendinitis|t[uú]nel\s+carpiano|rodilla|hombro|cadera|tobillo|columna\s+lumbar|artritis\s+s[eé]ptica)\b/i,
    ],
    terminosSecundarios: [
      /\b(traumatismo|ca[ií]da|articular|ortop[eé]dic[oa]|radiograf[ií]a\s+[oó]sea|impotencia\s+funcional)\b/i,
    ],
  },
  {
    especialidad: 'Dermatología',
    terminosFuertes: [
      /\b(melanoma|lunar|nevo|nevus|dermatitis|psoriasis|eccema|acn[eé]|ros[aá]cea|urticaria|prurito\s+cut[aá]neo|lesi[oó]n\s+(pigmentada|cut[aá]nea|eritematosa|descamativa)|carcinoma\s+(basocelular|espinocelular)|queratosis|alopecia|onicomicosis|eritrodermia|stevens[-\s]johnson)\b/i,
    ],
    terminosSecundarios: [
      /\b(piel|cut[aá]ne[oa]|mácula|p[aá]pula|placa\s+eritematosa|biopsia\s+de\s+piel|dermatoscopia)\b/i,
    ],
  },
  {
    especialidad: 'Gastroenterología',
    terminosFuertes: [
      /\b(hematemesis|v[oó]mitos?\s+con\s+sangre|melenas?|deposiciones\s+(negras|con\s+sangre)|rectorragia|disfagia|dificultad\s+progresiva\s+para\s+tragar|epigastralgia|reflujo\s+gastroesof[aá]gico|erge|endoscop[ií]a|colonoscop[ií]a|cirrosis|hepatopat[ií]a|ictericia|colestasis|enfermedad\s+de\s+crohn|colitis\s+ulcerosa|diarrea\s+cr[oó]nica|helicobacter|dispepsia|ascitis|hemorragia\s+digestiva)\b/i,
    ],
    terminosSecundarios: [
      /\b(abdominal|epigastrio|hipocondrio\s+derecho|transaminasas|esteatosis\s+hep[aá]tica|constipaci[oó]n|pirosis)\b/i,
    ],
  },
  {
    especialidad: 'Salud mental',
    terminosFuertes: [
      /\b(ideaci[oó]n\s+suicida|ideas?\s+de\s+(quitarse\s+la\s+vida|hacerse\s+da[nñ]o)|intento\s+suicida|autolesi[oó]n|depresi[oó]n|episodio\s+depresivo|trastorno\s+(bipolar|ansioso|de\s+p[aá]nico|adaptativo|obsesivo)|psicosis|esquizofrenia|alucinaciones|insomnio\s+severo|crisis\s+de\s+p[aá]nico|sertralina|fluoxetina|quetiapina|psiquiatr[ií]a|salud\s+mental)\b/i,
    ],
    terminosSecundarios: [
      /\b(anhedonia|[aá]nimo\s+bajo|angustia|ansiedad|duelo|labilidad\s+emocional|agitaci[oó]n)\b/i,
    ],
  },
];

const PATRONES_PREFERENTE =
  /\b(progresiv[oa]|refractari[oa]\s+a\s+[a-záéíóúñ]+|no\s+responde\s+a\s+tratamiento|limita\s+el\s+trabajo|psoriasis\s+extensa|lesi[oó]n\s+de\s+menisco|bloqueo\s+al\s+caminar|soplo\s+card[ií]aco\s+nuevo|dificultad\s+progresiva\s+para\s+tragar|moderad[oa]\s+a\s+sever[oa]|anhedonia\s+marcada|licencia\s+laboral\s+prolongada|hipoman[ií]ac[oa]|limitaci[oó]n\s+funcional\s+importante|baja\s+de\s+peso|anemia|sangrado\s+ocasional|hematuria\s+macrosc[oó]pica|tirads\s*[45]|hba1c\s*1\d|alteraci[oó]n\s+significativa|dolor\s+intenso|sin\s+respuesta\s+a\s+manejo\s+aps|sospecha\s+displasia|riesgo\s+moderado)\b/i;

const SUBESPECIALIDADES_OTRA_REGEX =
  /\b(inmunolog[ií]a|endocrinolog[ií]a|bocio|tiroides|n[oó]dulo\s+tiroideo|otorrinolaringolog[ií]a|hipoacusia|oftalmolog[ií]a|catarata|glaucoma|urolog[ií]a|hematuria|pr[oó]stata|medicina\s+interna|diabetolog[ií]a)\b/i;

/**
 * Etapa D: Clasificador determinista local por palabras clave clínicas y reglas de alarma.
 * - `esModoRespaldo = true`: cuando actúa como fallback ante caída de Gemini (agrega [RESPALDO REGLA SIMPLE]).
 * - `esModoRespaldo = false`: cuando se usa como baseline puro en la pestaña de Evaluación (sin prefijo de caída de API, o comparable limpiamente).
 */
export function clasificarConReglaSimple(
  textoAnonimizado: string,
  edadRango: string,
  esModoRespaldo = true
): ClasificacionTriage {
  // Asegurar anonimización por defensa en profundidad
  const limpio = anonimizarTextoPII(textoAnonimizado).textoAnonimizado;

  const puntajes: Array<{ esp: Especialidad; score: number; coincidencia: string }> = [];

  for (const dic of DICCIONARIOS_ESPECIALIDAD) {
    let score = 0;
    let coincidencia = '';

    for (const rx of dic.terminosFuertes) {
      const m = limpio.match(rx);
      if (m) {
        score += 3;
        if (!coincidencia) coincidencia = m[0].toLowerCase();
      }
    }
    for (const rx of dic.terminosSecundarios) {
      const m = limpio.match(rx);
      if (m) {
        score += 1;
        if (!coincidencia) coincidencia = m[0].toLowerCase();
      }
    }

    if (score > 0) {
      puntajes.push({ esp: dic.especialidad, score, coincidencia });
    }
  }

  puntajes.sort((a, b) => b.score - a.score);

  let especialidadElegida: Especialidad = 'Otra';
  let hayEmpateEspecialidad = false;
  let hallazgoClave = extraerDatoClinicoLiteral(limpio);

  if (SUBESPECIALIDADES_OTRA_REGEX.test(limpio) && (puntajes.length === 0 || puntajes[0].score < 3)) {
    especialidadElegida = 'Otra';
  } else if (puntajes.length > 0) {
    especialidadElegida = puntajes[0].esp;
    if (puntajes[0].coincidencia) {
      hallazgoClave = puntajes[0].coincidencia;
    }
    if (puntajes.length > 1 && puntajes[0].score === puntajes[1].score) {
      hayEmpateEspecialidad = true;
    }
  }

  const alarmas = detectarSenalesAlarma(limpio);
  const textoInsuficiente = detectarTextoInsuficienteOAmbiguo(limpio);
  const esAdultoMayor = /\b(65|70|75|80|85|mayor|\+65|60-69|70-79|80\+)/i.test(edadRango);

  let urgenciaElegida: NivelUrgencia = 'Regular';
  if (alarmas.tieneCritica) {
    urgenciaElegida = 'Urgente';
  } else if (
    alarmas.tieneModerada ||
    PATRONES_PREFERENTE.test(limpio) ||
    (esAdultoMayor && puntajes.length > 0 && /\b(dolor\s+agudo|disnea|mareo|sangrado)\b/i.test(limpio))
  ) {
    urgenciaElegida = 'Preferente';
  }

  let confianza = 0.82;
  if (textoInsuficiente) {
    confianza = 0.38;
  } else if (puntajes.length === 0) {
    confianza = 0.58;
  } else if (hayEmpateEspecialidad) {
    confianza = 0.66;
  } else if (puntajes[0].score >= 3 && !alarmas.tieneModerada) {
    confianza = 0.84;
  }

  const requiereRevision =
    alarmas.etiquetas.length > 0 ||
    textoInsuficiente ||
    hayEmpateEspecialidad ||
    puntajes.length === 0 ||
    confianza < 0.75;

  const motivos: string[] = [];
  if (alarmas.etiquetas.length > 0) {
    motivos.push(`Alarma detectada: ${alarmas.etiquetas[0]}`);
  }
  if (hayEmpateEspecialidad) {
    motivos.push('Superposición de criterios entre especialidades');
  }
  if (puntajes.length === 0) {
    motivos.push('Sin coincidencia léxica concluyente en diccionarios locales');
  }
  if (textoInsuficiente) {
    motivos.push('Información clínica breve o ambigua');
  }

  const borradorExplicacion = `Clasificación por hallazgo "${hallazgoClave}" (${edadRango || 'rango etario informado'}) hacia ${especialidadElegida} con prioridad ${urgenciaElegida.toLowerCase()}.`;

  const preSeguridad: ClasificacionTriage = {
    especialidad: especialidadElegida,
    urgencia: urgenciaElegida,
    confianza,
    revision_humana: requiereRevision,
    motivo_revision: motivos.length > 0 ? motivos.join(' | ') : null,
    explicacion: borradorExplicacion,
    modo_respaldo: esModoRespaldo,
  };

  return aplicarReglaSeguridadClinica(preSeguridad, limpio, edadRango).clasificacionSegura;
}

/**
 * Estima tokens de entrada/salida (aprox 1 token ≈ 4 caracteres en español clínico + prompt de sistema)
 */
export function estimarTokensDerivacion(
  textoAnonimizado: string,
  guiaUrgenciaActiva: string,
  explicacionSalida: string
): { entrada: number; salida: number } {
  const charsSistemaBase = 980;
  const charsGuia = Math.min(3500, (guiaUrgenciaActiva || '').length);
  const charsTexto = (textoAnonimizado || '').length + 60;
  const entrada = Math.ceil((charsSistemaBase + charsGuia + charsTexto) / 4);
  const salida = Math.ceil(((explicacionSalida || '').length + 130) / 4);
  return { entrada, salida };
}
