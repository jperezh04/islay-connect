# 03 · Algoritmos de matching

El sistema decide en cuatro pasos. Son los mismos que muestra el **embudo de decisión** en la pantalla de Matching.

```
 PASO 1            PASO 2                    PASO 3                PASO 4
 Evaluados   →   Filtro duro          →   ¿Alguien cubre    →   Solución
 (misma          (requisitos               el 100% solo?         individual o
 categoría)       obligatorios)                                   consorcio óptimo
```

## Paso 1–2 · Filtro duro

Antes de puntuar, se **excluye** a quien no cumple algo obligatorio, aunque tenga mucha capacidad:

- Requisito obligatorio incumplido o sin información declarada (ej. *Certificación BPM vigente*).
- Unidad de medida incompatible (ej. `toneladas/mes` frente a `raciones/día`).
- Proveedor marcado como no disponible.

Solo se evalúan proveedores de la misma categoría de la demanda.

Cada exclusión guarda su motivo, que se muestra en la pestaña **Descartados** (transparencia). En la demo, *Catering Express del Sur* (350 raciones) queda fuera por no tener BPM.

## Paso 3 · Puntaje individual (0–100)

Cada proveedor elegible recibe un puntaje explicable con seis criterios:

| Criterio | Peso | Qué mide |
| :-- | --: | :-- |
| Categoría y servicio | 25% | Coincidencia con lo que se pide |
| Capacidad | 25% | Qué parte de la cantidad requerida cubre |
| Requisitos | 20% | Requisitos (incluidos los deseables) cumplidos |
| Ubicación | 15% | Mismo distrito (100) > provincia de Islay (70) > región (40) > fuera (10) |
| Experiencia | 10% | Años de experiencia (5+ años = máximo) |
| Disponibilidad | 5% | Inmediata, parcial o no disponible |

En la pantalla, “¿Por qué este puntaje?” muestra el aporte de cada criterio. Si algún proveedor cubre el 100% solo, se recomienda directamente.

## Paso 4 · Matching colaborativo (consorcio)

Si nadie cubre solo, se buscan **combinaciones** de proveedores elegibles que **acepten colaborar**.

**Algoritmo:** búsqueda combinatoria con poda (*branch-and-bound*) sobre los candidatos ordenados, con un máximo de 5 socios por grupo. Una rama se abandona cuando ya no puede mejorar a la mejor solución encontrada.

**Orden de preferencia** (estricto, en este orden):

1. **Menos socios** — coordinar 3 es más fácil que coordinar 5.
2. **Menor excedente** — capacidad sumada lo más cerca posible de la meta.
3. **Mayor score grupal** — promedio ponderado de compatibilidad de los integrantes.

Se devuelven varias alternativas ordenadas (pantalla: comparador “Opción #1 Óptima, #2…”).

**Reparto de cuotas:** si la suma coincide exactamente con la meta, cada uno aporta toda su capacidad. Si hay excedente, se prorratea sin superar la capacidad de nadie. Así la cotización conjunta suma exactamente lo requerido.

**Sin solución:** si la capacidad elegible total no alcanza, el sistema lo dice y muestra la **brecha** (requerido – disponible), en vez de inventar un resultado.

### Ejemplo de la demo

| | Capacidad | Cuota | Aporte |
| :-- | --: | --: | --: |
| Restaurante Puerto Bravo | 120 | 120 | 40% |
| Catering Sabores de Islay | 100 | 100 | 33.3% |
| Comedor Marino Mollendo | 80 | 80 | 26.7% |
| **Total** | **300** | **300** | **100%** · excedente 0 · score grupal 95.9 |

## Diagnóstico de brechas

Para cada par proveedor–demanda, cada requisito queda en uno de tres estados:

- **Cumplido**
- **No cumplido** → con una acción recomendada para cerrarlo.
- **Información desconocida** → el proveedor no lo declaró. En requisitos deseables (ej. *Póliza SCTR*) no se trata como incumplimiento; en obligatorios, sí impide entrar al cálculo hasta que se declare.

## Asistente de decisión (IA)

Opcional y bajo demanda. Resume la mejor estrategia (individual, colaborativa o cerrar brechas), razones, riesgo y siguiente paso. Usa **Gemini** si hay `GEMINI_API_KEY`; si no, una **síntesis local determinística**, para que la demo nunca falle sin internet.
