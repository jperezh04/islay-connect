---
name: corio-conecta-context
description: >-
  Proporciona el contexto funcional, modelo de negocio, marco legal peruano (Ley 31362 y 29623),
  los 9 módulos del MVP (A–I), escenario demostrativo principal y límites éticos de CORÍO CONECTA
  (Innovathon Mollendo 2026). Activar al planificar funcionalidades, redactar copys de UI/pitch,
  evaluar alcance del MVP o alinear decisiones de producto.
---

# CORÍO CONECTA — Contexto de Producto, Negocio y Alcance

Usa esta skill para alinear cualquier decisión de arquitectura, diseño, datos o narrativa con los objetivos y límites reales de **CORÍO CONECTA** en Mollendo (Islay, Arequipa, Perú).

Para la especificación completa de los 9 módulos y criterios de aceptación, consulta [master-spec.md](./references/master-spec.md).

## 1. Propuesta de Valor y Diferenciador
- **Eslogan:** *"Conectamos capacidades locales con grandes oportunidades"*.
- **Mensaje principal:** *"El desarrollo de Mollendo comienza conectando lo que tenemos con lo que necesitamos"*.
- **Diferenciador real:** **Matching Colaborativo algorítmico** (NO un marketplace tradicional). Cuando ningún proveedor local cubre solo una demanda grande (ej. `300` raciones/día), el sistema agrupa algorítmicamente a varios proveedores locales elegibles (`120 + 100 + 80 = 300`) validando requisitos obligatorios.

## 2. Modelo de Negocio y Marco Legal Peruano (Para Copys y Diseño)
- **Proveedores locales (todos los rubros):** Registro y participación **siempre gratuitos** (freemium permanente para garantizar masa crítica).
- **Empresas contratantes:** Plan Starter piloto + suscripción **SaaS B2B** mensual/corporativa por gestión de demandas, matching colaborativo, filtros duros y trazabilidad de contratación local/RSE.
- **Instituciones / RSE (B2G):** Licenciamiento del **Observatorio Económico Territorial** (datos agregados/anonimizados para focalizar capacitaciones y cierre de brechas).
- **Respaldo legal peruano integrado en UX (informativo, sin asesoría legal vinculante):**
  - **Ley N.° 31362** (*D.S. N.° 120-2022-EF*): Pago máximo de facturas MYPE hasta **30 días calendario** (8 días para conformidad). Visibilizar en cada solicitud si la empresa declara plazo `≤ 30 días` o `Pronto Pago ≤ 15 días`.
  - **Ley N.° 29623** (*Factura Negociable*): Ruta futura (Fase 2) de alianza con factoring regulado para dar liquidez en 24–48 h a proveedores formales.
  - **Verificación por niveles:** En el MVP todo dato del proveedor es `Nivel 0 · Información declarada` (nunca simular consultas a SUNAT). En producción evoluciona a `SUNAT Activo/Habido + CIIU + REMYPE + Licencia Municipal de Islay`.

## 3. Los 9 Módulos del MVP (A–I)
- **A. Landing Page:** Identidad corporativa, problema como hipótesis, cómo funciona, matching colaborativo, beneficios bilaterales, CTAs proveedor/empresa y modo demo.
- **B. Autenticación y roles:** `Proveedor` y `Empresa contratante`, contraseñas hasheadas, sesiones seguras y botones de acceso demo inmediato.
- **C. Panel del proveedor:** Perfil completo (11 categorías), capacidad/unidad, precio en `S/`, certificaciones, disponibilidad, toggle `Acepta colaborar`, perfil de preparación, distinción `Declarado` vs. `Verificado` y solicitudes recibidas.
- **D. Panel empresarial:** Perfil organizacional, creación de demandas con requisitos obligatorios, plazo de pago declarado, estados (`Borrador`, `Publicada`, `En evaluación`, `En negociación`, `Cerrada`), matching y contacto.
- **E. Motor de Matching Individual:** Score explicable `0–100` (`25/25/20/15/10/5`) + filtro duro obligatorio.
- **F. Motor de Matching Colaborativo:** Combinatoria optimizada (mínimo `k`, menor excedente, mayor score grupal), alternativas y brecha si no hay solución.
- **G. Diagnóstico de Brechas:** Separa `passed`, `failed` y `unknown` + recomendación accionable.
- **H. Observatorio Económico Territorial:** Gráficos Recharts sobre datos de plataforma con aviso visible de que no son estadísticas oficiales de Mollendo.
- **I. Solicitudes y Contacto:** Flujo interno de cotización/contacto (enviar, aceptar, rechazar, actualizar estado).

## 4. Verificación de Alcance antes de Implementar
- [ ] ¿Se respeta que el Megapuerto de Corío es un proyecto futuro y no operativo?
- [ ] ¿Todos los datos semilla están etiquetados como `Demostrativos`?
- [ ] ¿Se distingue `Información declarada` de `Verificada documentalmente`?
- [ ] ¿Toda la demostración se puede recorrer en menos de 3 minutos?
