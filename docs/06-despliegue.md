# 06 · Despliegue del MVP

Guía para publicar Islay Connect (Corío Conecta) en internet. Está escrita para que el dueño del repositorio (o su agente de IA) la siga paso a paso.

> **Para agentes:** sigue la sección de la opción elegida al pie de la letra. No subas secretos al repositorio (`.env`, claves de Gemini). Pide al dueño los inicios de sesión de Vercel, Render, Railway o Fly.io: el agente no debe crear cuentas. Al terminar, ejecuta la [verificación final](#verificación-final-todas-las-opciones).

---

## 1. Lo que hay que saber antes

| Pieza | Tecnología | Cómo se publica |
| :-- | :-- | :-- |
| `frontend/` | React 18 + Vite + TypeScript | `npm run build` genera archivos estáticos en `frontend/dist/` (SPA con React Router). |
| `backend/` | FastAPI + SQLAlchemy + SQLite | Proceso Python de larga duración: `uvicorn app.main:app`. |

**Comportamientos del código que afectan el despliegue:**

- **Datos demo automáticos:** al arrancar, el backend crea las tablas y carga la semilla (15 proveedores, 3 empresas, 8 demandas) de forma idempotente. No hace falta migrar ni cargar datos a mano.
- **SQLite es un archivo** (`backend/islay_connect.db`). En plataformas con disco efímero (como Render gratis) se reinicia con cada redeploy o reinicio. Para una demo está bien: siempre vuelve al estado demo limpio.
- **URL de la API en el frontend:** `frontend/src/services/api.ts` usa `import.meta.env.VITE_API_BASE_URL` y, si no existe, `"/api/v1"` (ruta relativa). La variable se lee **en tiempo de compilación**.
- **CORS:** `backend/app/config.py` lee `CORS_ORIGINS` (lista separada por comas) y `main.py` usa `allow_credentials=True`. Por eso **no se puede usar `*`**: hay que poner los dominios exactos.
- **SPA:** cualquier ruta (`/company`, `/demands/1/matching`…) debe devolver `index.html`. Si no, al recargar la página aparece un 404.
- **Python:** usa **3.12** en producción. Funciona desde 3.10. En 3.14 hace falta SQLAlchemy ≥ 2.0.44, que ya fija `requirements.txt`.

### Variables de entorno

| Variable | Dónde | Obligatoria | Valor |
| :-- | :-- | :-- | :-- |
| `SECRET_KEY` | Backend | **Sí** | Cadena aleatoria larga (ej. `python -c "import secrets;print(secrets.token_urlsafe(48))"`). No usar la de ejemplo. |
| `CORS_ORIGINS` | Backend | Sí, si front y back están en dominios distintos | `https://<tu-app>.vercel.app` (sin `/` final; varios separados por coma). |
| `DATABASE_URL` | Backend | No | Por defecto, SQLite en `backend/`. Con volumen: `sqlite:////data/islay_connect.db`. |
| `GEMINI_API_KEY` | Backend | No | Activa el asistente de IA en vivo. Sin ella usa la síntesis local, así que la demo nunca falla. |
| `GEMINI_MODEL` | Backend | No | `gemini-3.1-flash-lite` (por defecto). |
| `TOKEN_EXPIRE_HOURS` | Backend | No | `24` (por defecto). |
| `PYTHON_VERSION` | Backend (Render) | Recomendado | `3.12.8` |
| `VITE_API_BASE_URL` | Frontend (build) | Depende de la opción | `https://<backend>/api/v1`. Omitir si se usa el proxy de Vercel (opción 1A) o un solo servicio (opción 3). |

### Paso 0 (todas las opciones)

1. Hacer commit y push a GitHub de los cambios pendientes en la rama `main`.
2. Verificar en local que todo compila:
   ```bash
   cd backend && .venv/bin/pytest -q          # 8 tests deben pasar
   cd ../frontend && npm ci && npm run build   # debe terminar en "✓ built"
   ```

---

## 2. Comparativa de opciones

| # | Opción | Costo | URL | Arranque en frío | Persistencia de datos | Esfuerzo |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| **1** | **Vercel (front) + Render (back)** ⭐ | Gratis | 2 (front y back) | ~30–60 s si el back estuvo inactivo 15 min | Se reinicia en cada redeploy | Bajo |
| 2 | Vercel (front) + Railway (back) | Crédito de prueba o plan pagado bajo | 2 | No se duerme | Sí, con volumen | Bajo |
| 3 | Un solo servicio (Render, Railway o Fly.io) con FastAPI sirviendo el front | Gratis o bajo | 1 | Según la plataforma | Según la plataforma | Medio (pequeño cambio de código) |
| 4 | Todo en Vercel (FastAPI serverless) | Gratis | 1 | Bajo | ❌ SQLite en `/tmp` se pierde y difiere entre instancias | Medio. **No recomendado** sin migrar a Postgres |
| 5 | GitHub Pages | Gratis | — | — | — | ❌ Solo sirve estáticos, el backend no corre. **No viable** solo |
| R | Respaldo: local + túnel (Cloudflare/ngrok) | Gratis | 1 temporal | Ninguno | Local | Muy bajo |

**Recomendación para la Innovathon:** la **opción 1** como URL pública, más el **respaldo R** listo en la laptop del presentador. Si se quiere una sola URL sin espera de arranque, la **opción 2** o la **opción 3 en Railway**.

---

## 3. Opción 1 · Vercel + Render (recomendada)

### 3.1 Backend en Render

1. En Render: **New → Web Service** → conectar el repositorio de GitHub.
2. Configurar:
   | Campo | Valor |
   | :-- | :-- |
   | Root Directory | `backend` |
   | Runtime | Python 3 |
   | Build Command | `pip install -r requirements.txt` |
   | Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
   | Health Check Path | `/api/v1/health` |
   | Instance Type | Free |
3. Variables de entorno: `PYTHON_VERSION=3.12.8`, `SECRET_KEY=<aleatoria>`, `CORS_ORIGINS=<se completa en 3.3>` y, opcional, `GEMINI_API_KEY`.
4. Desplegar y comprobar `https://<servicio>.onrender.com/api/v1/health`. Debe responder `{"status":"ok",...}`.

**Alternativa en código (Blueprint):** crear `render.yaml` en la raíz del repo:

```yaml
services:
  - type: web
    name: islay-connect-api
    runtime: python
    rootDir: backend
    plan: free
    buildCommand: pip install -r requirements.txt
    startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT
    healthCheckPath: /api/v1/health
    envVars:
      - key: PYTHON_VERSION
        value: 3.12.8
      - key: SECRET_KEY
        generateValue: true
      - key: CORS_ORIGINS
        sync: false        # se pide al crear el Blueprint
      - key: GEMINI_API_KEY
        sync: false
```

### 3.2 Frontend en Vercel

1. En Vercel: **Add New → Project** → importar el repositorio.
2. Configurar:
   | Campo | Valor |
   | :-- | :-- |
   | Root Directory | `frontend` |
   | Framework Preset | Vite |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
   | Install Command | `npm ci` |
3. Crear `frontend/vercel.json`. Elegir **una** de estas dos variantes:

   **1A · Proxy de Vercel (recomendada, evita CORS):** el navegador llama a `/api/...` en el mismo dominio y Vercel reenvía la llamada a Render. No hace falta `VITE_API_BASE_URL`.
   ```json
   {
     "rewrites": [
       { "source": "/api/:path*", "destination": "https://<servicio>.onrender.com/api/:path*" },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```

   **1B · Llamada directa:** definir en Vercel `VITE_API_BASE_URL=https://<servicio>.onrender.com/api/v1` (para Production y Preview) y usar solo la regla SPA:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```

4. Desplegar y anotar la URL de producción (`https://<app>.vercel.app`).

### 3.3 Cerrar el círculo

- **Con 1B:** en Render, `CORS_ORIGINS=https://<app>.vercel.app` (más el dominio propio, si lo hay) y redeploy del backend. Las URLs de *preview* de Vercel cambian en cada despliegue, así que no funcionarán salvo que se agreguen.
- **Con 1A:** CORS no interviene, porque las llamadas van al mismo dominio. Igual conviene poner el dominio de Vercel en `CORS_ORIGINS`.

### 3.4 Pautas para el día del pitch

- El plan gratis de Render **se duerme tras ~15 min sin tráfico**. **5–10 min antes** de presentar, abrir `/api/v1/health` y la app para despertarlo.
- Si se quiere evitar del todo, pasar el servicio a un plan pagado o usar la opción 2.

---

## 4. Opción 2 · Vercel + Railway

1. Frontend: igual que en [3.2](#32-frontend-en-vercel), apuntando a la URL de Railway.
2. En Railway: **New Project → Deploy from GitHub repo** → seleccionar el repositorio.
3. En el servicio, en Settings:
   - **Root Directory:** `backend`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Healthcheck Path:** `/api/v1/health`
   - Fijar Python 3.12 creando `backend/.python-version` con el contenido `3.12`.
4. **Persistencia (opcional):** agregar un **Volume** montado en `/data` y definir `DATABASE_URL=sqlite:////data/islay_connect.db` (cuatro `/`: ruta absoluta).
5. Variables: `SECRET_KEY`, `CORS_ORIGINS`, `GEMINI_API_KEY` (opcional).
6. **Networking → Generate Domain** para obtener `https://<app>.up.railway.app`.

---

## 5. Opción 3 · Un solo servicio (FastAPI sirve el frontend)

Una URL para todo y sin CORS. Requiere un cambio en el código y un Dockerfile.

### 5.1 Cambio en `backend/app/main.py`

Agregar **al final del archivo**, después de todos los `include_router` y del endpoint de salud:

```python
import os
from pathlib import Path
from fastapi import HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", Path(__file__).resolve().parents[2] / "frontend" / "dist"))

if FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404)
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
```

Si `frontend/dist` no existe (desarrollo local), no cambia nada.

### 5.2 `Dockerfile` en la raíz del repo

```dockerfile
# --- Etapa 1: compilar el frontend ---
FROM node:20-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# --- Etapa 2: backend + estáticos ---
FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ backend/
COPY --from=web /web/dist frontend/dist
WORKDIR /app/backend
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
```

Y un `.dockerignore`:
```
**/node_modules
**/.venv
**/__pycache__
**/*.db
frontend/dist
.git
```

### 5.3 Dónde correrlo

- **Render:** New → Web Service → Runtime **Docker**, raíz del repo. Health check `/api/v1/health`. Gratis, pero se duerme.
- **Railway:** detecta el `Dockerfile` automáticamente. Agregar un volumen en `/data` y `DATABASE_URL=sqlite:////data/islay_connect.db` si se quiere persistencia.
- **Fly.io:** `fly launch` (detecta el Dockerfile, `internal_port = 8000`), luego `fly secrets set SECRET_KEY=... GEMINI_API_KEY=...` y `fly deploy`. Para persistencia: `fly volumes create data --size 1`, montarlo en `/data` y ajustar `DATABASE_URL`.

Probar en local antes de subir:
```bash
docker build -t islay-connect .
docker run -p 8000:8000 -e SECRET_KEY=test islay-connect
# abrir http://localhost:8000
```

---

## 6. Opciones no recomendadas (y por qué)

- **Todo en Vercel:** FastAPI corre como función serverless. SQLite solo puede escribir en `/tmp`, que es efímero y **distinto en cada instancia**. Una cotización enviada puede no aparecer en "Solicitudes" en el siguiente clic. Solo sería viable migrando a Postgres (Neon, Supabase o Vercel Postgres), con `DATABASE_URL=postgresql+psycopg://...` y `psycopg[binary]` en `requirements.txt`.
- **GitHub Pages:** solo hospeda estáticos. Sin backend no hay matching, login ni datos. Además, React Router con `BrowserRouter` necesita un truco de `404.html`. Solo serviría para un frontend con datos simulados, lo que hoy no existe.

---

## 7. Respaldo para el evento · local + túnel

Si falla internet o la plataforma, se expone la laptop con una URL pública temporal:

```bash
# Terminal 1
cd backend && .venv/bin/uvicorn app.main:app --port 8000
# Terminal 2
cd frontend && npm run dev -- --host
# Terminal 3 (sin cuenta)
cloudflared tunnel --url http://localhost:5173     # o: ngrok http 5173
```

Vite bloquea los dominios desconocidos (`allowedHosts`). Si aparece *"Blocked request. This host is not allowed"*, agregar temporalmente en `frontend/vite.config.ts`, dentro de `server`: `allowedHosts: true`. El proxy `/api` de Vite ya reenvía al backend, así que no hace falta CORS.

Si no hay internet, presentar directamente desde `http://localhost:5173`.

---

## 8. Verificación final (todas las opciones)

1. `GET https://<backend>/api/v1/health` responde `{"status":"ok", ...}`.
2. Abrir la URL pública → Landing → **“Probar escenario demo de 300 raciones”**.
3. En Matching se ve el embudo `6 → 5 → 0 → 3` y la ecuación `120 + 100 + 80 = 300`.
4. **Recargar (F5)** en `/demands/1/matching` y `/suppliers-directory`: no debe aparecer un 404. Eso confirma la regla SPA.
5. Clic en **“Cotizar con los 3”** → **Modo demo → Proveedor** → la solicitud aparece en **Solicitudes Recibidas**. Eso confirma que la base de datos persiste entre peticiones.
6. En la consola del navegador (F12) no hay errores de CORS ni 404 en `/api/...`.
7. Opcional: el asistente de IA responde. Muestra “Gemini” si se configuró la clave y “síntesis local” si no.

## 9. Seguridad mínima

- Nunca commitear `backend/.env` (ya está en `.gitignore`). Las claves van en el panel de la plataforma.
- Cambiar `SECRET_KEY` respecto al valor de ejemplo.
- `CORS_ORIGINS` solo con dominios propios, nunca `*`.
- Las cuentas demo (`Demo2026!`) son públicas a propósito. No cargar datos reales de personas en este despliegue.
- La clave de Gemini que se ingresa desde la interfaz (“Conectar Gemini”) se guarda solo en `sessionStorage` del navegador. Para el jurado es preferible configurarla en el servidor.
