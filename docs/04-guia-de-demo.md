# 04 · Guía de demo (3 minutos)

Pensada para el pitch final (4 min de exposición + 3 min de preguntas). Antes de empezar, deja backend y frontend corriendo y abre `http://localhost:5173`.

## Guion

| # | Pantalla | Acción | Qué decir |
| --: | :-- | :-- | :-- |
| 1 | Landing | Alternar Mollendo hoy ↔ horizonte Corío. Clic en **“Probar escenario demo de 300 raciones”**. | “Cuando llegue la inversión, ¿quién le dará de comer a 300 trabajadores al día?” |
| 2 | Matching → embudo | Señalar los 4 pasos: 6 evaluados → 5 cumplen → **0 cubren solos** → 3 socios. | “Ningún negocio local llega solo. El más grande hace 120.” |
| 3 | Matching → veredicto | Mostrar la ecuación **120 + 100 + 80 = 300**. | “Juntos, sí. El algoritmo encontró el consorcio con menos socios y cero excedente.” |
| 4 | Pestaña Descartados | Mostrar *Catering Express (350)* excluido por falta de BPM. | “Tenía capacidad, pero no el requisito. Filtramos con transparencia.” |
| 5 | Matching | Clic en **“Cotizar con los 3”**. | “Una sola acción invita a los tres. No es un contrato: cada uno decide.” |
| 6 | Modo demo → Proveedor | Abrir **Solicitudes**, aceptar la cuota. Abrir **Diagnóstico de Brechas**. | “El proveedor ve su parte, el plazo de pago y qué le falta para crecer.” |
| 7 | Proveedores Locales | Cambiar entre **Tabla**, **Grilla** y **Por categoría**; abrir una ficha. | “La empresa ve la oferta local organizada por rubro en segundos.” |
| 8 | Observatorio | KPIs y gráficos. | “Y el municipio ve dónde falta oferta local para priorizar capacitación.” |

## Atajos útiles

- `http://localhost:5173/suppliers-directory?view=category` abre el directorio directamente por categoría.
- El bloque **Modo Demo** de la barra lateral cambia de rol en un clic.
- Si algo falla, recarga: la semilla se vuelve a cargar al reiniciar el backend.

## Preguntas probables del jurado

- **¿Los datos son reales?** Son demostrativos y están rotulados así. El piloto (ene–mar 2027) levantará datos reales con la Municipalidad y gremios.
- **¿Cómo verifican a los proveedores?** Hoy: información declarada. Fase 2: verificación por niveles (SUNAT activo/habido, REMYPE, licencia municipal).
- **¿Quién paga?** La empresa contratante (freemium B2B). El proveedor local entra gratis.
- **¿Y si no hay consorcio posible?** El sistema muestra la brecha de capacidad en vez de forzar un resultado.
