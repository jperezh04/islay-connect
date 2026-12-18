---
name: e2e-demo-verification
description: >-
  Establece el protocolo obligatorio de pruebas automatizadas (pytest + TypeScript/Vite build),
  verificación de todos los flujos y botones en navegador real, prueba de persistencia tras
  reinicio y entrega del README para Windows PowerShell de CORÍO CONECTA. Activar antes de cerrar
  cualquier incremento relevante o declarar terminado el MVP.
---

# CORÍO CONECTA — Pruebas, Verificación E2E y Entrega del MVP

Usa esta skill para demostrar con evidencia ejecutada que CORÍO CONECTA funciona de punta a punta y está listo para presentarse en Innovathon Mollendo 2026.

## 1. Batería de Pruebas Automatizadas Obligatorias

### Backend (`pytest`)
Confirmar que pasen al 100% pruebas automatizadas para los 6 pilares exigidos:
1. **Registro de proveedores y empresas** (validación de RUC/campos, password hasheado, persistencia en SQLite, `verification_status = 'declared'`).
2. **Creación y gestión de demandas** (estados válidos, requisitos obligatorios, plazo de pago).
3. **Matching individual** (ponderación exacta `25/25/20/15/10/5`, desglose explicable, redondeo consistente).
4. **Matching colaborativo** (escenario `300` raciones con `120 + 100 + 80` y `50` extra -> elige `{120, 100, 80}` con `k = 3` y `excedente = 0`, respeta `accepts_collaboration`).
5. **Exclusión por requisitos obligatorios** (proveedor de `350` raciones sin BPM queda excluido pese a tener alta capacidad).
6. **Casos sin agrupaciones viables + Diagnóstico de brechas** (brecha de capacidad, bloqueo regulatorio donde nadie tiene la certificación, y distinción `passed` / `failed` / `unknown`).

### Frontend (`TypeScript` + Build)
- Ejecutar `npm run build` (incluyendo verificación `tsc`) sin errores de compilación ni warnings bloqueantes.

## 2. Verificación E2E en Navegador Real (Secuencia de Demo < 3 Minutos)
Levantar backend (`uvicorn`) y frontend (`vite`) localmente y recorrer en navegador real comprobando cero errores de consola y cero HTTP `500`:

1. **Landing Page:** Verificar branding `CORÍO CONECTA`, eslogan, ausencia de emojis, CTAs funcionales y vista responsive (`1440px` y `375px`).
2. **Modo Demo — Proveedor:** Clic en `Explorar como proveedor` -> revisar perfil de *Restaurante Puerto Bravo* (`120` raciones/día, etiqueta `Información declarada`), diagnóstico de brechas y solicitudes recibidas.
3. **Modo Demo — Empresa + Escenario 300 raciones:** Clic en `Explorar como empresa` -> abrir o cargar el escenario de `300` raciones diarias en Mollendo.
4. **Matching Individual:** Clic en `Ejecutar matching` -> comprobar que ningún proveedor elegible cubre los 300 solo y que el proveedor sin BPM aparece excluido con explicación clara.
5. **Matching Colaborativo:** Clic en `Buscar agrupación colaborativa` -> comprobar recomendación #1 (`120 + 100 + 80 = 300`, `100%` cobertura, `0` excedente, desglose por integrante y nota no vinculante).
6. **Envío de solicitud de cotización y verificación bilateral:** Clic en `Solicitar cotización` -> cambiar a cuenta del proveedor y confirmar que la solicitud aparece y se puede `Aceptar` o `Rechazar`.
7. **Observatorio Económico Territorial:** Comprobar que los números de KPIs y gráficos Recharts coinciden exactamente con `/api/v1/observatory/summary` y muestran el aviso de datos demostrativos de plataforma.
8. **Prueba de persistencia real:** Crear un registro nuevo (demanda o proveedor), reiniciar el backend y confirmar que el registro persiste en SQLite.

## 3. Entregable Obligatorio (`README.md`)
Antes de cerrar el MVP, verificar que `README.md` incluya:
- Requisitos previos (Python, Node.js).
- Comandos exactos paso a paso para **Windows PowerShell** (crear `.venv`, instalar dependencias, inicializar/sembrar SQLite, levantar backend y frontend).
- Tabla de **credenciales demo** (proveedores y empresas) y guía rápida de la demo en < 3 minutos.
- URL de Swagger/OpenAPI (`http://localhost:8000/docs`).
- **Limitaciones conocidas del MVP** (datos demostrativos, verificación documental pendiente sin integración SUNAT, flujo interno sin pasarela de pagos ni mensajería externa).
