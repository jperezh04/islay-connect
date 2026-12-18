---
trigger: always_on
---

# CORÍO CONECTA — Arquitectura, Stack y Flujo de Desarrollo

## Stack Tecnológico Acordado
- **Estilo:** Monolito modular ejecutable localmente con comandos simples (Windows PowerShell). Sin microservicios ni Docker como requisito.
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Lucide React + Recharts. Idioma 100% español, moneda soles peruanos (`S/`).
- **Backend:** Python + FastAPI + Pydantic + SQLAlchemy + API REST documentada automáticamente en Swagger/OpenAPI.
- **Base de datos:** SQLite para el MVP, con modelos SQLAlchemy y migración/inicialización limpios preparados para migrar a PostgreSQL sin reescribir consultas.

## Organización Modular Obligatoria
- **Backend (`backend/app/`):** `routers`, `models`, `schemas`, `services`, `algorithms`, `database`, `seed`.
- **Frontend (`frontend/src/`):** `components`, `pages`, `layouts`, `hooks`, `services`, `types`, `utils`.
- Mantener la lógica de negocio, validaciones de dominio, cálculos de matching y agregaciones del Observatorio estrictamente en backend (nunca en componentes React ni en `localStorage`).

## Seguridad y Calidad de Código
- Si se implementa autenticación, usar **contraseñas hasheadas** (ej. bcrypt/Argon2/PBKDF2 seguro) y sesiones/tokens seguros; incluir accesos rápidos de **Modo Demo** para presentación en < 3 minutos.
- Validar todos los inputs con Pydantic; proteger endpoints por rol (`supplier` vs. `company`) y propiedad del recurso.
- **Cero deuda técnica:** Prohibido dejar botones sin funcionamiento, alertas estáticas simulando operaciones reales, `TODO`s, código muerto o `console.log` huérfanos.

## Flujo Obligatorio de Trabajo
1. Inspeccionar el repositorio y entorno antes de modificar archivos.
2. Definir arquitectura y contratos antes de cambios mayores.
3. Implementar de punta a punta con persistencia real en SQLite.
4. Ejecutar pruebas automatizadas (registro, demandas, matching individual, matching colaborativo, filtros obligatorios y casos sin solución).
5. Levantar backend y frontend, verificar todos los flujos y botones en navegador real y confirmar persistencia tras reinicio.
6. Documentar instalación, comandos exactos para Windows PowerShell, credenciales demo y limitaciones conocidas en `README.md`.
