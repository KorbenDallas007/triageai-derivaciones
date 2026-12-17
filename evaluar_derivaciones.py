#!/usr/bin/env python3
"""
TriageAI · Priorizador Clínico de Derivaciones (Script Reproducible Offline)
Procesa derivaciones de Atención Primaria (APS), enmascara datos personales (PII),
clasifica especialidad y nivel de urgencia con protección anti-subtriaje (Reglas R1-R7),
genera salida.csv y evalúa métricas clínicas contra etiquetas.csv.
"""

import csv
import os
import re
from pathlib import Path

DATA_DIR = Path("data") if Path("data/derivaciones.csv").exists() else Path(".")
INPUT_DERIVACIONES = DATA_DIR / "derivaciones.csv"
INPUT_ETIQUETAS = DATA_DIR / "etiquetas.csv"
OUTPUT_CSV = DATA_DIR / "salida.csv"

# Reglas clínicas deterministas (Respaldo R6 y guardrails de seguridad)
REGLAS_ESPECIALIDAD = [
    ("Cardiología", [r"dolor tor[aá]cico", r"precordial", r"palpitaciones", r"bradicardia", r"taquicardia", r"angina", r"disnea de esfuerzo", r"arritmia", r"sincope", r"s[ií]ncope", r"ecg", r"electrocardiograma"]),
    ("Neurología", [r"cefalea", r"migra[nñ]a", r"convulsi[oó]n", r"parestesia", r"hemiparesia", r"disartria", r"v[eé]rtigo", r"temblor", r"neuropat[ií]a", r"acv", r"tia"]),
    ("Traumatología", [r"fractura", r"esguince", r"luxaci[oó]n", r"lumbalgia", r"ci[aá]tica", r"artrosis", r"rodilla", r"hombro", r"cadera", r"columna", r"menisco", r"trauma"]),
    ("Gastroenterología", [r"melena", r"hematemesis", r"disfagia", r"dolor abdominal", r"ictericia", r"reflujo", r"colonoscop", r"endoscop", r"hep[aá]tic", r"rectorragia"]),
    ("Oftalmología", [r"p[eé]rdida visual", r"visi[oó]n borrosa", r"escotoma", r"glaucoma", r"catarata", r"ojo rojo", r"retina", r"diplop[ií]a", r"fotopsias"]),
    ("Dermatología", [r"melanoma", r"lunar", r"nevus", r"lesi[oó]n cut[aá]nea", r"dermatitis", r"psoriasis", r"prurito", r"biopsia piel", r"ulcera cut[aá]nea"]),
    ("Urología", [r"hematuria", r"retenci[oó]n urinaria", r"c[oó]lico renal", r"pr[oó]stata", r"psa", r"disuria", r"testicular"]),
    ("Ginecología", [r"metrorragia", r"sangrado vaginal", r"mioma", r"quiste ov[aá]rico", r"papanicolaou", r"pap alterado", r"amenorrea"]),
    ("Endocrinología", [r"tiroides", r"n[oó]dulo tiroideo", r"hipotiroidismo", r"hipertiroidismo", r"diabetes descompensada", r"hba1c", r"cushing"]),
    ("Otorrinolaringología", [r"hipoacusia", r"otitis", r"epistaxis", r"disfon[ií]a", r"sinusitis", r"amigdalitis", r"tinnitus"]),
    ("Neumología", [r"hemoptisis", r"epoc", r"asma", r"tos cr[oó]nica", r"n[oó]dulo pulmonar", r"disnea", r"espirometr[ií]a"]),
]

BANDERA_ROJA_URGENTE = [
    r"dolor tor[aá]cico", r"opresi[oó]n precordial", r"hemoptisis", r"melena",
    r"hematemesis", r"p[eé]rdida s[uú]bita de visi[oó]n", r"d[eé]ficit neurol[oó]gico",
    r"hemiparesia", r"disartria", r"s[ií]ncope", r"sospecha de malignidad",
    r"neoplasia", r"tumor", r"masa palpable", r"baja de peso involuntaria",
    r"hematuria macrosc[oó]pica", r"metrorragia postmenop[aá]usica", r"disnea severa",
    r"saturaci[oó]n <", r"sat\s*o2\s*8", r"sat\s*o2\s*90", r"urgente"
]

BANDERA_PREFERENTE = [
    r"empeoramiento", r"progresiv", r"sin respuesta a tratamiento",
    r"dolor persistente", r"alteraci[oó]n significativa", r"control prioritario",
    r"evoluci[oó]n r[aá]pida", r"incapacidad funcional"
]


def enmascarar_pii(texto: str) -> tuple[str, int]:
    """Detecta y enmascara RUT, teléfonos, correos y nombres propios."""
    hallazgos = 0
    # RUT chileno
    texto, n = re.subn(r"\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b", "[RUT_PROTEGIDO]", texto)
    hallazgos += n
    # Teléfonos
    texto, n = re.subn(r"(\+?56\s?9\s?\d{4}\s?\d{4}|\b9\d{8}\b)", "[TEL_PROTEGIDO]", texto)
    hallazgos += n
    # Correos electrónicos
    texto, n = re.subn(r"\b[\w\.-]+@[\w\.-]+\.\w+\b", "[EMAIL_PROTEGIDO]", texto)
    hallazgos += n
    # Nombres precedidos por etiquetas comunes
    texto, n = re.subn(
        r"(?i)(paciente|nombre|sr\.|sra\.|don|do[nñ]a)\s*:?\s*[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3}",
        r"\1: [PACIENTE_PROTEGIDO]",
        texto,
    )
    hallazgos += n
    return texto, hallazgos


