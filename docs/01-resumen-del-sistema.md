# 01 · Resumen del sistema

## El problema

Mollendo y la provincia de Islay están junto a grandes proyectos (puerto de Matarani hoy, **Megapuerto de Corío** como horizonte futuro). Esas empresas necesitan alimentación, transporte, hospedaje, mantenimiento, limpieza, etc. Pero:

1. **Invisibilidad:** la información de los negocios locales está dispersa (redes, recomendaciones, registros aislados). La empresa no los encuentra y contrata afuera.
2. **Escala:** ningún negocio pequeño alcanza solo un volumen grande (ej. **300 raciones diarias**). El restaurante más grande de la demo produce 120.
3. **Requisitos desconocidos:** el proveedor no sabe qué le falta (BPM, carnet de sanidad, SCTR…) para venderle a una gran empresa.

Resultado: los beneficios de la inversión se van a empresas externas.

## La solución

Una plataforma B2B con dos usuarios:

| Usuario | Qué hace en la plataforma |
| :-- | :-- |
| **Empresa contratante** (cliente pagador) | Publica una necesidad con cantidad, presupuesto, plazo de pago y requisitos obligatorios. Recibe proveedores recomendados —solos o agrupados— y les pide cotización. |
| **Proveedor local** (MYPE) | Declara su capacidad, precio, certificaciones y si acepta trabajar en grupo. Recibe oportunidades, ve qué requisitos le faltan y acepta o rechaza solicitudes. |

### Lo que la hace diferente: matching colaborativo

Un directorio solo muestra contactos. Corío Conecta **calcula** la mejor combinación:

```
Necesidad: 300 raciones/día en Mollendo (requiere BPM + carnet de sanidad)

  Catering Express (350)  ✗ descartado: no tiene BPM
  Puerto Bravo     (120)  ✓
  Sabores de Islay (100)  ✓
  Comedor Marino   ( 80)  ✓  …

  Ninguno llega solo → el algoritmo arma el consorcio óptimo:
  120 + 100 + 80 = 300   ·  100% cobertura  ·  0 excedente  ·  3 socios
```

La propuesta **no es un contrato**: es una invitación a cotizar que cada proveedor acepta o rechaza.

## Módulos (qué ve el usuario)

| Pantalla | Para | Qué muestra |
| :-- | :-- | :-- |
| Landing | Todos | Mollendo hoy → horizonte Corío, botón de demo de 300 raciones. |
| Ingreso / Modo demo | Todos | Login por rol o entrada en 1 clic con cuentas de prueba. |
| Panel Empresarial | Empresa | KPIs, lista de demandas con filtros por estado y asistente de 3 pasos para publicar una nueva necesidad. |
| Matching | Empresa | Embudo de decisión (evaluados → cumplen requisitos → cubren solos → solución), veredicto con la ecuación del consorcio, comparador de alternativas, proveedores individuales con su puntaje explicado y descartados con el motivo. Asistente IA opcional. |
| Proveedores Locales | Empresa | Directorio en **tabla** (10 por página, ordenable), **grilla** o **por categoría** (filas horizontales), con chips de categoría y ficha lateral de detalle. |
| Panel del Proveedor | Proveedor | Perfil editable, nivel de preparación y oportunidades compatibles. |
| Diagnóstico de Brechas | Ambos | Por cada requisito: Cumplido / No cumplido / Información desconocida, más acciones recomendadas. |
| Solicitudes y Contacto | Ambos | Bandeja de cotizaciones (individuales y de consorcio), estados y mensajes. |
| Observatorio Territorial | Ambos | Oferta vs. demanda por categoría y distrito, brechas frecuentes (solo datos de la plataforma). |

## Principios de honestidad del MVP

- Los datos de la demo están marcados como **Datos demostrativos**.
- Los perfiles son **Información declarada**: no se simulan consultas a SUNAT ni certificaciones falsas (eso es la Fase 2).
- Las agrupaciones son **sugerencias no vinculantes**.
- El Megapuerto de Corío se presenta siempre como **proyección futura**, no como algo construido.
- La transparencia del plazo de pago se alinea a la **Ley N.° 31362** (pago a MYPES en máximo 30 días).

## Modelo de negocio (resumen)

B2B **freemium**: el proveedor local se registra gratis; la empresa contratante paga por funciones avanzadas (matching colaborativo, reportes, verificación). Socios estratégicos: Municipalidad de Islay, gremios, UNSA Filial Mollendo. Piloto propuesto: enero–marzo 2027 en Mollendo. Replicable en otros territorios portuarios (Matarani, Chancay).
