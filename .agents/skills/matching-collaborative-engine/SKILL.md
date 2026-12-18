---
name: matching-collaborative-engine
description: >-
  Define la especificación matemática exacta, el algoritmo de Matching Individual (0–100 con
  filtros duros), el algoritmo combinatorio de Matching Colaborativo y el motor de Diagnóstico
  de Brechas de CORÍO CONECTA. Activar al diseñar, implementar, optimizar o probar
  backend/app/algorithms/ y los servicios de evaluación comercial.
---

# CORÍO CONECTA — Motor de Matching Individual, Colaborativo y Brechas

Usa esta skill para implementar `backend/app/algorithms/` de forma determinística, matemáticamente verificable y 100% explicable.

## 1. Matching Individual (Módulo E)

### Fórmula Ponderada Oficial (`0.00` a `100.00`)
$$S = 0.25\,C_{\text{cat}} + 0.25\,C_{\text{cap}} + 0.20\,C_{\text{req}} + 0.15\,C_{\text{ubi}} + 0.10\,C_{\text{exp}} + 0.05\,C_{\text{disp}}$$

Cada componente $C_i \in [0, 100]$:
1. **Categoría y servicio (`25%`):**
   - Misma categoría económica: base `70%` + coincidencia de palabras clave/productos con la necesidad hasta `+30%` (si categoría y servicio/producto coinciden exactamente = `100%`).
   - Categoría distinta: `0%` (y no elegible para la demanda).
2. **Capacidad operativa (`25%`):**
   - Si las unidades son compatibles (ej. `raciones/día`): `min(supplier.max_capacity / demand.required_quantity, 1.0) * 100`.
   - En evaluación **dentro de una agrupación colaborativa**, la capacidad contra su cuota asignada (`assigned_quantity <= max_capacity`) se reporta aparte (`group_fit_score`) manteniendo siempre visible el `individual_score` original para trazabilidad exacta.
3. **Requisitos y certificaciones (`20%`):**
   - Evaluar cada requisito de la demanda contra el proveedor en tres estados: `passed`, `failed`, `unknown`.
   - **Filtro duro:** Si **cualquier** requisito con `is_mandatory = true` resulta `failed` o `unknown` (no acreditado para un obligatorio), marcar `eligible = false` y registrar el motivo exacto en `exclusion_reasons`. Un proveedor con `eligible = false` **NUNCA** entra al ranking elegible ni al matching colaborativo, sin importar cuán alto sea su puntaje en las otras variables.
   - Puntaje `C_req`: porcentaje de requisitos cumplidos (`passed / total_requirements * 100`; si la demanda no tiene requisitos específicos = `100%`).
4. **Ubicación (`15%`):**
   - Mismo distrito (ej. `Mollendo` == `Mollendo`): `100%`.
   - Misma provincia (`Islay`, ej. `Matarani`, `Mejía`, `Punta de Bombón`): `70%`.
   - Misma región (`Arequipa`): `40%`.
   - Otra región: `10%`.
5. **Experiencia (`10%`):**
   - Escala determinística sobre años declarados (ej. `min(experience_years / 5, 1.0) * 100`, o contra años mínimos pedidos por la demanda si existen).
6. **Disponibilidad (`5%`):**
   - `immediate` / `available`: `100%`; `partial` / `scheduled`: `60%`; `unavailable`: `0%` (y excluye de colaboración).

### Salida Explicable Obligatoria
Retornar por cada proveedor: `eligible`, `covers_individually`, `individual_score` (redondeado a 2 decimales), `breakdown` con `{ factor, weight, raw_score, weighted_points, detail }`, `exclusion_reasons[]` y `gap_diagnosis`.

## 2. Matching Colaborativo (Módulo F)

### Pre-filtrado Estricto
Solo participan proveedores que cumplan **todas** estas condiciones:
1. Categoría compatible y unidad compatible con la demanda.
2. `eligible == true` (pasa **todos** los requisitos obligatorios — filtro duro).
3. `accepts_collaboration == true`.
4. `availability != 'unavailable'` y `max_capacity > 0`.

