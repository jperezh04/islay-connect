---
name: ui-ux-b2b-observatory
description: >-
  Define el sistema de diseño SaaS B2B (Linear/Stripe/Vercel), tokens de color, componentes clave
  de matching colaborativo, diagnóstico de brechas y visualizaciones Recharts del Observatorio
  Económico Territorial para CORÍO CONECTA. Activar al construir vistas, estilos Tailwind,
  componentes shadcn/ui o gráficos.
---

# CORÍO CONECTA — Sistema Visual SaaS B2B y Observatorio

Usa esta skill para que la interfaz se sienta como una **startup SaaS B2B real** (Linear, Stripe Dashboard, Vercel, Notion) y permita entender el valor del producto en menos de 3 minutos.

## 1. Tokens Visuales Oficiales
- **Primario (Azul marino):** `#0F2744` (hover `#132E52`) — headers, acciones principales, autoridad B2B.
- **Secundario territorial (Verde petróleo):** `#0E5A5A` (hover `#136F63`) — identidad Mollendo/sostenibilidad, acciones territoriales.
- **Acento innovación (Turquesa):** `#06B6D4` / `#14B8A6` — indicadores de Matching Colaborativo, badges algorítmicos, barras de cobertura.
- **Neutros limpios:** Canvas `#F8FAFC`, Superficies `#FFFFFF`, Bordes `1px solid #E2E8F0`, Texto primario `#0F172A`, Texto secundario `#475569`.
- **Semántica estricta (sin saturar):**
  - `Cumplido` / `Aceptada`: verde esmeralda sobrio (`#059669` / fondo `#ECFDF5`).
  - `No cumplido` / `Excluido por filtro duro`: rojo sobrio (`#DC2626` / fondo `#FEF2F2`).
  - `Información desconocida`: gris pizarra (`#475569` / fondo `#F1F5F9`).
  - `Datos demostrativos` / `En evaluación`: ámbar limpio (`#B45309` / fondo `#FFFBEB`).
- **Iconografía:** Exclusivamente **Lucide React** (tamaños `16px–20px`, trazo consistente). **Cero emojis en toda la interfaz.**

## 2. Componentes Estrella que Deben Brillar en la Demo

### A. Tarjeta de Matching Explicable (Individual)
- Encabezado compacto: Nombre comercial, distrito, badge `Información declarada` (nunca `Verificado` en datos demo), score en tipografía `tabular-nums` (`83.0 / 100`) y badge de elegibilidad.
- Desglose visual desplegable o en barras finas de los 6 criterios (`Categoría 25%`, `Capacidad 25%`, `Requisitos 20%`, `Ubicación 15%`, `Experiencia 10%`, `Disponibilidad 5%`).
- Para proveedores excluidos: sección diferenciada *"Excluidos por requisitos obligatorios"* mostrando exactamente qué requisito falló (ej. `Falta certificación BPM vigente`) para probar transparencia del filtro duro.

### B. Tarjeta de Agrupación Colaborativa (El "Momento Wow")
- Barra superior de métricas clave: `Capacidad conjunta (300 / 300 raciones)`, `Cobertura (100%)`, `Excedente (0)`, `Integrantes (3 proveedores)`, `Compatibilidad grupal (95.9 / 100)`.
- **Barra horizontal segmentada proporcional:** Muestra visualmente el aporte de cada proveedor (`40% Puerto Bravo · 120` | `33.3% Sabores de Islay · 100` | `26.7% Comedor Marino · 80`).
- Selector de alternativas (`Alternativa #1 recomendada` | `Alternativa #2`), nota visible de que la agrupación no crea contrato automático, y botón funcional **`Solicitar cotización a la agrupación`**.

### C. Diagnóstico de Brechas (3 Estados Inconfundibles)
- Agrupar visualmente con iconos Lucide distintos:
  - `CheckCircle2` -> **Cumplido**
  - `XCircle` -> **No cumplido**
  - `HelpCircle` -> **Información desconocida / pendiente** (aclarando que no se asume incumplimiento)
- Bloque de *"Acciones recomendadas para mejorar compatibilidad"* en español claro y directo.

### D. Transparencia del Comprador y Observatorio Territorial (Recharts)
- En cada demanda, mostrar badge de plazo de pago (`Plazo: 15 días · Pronto Pago MYPE` o `30 días · Alineado Ley 31362`) y si ofrece adelanto.
- En el **Observatorio Económico Territorial**:
  - Banner superior permanente y legible: *"Indicadores calculados exclusivamente con registros de esta plataforma (datos demostrativos). No representan estadísticas oficiales de toda Mollendo."*
  - 4 KPIs compactos + gráficos **Recharts** responsivos (`ResponsiveContainer`): Oferta vs. Demanda por categoría, Distribución de proveedores por distrito, Estado de cobertura (individual, colaborativa, sin cobertura) y tabla de brechas más frecuentes.

## 3. Barra de Modo Demo (Flujo < 3 Minutos)
Incluir una barra o menú compacto siempre accesible (sin invadir el contenido) con acceso directo a:
- `Explorar como proveedor`
- `Explorar como empresa`
- `Cargar escenario de demostración (300 raciones)`
- Acceso rápido al `Observatorio Territorial`