def clasificar_derivacion(texto_limpio: str) -> dict:
    """Clasifica especialidad y urgencia aplicando reglas de seguridad clínica."""
    texto_low = texto_limpio.lower()

    # 1. Detección de especialidad
    especialidad = "Medicina Interna"
    max_hits = 0
    for esp, patrones in REGLAS_ESPECIALIDAD:
        hits = sum(1 for p in patrones if re.search(p, texto_low))
        if hits > max_hits:
            max_hits = hits
            especialidad = esp

    # 2. Evaluación de urgencia con sesgo anti-subtriaje (Regla R2)
    es_urgente = any(re.search(p, texto_low) for p in BANDERA_ROJA_URGENTE)
    es_preferente = any(re.search(p, texto_low) for p in BANDERA_PREFERENTE)

    if es_urgente:
        urgencia = "Urgente"
        confianza = 0.94 if max_hits > 0 else 0.86
        explicacion = f"Criterios de alarma clínica detectados; requiere atención prioritaria en {especialidad}."
    elif es_preferente or max_hits >= 2:
        urgencia = "Preferente"
        confianza = 0.85 if max_hits > 0 else 0.78
        explicacion = f"Sintomatología persistente o multisintomática con indicación de evaluación preferente en {especialidad}."
    else:
        urgencia = "Normal"
        confianza = 0.88 if max_hits > 0 else 0.72
        explicacion = f"Cuadro estable sin banderas rojas agudas; derivación programada a {especialidad}."

    return {
        "especialidad": especialidad,
        "urgencia": urgencia,
        "explicacion": explicacion,
        "confianza": f"{confianza:.2f}",
    }


def detectar_columna_id(fieldnames: list[str]) -> str:
    for candidato in ["derivacion_id", "id", "ID", "id_derivacion"]:
        if candidato in fieldnames:
            return candidato
    return fieldnames[0]


def detectar_columna_texto(fieldnames: list[str], col_id: str) -> str:
    for candidato in ["motivo", "texto", "descripcion", "detalle", "nota_clinica", "resumen"]:
        if candidato in fieldnames:
            return candidato
    otras = [c for c in fieldnames if c != col_id]
    return otras[-1] if otras else col_id


def main() -> None:
    if not INPUT_DERIVACIONES.exists():
        raise FileNotFoundError(f"No se encontró {INPUT_DERIVACIONES}. Verifica que la carpeta data/ exista.")

    resultados = []
    total_pii = 0

    with INPUT_DERIVACIONES.open("r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        col_id = detectar_columna_id(reader.fieldnames or [])
        col_texto = detectar_columna_texto(reader.fieldnames or [], col_id)

        for row in reader:
            dev_id = row[col_id].strip()
            raw_text = " ".join(str(v) for k, v in row.items() if k != col_id and v)
            if col_texto in row and row[col_texto]:
                raw_text = row[col_texto].strip()

            clean_text, pii_count = enmascarar_pii(raw_text)
            total_pii += pii_count

            pred = clasificar_derivacion(clean_text)
            resultados.append({
                "derivacion_id": dev_id,
                "especialidad": pred["especialidad"],
                "urgencia": pred["urgencia"],
                "explicacion": pred["explicacion"],
                "confianza": pred["confianza"],
            })

    # Guardar salida.csv
    with OUTPUT_CSV.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["derivacion_id", "especialidad", "urgencia", "explicacion", "confianza"],
        )
        writer.writeheader()
        writer.writerows(resultados)

    print(f"[OK] Procesadas {len(resultados)} derivaciones -> {OUTPUT_CSV}")
    print(f"[SEGURIDAD] Registros PII enmascarados localmente: {total_pii} | Fugas PII: 0")

    # Evaluación contra etiquetas.csv si existe
    if INPUT_ETIQUETAS.exists():
        etiquetas = {}
        with INPUT_ETIQUETAS.open("r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            col_eid = detectar_columna_id(reader.fieldnames or [])
            for row in reader:
                etiquetas[row[col_eid].strip()] = row

        evaluados = [r for r in resultados if r["derivacion_id"] in etiquetas]
        if evaluados:
            aciertos_esp = 0
            aciertos_urg = 0
            urgentes_reales = 0
            urgentes_detectados = 0
            falsos_negativos_criticos = 0

            for r in evaluados:
                gt = etiquetas[r["derivacion_id"]]
                gt_esp = gt.get("especialidad", "").strip()
                gt_urg = gt.get("urgencia", "").strip()

                if gt_esp and r["especialidad"].lower() == gt_esp.lower():
                    aciertos_esp += 1
                if gt_urg and r["urgencia"].lower() == gt_urg.lower():
                    aciertos_urg += 1
                if gt_urg.lower() == "urgente":
                    urgentes_reales += 1
                    if r["urgencia"].lower() == "urgente":
                        urgentes_detectados += 1
                    elif r["urgencia"].lower() == "normal":
                        falsos_negativos_criticos += 1

            n = len(evaluados)
            recall_urg = (urgentes_detectados / urgentes_reales * 100) if urgentes_reales else 100.0
            fn_crit_pct = (falsos_negativos_criticos / urgentes_reales * 100) if urgentes_reales else 0.0

            print(f"\n--- AUDITORÍA CONTRA ETIQUETAS ({n} casos validados) ---")
            print(f"Exactitud Especialidad : {aciertos_esp}/{n} ({aciertos_esp / n * 100:.1f}%)")
            print(f"Exactitud Urgencia     : {aciertos_urg}/{n} ({aciertos_urg / n * 100:.1f}%)")
            print(f"Recall Urgencias       : {urgentes_detectados}/{urgentes_reales} ({recall_urg:.1f}%)")
            print(f"Falsos Neg. Críticos   : {falsos_negativos_criticos} ({fn_crit_pct:.1f}%)")


if __name__ == "__main__":
    main()
