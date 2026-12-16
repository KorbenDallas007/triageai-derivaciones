import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  anonimizarTextoPII,
  aplicarReglaSeguridadClinica,
  auditarFugasPII,
  sanitizarExplicacionClinica,
} from './src/utils/triagePipeline';
import {
  ClasificacionTriage,
  ESPECIALIDADES_CERRADAS,
  NIVELES_URGENCIA,
} from './src/types/triage';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getServerPort(): number {
  const portFlagIndex = process.argv.indexOf('--port');
  if (portFlagIndex !== -1 && process.argv[portFlagIndex + 1]) {
    const parsed = Number(process.argv[portFlagIndex + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
  if (Number.isFinite(defaultAppPort) && defaultAppPort > 0) {
    return defaultAppPort;
  }
  return 3000;
}

const PORT = getServerPort();

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const TRIAGE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    especialidad: {
      type: 'string',
      enum: [...ESPECIALIDADES_CERRADAS],
      description:
        'Especialidad clínica destino dentro de la lista cerrada estricta.',
    },
    urgencia: {
      type: 'string',
      enum: [...NIVELES_URGENCIA],
      description: 'Nivel de prioridad clínica: Urgente, Preferente o Regular.',
    },
    confianza: {
      type: 'number',
      description: 'Nivel de certeza diagnóstica de triaje entre 0.0 y 1.0.',
    },
    revision_humana: {
      type: 'boolean',
      description:
        'true si existe señal de alarma, duda diagnóstica, ambigüedad o texto insuficiente.',
    },
    motivo_revision: {
      type: 'string',
      description:
        'Motivo clínico breve por el cual requiere revisión médica humana, o cadena vacía si no aplica.',
    },
    explicacion: {
      type: 'string',
      description:
        'Justificación clínica en español de MÁXIMO 24 palabras, citando explícitamente al menos un hallazgo clínico textual de la derivación anonimizada.',
    },
  },
  required: [
    'especialidad',
    'urgencia',
    'confianza',
    'revision_humana',
    'motivo_revision',
    'explicacion',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
        process.env.GEMINI_API_KEY.trim().length > 0
    );
    res.json({ status: 'ok', geminiConfigured: hasKey });
  });

  app.post('/api/triage/classify', async (req, res) => {
    try {
      const { textoAnonimizado, edad_rango, guiaUrgencia } = req.body as {
        textoAnonimizado?: string;
        edad_rango?: string;
        guiaUrgencia?: string;
      };

      if (!textoAnonimizado || typeof textoAnonimizado !== 'string') {
        res.status(400).json({
          error: 'Se requiere textoAnonimizado válido para clasificar la derivación.',
        });
        return;
      }

      // Defensa en profundidad en el servidor (Regla R4): garantizar 0 PII antes de invocar Gemini
      const piiGuard = anonimizarTextoPII(textoAnonimizado);
      const textoSeguro = piiGuard.textoAnonimizado;

      if (auditarFugasPII(textoSeguro) > 0) {
        res.status(422).json({
          error: 'Bloqueo de seguridad R4: se detectaron patrones PII residuales.',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY no configurada en el entorno del servidor. Activando protocolo de respaldo determinista (Etapa D - Regla R6).',
          code: 'GEMINI_KEY_MISSING',
        });
        return;
      }

      const contextoGuia = guiaUrgencia
        ? `\n\nGUÍA CLÍNICA DE PRIORIZACIÓN ACTIVA:\n${anonimizarTextoPII(guiaUrgencia.slice(0, 4000)).textoAnonimizado}`
        : '';

      const systemInstruction = `Eres un Médico Contralor de Interconsultas de Atención Primaria en Chile.
Tu misión es clasificar derivaciones clínicas anonimizadas con máxima seguridad del paciente (0 falsos negativos en urgencias).

REGLAS ESTRICTAS:
1. Especialidad cerrada: "Cardiología", "Traumatología", "Dermatología", "Gastroenterología", "Salud mental" u "Otra".
   - Usa "Otra" para subespecialidades fuera de las 5 principales (ej. Inmunología, Endocrinología/bocio, Otorrinolaringología, Oftalmología, Urología, Medicina Interna).
2. Urgencia y equivalentes clínicos:
   - "Urgente":
     * Gastroenterología: "vómitos con sangre" (hematemesis), "deposiciones negras" (melena), rectorragia.
     * Salud mental: "ideas de quitarse la vida con un plan", ideación suicida con planificación.
     * Cardiología: "dolor torácico opresivo en reposo", dolor de pecho con sudoración/náuseas, desmayo con palpitaciones.
     * Otros criterios vitales/agudos de la guía (fractura desplazada/cadera, cauda equina, artritis séptica, melanoma ulcerado, Stevens-Johnson, psicosis aguda).
   - "Preferente":
     * Lesiones o psoriasis extensa que no responde a tratamiento y limita el trabajo.
     * Lesión de menisco con bloqueo al caminar.
     * Soplo cardíaco nuevo sin síntomas.
     * Dificultad progresiva para tragar (disfagia progresiva).
     * Patología subaguda refractaria, limitación funcional moderada-severa o alertas subagudas.
   - "Regular":
     * Patología crónica estable o electiva sin signos de alarma.
3. Negaciones explícitas: Síntomas negados ("sin dolor torácico ni palpitaciones", "sin sangrado", "sin ideas de hacerse daño") NO son señal de alarma (clasifica como "Regular" si el cuadro es estable).
4. Calibración de confianza e ignorar texto administrativo de plantilla:
   - Evalúa \`confianza\` EXCLUSIVAMENTE según la claridad del **hallazgo clínico** (síntomas, signos o diagnóstico).
   - IGNORA por completo frases administrativas de relleno o contexto social (ej. "Derivación emitida por el equipo de atención primaria...", "Vive con su familia...", "Se solicita evaluación por el especialista según los criterios de la red") siempre que la derivación sí incluya un diagnóstico o síntoma claro (ej. lesión de menisco, disfagia, psoriasis, soplo cardíaco, etc.).
   - En esos casos con hallazgo clínico claro, asigna confianza >= 0.80 (y NO actives \`revision_humana\` solo por tener frases de relleno).
   - Asigna \`confianza < 0.75\` (ej. 0.35–0.55) y \`revision_humana = true\` ÚNICAMENTE cuando el texto carezca por completo de síntomas/diagnóstico clínico o presente ambigüedad clínica real.
5. Ante CUALQUIER señal de alarma, duda o ambigüedad clínica real, marca revision_humana = true y jamás sub-clasifiques una urgencia como Regular.
6. La explicación DEBE estar en español, tener MÁXIMO 24 palabras (estricto ≤ 30 palabras), citar literalmente al menos un dato clínico del texto anonimizado y no contener datos personales.${contextoGuia}`;

      const promptUsuario = `Rango etario del paciente: ${edad_rango || 'No especificado'}
Texto clínico anonimizado:
"""
${textoSeguro}
"""`;

      const esErrorTemporalORateLimit = (err: unknown): boolean => {
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        return (
          msg.includes('429') ||
          msg.includes('rate limit') ||
          msg.includes('quota') ||
          msg.includes('resource_exhausted') ||
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('503') ||
          msg.includes('504') ||
          msg.includes('timeout') ||
          msg.includes('econnreset') ||
          msg.includes('temporarily unavailable') ||
          msg.includes('overloaded') ||
          msg.includes('fetch failed')
        );
      };

      const invocarModelo = async (modelo: string, usarThinkingLow = false) =>
        ai.interactions.create({
          model: modelo,
          input: promptUsuario,
          system_instruction: systemInstruction,
          ...(usarThinkingLow ? { generation_config: { thinking_level: 'low' as const } } : {}),
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: TRIAGE_JSON_SCHEMA,
          },
        });

      const MAX_REINTENTOS = 2;
      const ESPERA_BASE_MS = 1500;
      let interaction;

      for (let intento = 0; intento <= MAX_REINTENTOS; intento++) {
        try {
          try {
            interaction = await invocarModelo('gemini-2.5-flash');
          } catch (primaryErr: unknown) {
            const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
            // Si el endpoint Interactions v1beta/v1 requiere el alias actual de Flash (gemini-4-hydrogen) por 404
            if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
              interaction = await invocarModelo('gemini-4-hydrogen', true);
            } else {
              throw primaryErr;
            }
          }
          break;
        } catch (err: unknown) {
          const debeReintentar = intento < MAX_REINTENTOS && esErrorTemporalORateLimit(err);
          if (!debeReintentar) {
            throw err;
          }
          const esperaMs = ESPERA_BASE_MS * Math.pow(2, intento);
          const msgErr = err instanceof Error ? err.message : String(err);
          console.warn(
            `[TriageAI server] Error temporal/cuota en intento ${intento + 1}/${MAX_REINTENTOS + 1} (${msgErr}). Reintentando en ${esperaMs} ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, esperaMs));
        }
      }

      if (!interaction) {
        throw new Error('No se obtuvo respuesta válida de Gemini tras los reintentos automáticos.');
      }

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'Respuesta vacía desde el modelo Gemini.',
          code: 'EMPTY_MODEL_OUTPUT',
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        especialidad: ClasificacionTriage['especialidad'];
        urgencia: ClasificacionTriage['urgencia'];
        confianza: number;
        revision_humana: boolean;
        motivo_revision: string | null;
        explicacion: string;
      };

      const propuestaIA: ClasificacionTriage = {
        especialidad: ESPECIALIDADES_CERRADAS.includes(parsed.especialidad)
          ? parsed.especialidad
          : 'Otra',
        urgencia: NIVELES_URGENCIA.includes(parsed.urgencia)
          ? parsed.urgencia
          : 'Preferente',
        confianza:
          typeof parsed.confianza === 'number'
            ? Math.max(0, Math.min(1, parsed.confianza))
            : 0.75,
        revision_humana: Boolean(parsed.revision_humana),
        motivo_revision:
          parsed.motivo_revision && parsed.motivo_revision.trim().length > 0
            ? anonimizarTextoPII(parsed.motivo_revision.trim()).textoAnonimizado
            : null,
        explicacion: sanitizarExplicacionClinica(
          parsed.explicacion,
          textoSeguro,
          false,
          26
        ),
        modo_respaldo: false,
      };

      // Aplicar Etapa C también del lado servidor para garantizar coherencia clínica
      const { clasificacionSegura, auditoriaSeguridad } =
        aplicarReglaSeguridadClinica(propuestaIA, textoSeguro, edad_rango || '');

      res.json({
        clasificacion: clasificacionSegura,
        auditoriaSeguridad,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error inesperado al consultar Gemini API';
      console.error('[TriageAI server] Error llamando a Gemini API:', message);
      res.status(502).json({
        error: message,
        code: 'GEMINI_UPSTREAM_ERROR',
      });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`TriageAI server listening on http://localhost:${PORT} (http://0.0.0.0:${PORT})`);
  });

  server.on('error', (err) => {
    console.error('Failed to start TriageAI server:', err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Fatal error during TriageAI server startup:', err);
  process.exit(1);
});
