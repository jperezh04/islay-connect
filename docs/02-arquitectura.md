# 02 · Arquitectura

Monolito modular que corre en una laptop, sin Docker.

```
┌──────────────────────────┐     /api/v1/*      ┌──────────────────────────────┐
│  Frontend (Vite :5173)   │ ─────────────────▶ │  Backend FastAPI (:8000)     │
│  React 18 + TS + Tailwind│   (proxy de Vite)  │  routers → algorithms → DB   │
│  Recharts · Three.js     │ ◀───────────────── │  SQLAlchemy 2 + SQLite       │
└──────────────────────────┘        JSON        │  Gemini (opcional)           │
                                                └──────────────────────────────┘
```

## Backend (`backend/app/`)

| Carpeta / archivo | Responsabilidad |
| :-- | :-- |
| `main.py` | Crea la app, CORS, tablas y semilla demo al iniciar. |
| `config.py` | Variables de entorno y catálogos (categorías, distritos, estados). |
| `database.py` | Motor SQLAlchemy y sesión. `DATABASE_URL` permite pasar a PostgreSQL. |
| `models/` | Tablas: `User`, `SupplierProfile`, `CompanyProfile`, `Demand`, `ContactRequest`. |
| `schemas/` | Modelos Pydantic de entrada/salida (contrato de la API). |
| `routers/` | Endpoints REST (ver tabla abajo). `helpers.py` serializa entidades. |
| `algorithms/individual_matching.py` | Filtro duro + puntaje 0–100 por proveedor. |
| `algorithms/collaborative_matching.py` | Búsqueda branch-and-bound de consorcios. |
| `algorithms/gap_analysis.py` | Diagnóstico de requisitos por proveedor. |
| `services/auth_service.py` | Hash `scrypt`, tokens y nivel de preparación del proveedor. |
| `services/observatory_service.py` | Agregados para el Observatorio. |
| `services/ai_decision_service.py` | Asistente de decisión: Gemini si hay clave, si no síntesis local determinística. |
| `seed.py` | 15 proveedores, 3 empresas, 8 demandas (idempotente). |

### Endpoints principales (`/api/v1`)

| Método y ruta | Uso |
| :-- | :-- |
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | Autenticación |
| `POST /demo/login/{role}`, `POST /demo/load-scenario` | Modo demo |
| `GET /meta/catalogs` | Categorías, distritos, estados, requisitos comunes |
| `GET /suppliers`, `GET/PUT /suppliers/me`, `GET /suppliers/me/opportunities` | Proveedores |
| `GET/PUT /companies/me`, `GET/POST /demands`, `PATCH /demands/{id}` | Empresas y demandas |
| `GET /demands/{id}/matching/individual` | Matching individual |
| `GET /demands/{id}/matching/collaborative` | Matching colaborativo |
| `GET /demands/{id}/gaps/{supplier_id}` | Diagnóstico de brechas |
| `GET/POST /contacts`, `PATCH /contacts/{id}/status`, `POST /contacts/{id}/messages` | Solicitudes |
| `GET /observatory/summary` | Observatorio |
| `GET /ai/status`, `POST /demands/{id}/ai-advisor` | Asistente IA |

Documentación interactiva: `http://127.0.0.1:8000/docs`.

## Frontend (`frontend/src/`)

| Carpeta | Contenido |
| :-- | :-- |
| `pages/` | Una página por ruta (`App.tsx` define las rutas). |
| `layouts/AppShell.tsx` | Barra lateral por rol + bloque de Modo Demo + cabecera. |
| `components/` | `CollaborativeAssemblyBar` (barra de capacidades con meta), `AIDecisionCopilot`, ilustraciones SVG y escena 3D (`three/`). |
| `services/api.ts` | Cliente HTTP tipado; token en `sessionStorage`/`localStorage`. |
| `hooks/useAuth.tsx` | Contexto de sesión y login demo. |
| `types/index.ts` | Tipos que reflejan los esquemas del backend. |
| `utils/` | Formato de moneda/fechas/estados y `categories.ts` (icono y color por categoría). |

### Sistema visual “Muy Mollendo”

Definido en `tailwind.config.js` y `stitch_landing_page_cor_o_conecta_b2b/islay_connect_design_system.md`:

- Azul Pacífico `#0B2545` (autoridad, CTAs) · Terracota `#C85A32` (acento de marca, acción destacada) · Verde Valle de Tambo `#0F5C58` (éxito, cumplimiento) · Turquesa `#06B6D4` (matching colaborativo) · Arena `#FAF8F4` (fondo).
- Tipografías: Space Grotesk (titulares), Plus Jakarta Sans (texto), JetBrains Mono (cifras).
- Iconos Lucide, sin emojis. Bordes finos, sin sombras pesadas.

## Ejecución local

```bash
# Backend
cd backend && python -m venv .venv && source .venv/bin/activate   # Windows: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend && npm install && npm run dev    # http://localhost:5173
```

Pruebas: `pytest -v` (backend) y `npm run build` (typecheck + build del frontend).
