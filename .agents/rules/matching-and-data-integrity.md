---
trigger: always_on
---

# CORÍO CONECTA — Reglas del Motor de Matching e Integridad de Datos

## Motor de Matching Individual (Módulo E)
- Puntuación explicable de **0 a 100** con ponderación oficial:
  - **Categoría y servicio:** `25%`
  - **Capacidad operativa:** `25%`
  - **Requisitos y certificaciones:** `20%`
  - **Ubicación:** `15%`
  - **Experiencia:** `10%`
  - **Disponibilidad:** `5%`
- **Filtro duro obligatorio:** Las condiciones obligatorias de una demanda actúan como filtro excluyente y **jamás** pueden compensarse con una puntuación alta en las demás variables.
- Toda evaluación debe devolver el desglose explícito por variable para que el usuario entienda exactamente por qué se obtuvo esa puntuación.

## Motor de Matching Colaborativo (Módulo F)
- Debe ejecutarse de forma **algorítmica real** (programación dinámica, branch-and-bound o búsqueda combinatoria acotada), nunca aleatoria ni como suma ingenua sin validar condiciones.
- Antes de combinar proveedores, el motor debe:
  1. Filtrar por categoría compatible.
  2. Excluir a quienes incumplan cualquier requisito obligatorio.
  3. Excluir a quienes no acepten colaborar (`accepts_collaboration = false`) o no estén disponibles.
- Función de optimización al ordenar combinaciones viables (`capacidad_conjunta >= demanda`):
  1. **Menor número de proveedores (`k`).**
  2. **Menor excedente de capacidad** (`capacidad_conjunta - demanda`).
  3. **Mayor score grupal ponderado** de compatibilidad de sus integrantes.
- Devolver múltiples alternativas cuando existan, con aporte individual, capacidad conjunta, cobertura (`%`), excedente y compatibilidad de cada integrante; si no hay solución viable, devolver la brecha exacta.

## Diagnóstico de Brechas y Transparencia Bilateral (Módulo G)
- Distinguir estrictamente tres estados por requisito:
  - `passed`: Requisito cumplido.
  - `failed`: Requisito no cumplido.
  - `unknown`: Información desconocida / no registrada (nunca asumir incumplimiento por ausencia de dato).
- Transparencia del comprador: exponer condiciones de pago declaradas (plazo de pago en días, indicador informativo de alineación a **Ley N.° 31362 ≤ 30 días** o **Pronto Pago ≤ 15 días**, adelanto) y nunca inventar puntajes reputacionales cuando no existen operaciones cerradas (`n = 0` -> *"Sin historial operativo aún"*).