### Algoritmo Combinatorio (Branch-and-Bound / Búsqueda Optimizada)
Sea $D$ la demanda requerida y $P = \{p_1, \dots, p_n\}$ los proveedores elegibles ordenados por `(max_capacity DESC, individual_score DESC)`:
1. **Corte rápido de imposibilidad:** Si $\sum_{i=1}^n cap(p_i) < D$, no existe solución viable -> retornar `viable: false`, `max_achievable_capacity`, `capacity_gap = D - sum`, `blocking_summary` (distinguiendo si faltó capacidad o si los candidatos fallaron certificaciones obligatorias).
2. **Búsqueda de combinaciones óptimas** (tamaño `k` desde `2` hasta `min(len(P), max_group_size=5)`):
   - Explorar subconjuntos viables con poda (*branch-and-bound*): si la suma actual más los mayores restantes no alcanza $D$, podar; si ya tenemos suficientes soluciones con mejor `(k, excedente)` o si la suma actual ya excede demasiado sin aportar nuevo mínimo, podar.
   - Para cada combinación viable $G$ con $\sum_{p \in G} cap(p) \ge D$:
     - `group_size = len(G)`
     - `combined_capacity = sum(cap(p))`
     - `surplus = combined_capacity - D`
     - `coverage_pct = 100.0` (y `raw_capacity_ratio = round(combined_capacity / D * 100, 1)`)
     - Calcular aporte asignado por proveedor (si hay excedente `> 0`, asignar proporcionalmente o rellenar hasta `D` respetando `assigned <= cap(p)` para mostrar claramente `assigned_quantity` vs `max_capacity`).
     - `group_score`: promedio ponderado por aporte del score operativo de cada integrante dentro del grupo.
3. **Ordenamiento de alternativas recomendadas (Top 3):**
   Ordenar estrictamente por tupla ascendente:
   `(group_size ASC, surplus ASC, -group_score DESC)`
   - En el escenario demo (`D = 300`, `A=120, B=100, C=80, D=50`):
     - `{A, B, C}` tiene `(k=3, surplus=0)` -> **gana como Alternativa #1** frente a `{A, B, C, D}` `(k=4, surplus=50)`.
4. **Cláusula obligatoria en la respuesta:** `is_binding_contract: false` y `disclaimer: "Agrupación sugerida algorítmicamente. No crea compromisos legales ni contratos automáticos."`

## 3. Diagnóstico de Brechas (Módulo G)
Para cada par `(supplier, demand)` generar una lista estructurada diferenciando:
- **`passed`:** Qué requisitos y criterios cumple hoy.
- **`failed`:** Requisitos explícitamente incumplidos (ej. capacidad `120 < 300` o certificación requerida no poseída).
- **`unknown`:** Datos no completados por el proveedor (ej. SCTR no registrado) — **nunca** etiquetar `unknown` como `failed`.
- **`recommended_actions[]`:** Mensajes concretos en español (ej. *"Tu capacidad de 120 raciones/día no cubre los 300 individualmente, pero calificas para una agrupación colaborativa"*, *"Registra tu certificación BPM para desbloquear esta demanda"*).

## 4. Casos de Prueba Unitarios Obligatorios (`pytest`)
1. Escenario 300 raciones (`120 + 100 + 80`, más `50` adicional) -> nadie cubre solo; Alternativa #1 = `{A, B, C}` con `surplus = 0`.
2. Exclusión por requisito obligatorio -> proveedor con `350` raciones sin BPM queda excluido (`eligible = false`) tanto en individual como en colaborativo.
3. Proveedor con `accepts_collaboration = false` -> puede aparecer en individual si aplica, nunca en colaborativo.
4. Demanda donde ningún proveedor cumple certificación obligatoria -> `viable = false` con explicación explícita de bloqueo regulatorio.
5. Demanda cuya capacidad total elegible es menor a la solicitada -> `viable = false` reportando la brecha exacta en unidades.
6. Diagnóstico de brechas -> distingue correctamente `passed`, `failed` y `unknown`.
