---
name: ai-decision-ux-copilot
description: >-
  Define la arquitectura del Asistente Ejecutivo de Decisión con Gemini Flash (SDK oficial
  google-genai + Interactions API con salida estructurada y respaldo analítico local sin alucinar)
  y las reglas de simplicidad UI/UX con revelación progresiva para Islay Connect. Activar al
  construir o mejorar asistentes IA de decisión, simplificar pantallas densas o pulir la UX.
---

# Islay Connect — Copiloto IA de Decisión y Simplicidad UX

Usa esta skill para ofrecer soporte real de toma de decisiones a empresas contratantes sin saturar la pantalla ni inventar cifras fuera del motor algorítmico.

## 1. Arquitectura del Asistente Ejecutivo con Gemini Flash

### Reglas de Integración con Gemini API (`google-genai`)
- Usar exclusivamente el SDK oficial **`google-genai`** y la **`Interactions API`** (`client.interactions.create`), nunca SDKs heredados (`google-generativeai`).
- Modelo predeterminado rápido y económico: **`gemini-3.1-flash-lite`** (configurable mediante `GEMINI_MODEL`, compatible con `gemini-3.5-flash-lite` o `gemini-4-hydrogen`).
- **Cero alucinaciones numéricas (Grounding estricto):**
  1. Ejecutar **primero** los motores determinísticos reales (`run_individual_matching`, `run_collaborative_matching`, `diagnose_supplier_gaps`).
  2. Pasar a Gemini **únicamente** los resultados verificados del motor (puntajes `0–100`, cuotas `120 + 100 + 80 = 300`, costos en `S/`, plazos Ley N.° 31362 y proveedores excluidos por filtro duro).
  3. Exigir salida estructurada (`response_format=DecisionBrief.model_json_schema()`) y `store=False` para privacidad.
  4. Prohibir en `system_instruction` inventar proveedores, certificaciones SUNAT, precios o garantías contractuales.
- **Resiliencia y transparencia de modo (`live_gemini` vs. `local_analytical`):**
  - Leer `GEMINI_API_KEY` desde entorno o encabezado seguro de sesión `X-Gemini-Api-Key` (nunca registrar ni exponer la clave).
  - Si no hay `GEMINI_API_KEY` configurada o no hay red en el auditorio, responder con un **resumen ejecutivo determinístico** construido sobre los mismos datos reales y etiquetar honestamente el modo activo (`Gemini 3.1 Flash · En vivo` vs. ` Síntesis Analítica Local · Conecta GEMINI_API_KEY para Gemini 3.1 Flash`).

## 2. Reglas de Simplicidad Visual y Revelación Progresiva (Anti-Saturación)
1. **Regla de 3 segundos:** Al entrar a una vista de evaluación, la empresa debe entender en 3 segundos:
   - **Cuál es el veredicto** (cobertura individual disponible, consorcio colaborativo recomendado o brecha sin solución).
   - **Cuál es la mejor opción** (costo estimado vs. presupuesto, cobertura `%` y cantidad de socios).
   - **Cuál es la siguiente acción** (un único botón primario claro).
2. **Máximo 3–4 señales por tarjeta en primer plano:**
   - Mostrar en superficie: Nombre/Distrito, Aporte (`120 raciones · 40%`), Compatibilidad y CTA.
   - Mover el desglose técnico de las 6 variables (`25/25/20/15/10/5`) y el detalle de proveedores excluidos por filtro duro a **bloques desplegables a 1 clic** (*progressive disclosure*).
3. **Tipografía y calma visual (`baseline-ui`):**
   - `text-balance` en titulares, `text-pretty` en párrafos y `tabular-nums` en todas las cifras y montos `S/`.
   - Limitar pills/badges a los estrictamente necesarios por tarjeta (evitar filas de 5 etiquetas compitiendo por atención).
   - Preguntas rápidas sugeridas en 1 clic para el Copiloto (*"¿Por qué conviene esta agrupación?"*, *"¿Qué riesgo debo cuidar?"*, *"¿Por qué se excluyó al proveedor de mayor capacidad?"*).
