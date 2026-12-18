---
name: fullstack-corio-conecta
description: >-
  Define el flujo vertical de implementación (FastAPI + SQLAlchemy + Pydantic + React/Vite/TS +
  Tailwind + shadcn/ui) para CORÍO CONECTA, contratos REST, autenticación con Modo Demo y manejo
  de errores. Activar al estructurar el repositorio, crear endpoints API, integrar frontend con
  backend o construir cualquiera de los 9 módulos A–I.
---

# CORÍO CONECTA — Implementación Fullstack (Monolito Modular)

Usa esta skill para construir el backend FastAPI y el frontend React/Vite de extremo a extremo sin deuda técnica ni funciones simuladas.

## 1. Estructura del Proyecto

```text
backend/
├── app/
│   ├── main.py              # FastAPI app, CORS, startup seed opcional, OpenAPI metadata
│   ├── config.py            # Variables de entorno (.env)
│   ├── database.py          # Engine SQLAlchemy, SessionLocal, get_db, foreign_keys PRAGMA
│   ├── models/              # User, SupplierProfile, CompanyProfile, Demand, ContactRequest
│   ├── schemas/             # Pydantic v2 request/response contracts
│   ├── algorithms/          # individual_matching.py, collaborative_matching.py, gap_analysis.py
│   ├── services/            # auth_service, supplier_service, demand_service, observatory_service, contact_service
│   ├── routers/             # auth.py, suppliers.py, companies.py, demands.py, matching.py, contacts.py, observatory.py, demo.py
│   └── seed.py              # Semilla idempotente con 12+ proveedores, 3 empresas, 8 demandas
├── tests/                   # Pytest (algoritmos + endpoints + persistencia)
└── requirements.txt

frontend/
├── src/
│   ├── components/          # UI reutilizable (shadcn/ui primitives, ScoreBreakdown, GapList, DemoBanner)
│   ├── layouts/             # AppShell (sidebar + header + modo demo), PublicLayout
│   ├── pages/               # LandingPage, AuthPage, SupplierDashboard, CompanyDashboard, DemandMatchingPage, ObservatoryPage
│   ├── hooks/               # useAuth, useDemoMode, custom data hooks
│   ├── services/            # api.ts (cliente HTTP tipado + manejo uniforme de errores)
│   ├── types/               # Contratos TS 1:1 con schemas Pydantic
│   └── utils/               # Formateo S/, fechas, etiquetas de estado
├── package.json
└── vite.config.ts
```

## 2. Contratos API REST Principales (`/api/v1`)
- **Auth & Demo:**
  - `POST /api/v1/auth/register` (supplier o company)
  - `POST /api/v1/auth/login` (retorna JWT/token firmado + perfil)
  - `GET /api/v1/auth/me`
  - `POST /api/v1/demo/login/{role}` (`supplier` o `company` — acceso instantáneo sin memorizar claves)
  - `POST /api/v1/demo/load-scenario` (carga/resetea o devuelve el ID del escenario principal de 300 raciones listo para demostrar)
- **Proveedores:**
  - `GET /api/v1/suppliers` (filtros: categoría, distrito, acepta colaborar, búsqueda)
  - `GET /api/v1/suppliers/me` y `PUT /api/v1/suppliers/me`
  - `GET /api/v1/suppliers/me/opportunities` (demandas abiertas con score + diagnóstico de brechas)
  - `GET /api/v1/suppliers/me/readiness` (perfil de preparación empresarial)
- **Empresas y Demandas:**
  - `GET /api/v1/companies/me` y `PUT /api/v1/companies/me`
  - `GET /api/v1/demands` / `POST /api/v1/demands` / `GET /api/v1/demands/{id}` / `PATCH /api/v1/demands/{id}`
- **Motor de Matching y Brechas:**
  - `GET /api/v1/demands/{id}/matching/individual`
  - `GET /api/v1/demands/{id}/matching/collaborative`
  - `GET /api/v1/demands/{id}/gaps/{supplier_id}`
- **Solicitudes de Contacto / Cotización:**
  - `POST /api/v1/contacts` (individual o lote colaborativo para todos los integrantes de una agrupación recomendada)
  - `GET /api/v1/contacts` (filtradas automáticamente por el usuario autenticado)
  - `PATCH /api/v1/contacts/{id}/status` (`Aceptada`, `Rechazada`, `En negociación`)
- **Observatorio Económico Territorial:**
  - `GET /api/v1/observatory/summary` (filtros opcionales: `district`, `category`; devuelve totales, distribuciones, demanda cubierta vs. no cubierta, brechas frecuentes y metadatos `contains_demo_data: true` + `disclaimer`).

## 3. Reglas de Ejecución y Calidad
- **Auth segura:** Hashear contraseñas con `passlib` / `bcrypt` o `hashlib.scrypt` / `pbkdf2_hmac` sin dependencias rotas en Windows; firmar tokens con `HMAC-SHA256` / JWT usando `SECRET_KEY` desde entorno.
- **Cero botones muertos:** Cada botón visible (`Explorar como proveedor`, `Explorar como empresa`, `Cargar escenario de demostración`, `Ejecutar matching`, `Buscar agrupación colaborativa`, `Solicitar cotización`, `Aceptar`/`Rechazar`) debe disparar una llamada real a la API y reflejar el cambio persistido.
- **Ejecución limpia en Windows PowerShell:** Documentar entorno virtual `.venv`, instalación con `pip install -r requirements.txt`, `npm install`, y comandos exactos para arrancar backend (`uvicorn app.main:app --reload --port 8000`) y frontend (`npm run dev`).
