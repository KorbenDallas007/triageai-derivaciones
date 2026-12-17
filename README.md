# TriageAI · Priorizador Clínico de Derivaciones

Solución para el **Problema 6: Derivaciones** (Atención Primaria de Salud), compuesta por:
1. **Aplicación web (`TriageAI · Priorizador Clínico de Derivaciones`)**: flujo guiado en 4 pasos (`Cargar → Clasificar → Revisar → Exportar y Validar`), pantalla de ingreso con estética Azul Clínico (`Clinical Slate & Ice Blue`) y control de roles (`tester` y `admin`), anonimización local de datos personales (PII) y exportación de `salida.csv`.
2. **Script reproducible (`evaluar_derivaciones.py`)**: procesamiento local sin dependencias externas ni servicios pagados, generación de `salida.csv` y evaluación frente a `etiquetas.csv`.

---

## 1. Arquitectura Elegida y Modelo de Priorización

- **Enfoque híbrido y seguridad PII:** enmascaramiento local de datos sensibles (RUT, teléfonos, correos y nombres) con **0 fugas de PII**, combinado con **Gemini 2.5 Flash** y **respaldo determinista local (Regla R6)** ante ausencia de clave, cuota o conectividad.
- **Protección anti-subtriaje y carga de revisión:** priorización en `Urgente`, `Preferente` y `Normal` orientada a **0.0 % de falsos negativos críticos** y **100 % de recall en urgencias** sobre los casos validados, derivando a revisión humana los casos ambiguos o de borde (**37 de 120 casos**) y procesando la gran mayoría del lote de forma asistida (~118/120 vía IA en corrida estándar).
- **Salida estructurada (`salida.csv`):** 120 registros con las columnas `derivacion_id`, `especialidad`, `urgencia`, `explicacion` y `confianza`.

---

## 2. Validación de Casos Límite y Supuestos

- **Casos críticos o ambiguos:** cuando existen señales de alarma o ambigüedad clínica, se prioriza no subestimar la urgencia y dejar disponible la revisión/ajuste en la bandeja del Paso 3 (rol `tester`).
- **Disponibilidad sin API Key o sin conexión:** si no se configura `GEMINI_API_KEY` o se alcanzan límites de uso, el sistema recurre automáticamente al motor determinista local sin interrumpir la operación.
- **Supuestos de entrada:** se utilizan `derivaciones.csv` como entrada clínica, `etiquetas.csv` como referencia de validación y `guia_urgencia.md` como criterio normativo.

---

## 3. Uso de IA y Correcciones Manuales

- **Herramientas utilizadas:** Google AI Studio Build para el desarrollo y refinamiento de la aplicación web, GitHub para gestión del repositorio y Python estándar para el script reproducible.
- **Ajustes y validaciones manuales:**
  - Título actualizado a `TriageAI · Priorizador Clínico de Derivaciones` y paleta de bienvenida ajustada a **Azul Clínico**.
  - Interfaz organizada en un flujo guiado de **4 pasos** para facilitar las pruebas del usuario `tester` con acceso rápido a credenciales.
  - Verificación de ausencia de API keys hardcodeadas en el código (`triageClient.ts` / `server.ts`), configuración de `.gitignore` y compatibilidad de rutas para `derivaciones.csv`, `etiquetas.csv` y `guia_urgencia.md`.

---

## 4. Reproducibilidad Local

Ejecuta en terminal:

`python evaluar_derivaciones.py`

Genera o actualiza `salida.csv` y muestra en consola el resumen de enmascaramiento PII y métricas frente a `etiquetas.csv`.
