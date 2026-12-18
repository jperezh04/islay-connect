# Islay Connect — Plataforma de Articulación Comercial Territorial

> **"Conectamos capacidades locales con grandes oportunidades"**
> *"El desarrollo de Mollendo e Islay comienza conectando lo que tenemos con lo que necesitamos."*

MVP funcional desarrollado para la **Innovathon Mollendo 2026** (Mollendo y Provincia de Islay, Arequipa, Perú).

## Diferenciador Principal: Matching Colaborativo Algorítmico
**Islay Connect** no es un marketplace tradicional 1 a 1. Cuando una empresa publica una necesidad que ningún proveedor local puede cubrir individualmente (por ejemplo, **300 raciones diarias en Mollendo**), el motor aplica primero el **filtro duro de requisitos obligatorios** y luego ejecuta un algoritmo combinatorio (*branch-and-bound*) que encuentra las agrupaciones óptimas de proveedores locales (`120 + 100 + 80 = 300`, menor número de integrantes, menor excedente y mayor compatibilidad grupal), sin crear contratos automáticos.

---

## Arquitectura y Stack Tecnológico
Monolito modular ejecutable localmente sin Docker ni microservicios:

- **Backend (`backend/`):** Python 3.10+ · FastAPI · Pydantic v2 · SQLAlchemy 2.0 · SQLite (portable a PostgreSQL cambiando `DATABASE_URL`) · **Google GenAI SDK (`google-genai` Interactions API con `gemini-3.1-flash-lite`)** · OpenAPI/Swagger automático.
- **Frontend (`frontend/`):** React 18 · TypeScript · Vite · Tailwind CSS (paleta *Muy Mollendo*: `#FAF8F4`, `#0B2545`, `#C85A32`, `#0F5C58`, `#06B6D4`) · **Three.js** (diorama 3D en proyección ortográfica isométrica tipo Project Zomboid con `InstancedMesh`) · Lucide React · Recharts.
- **Módulos incluidos (A–I):**
  - **A.** Landing Page territorial con animación SVG interactiva (**Castillo Forga / Mollendo Hoy → Proyección Futura Megapuerto de Corío**).
  - **B.** Autenticación por roles (`Proveedor` / `Empresa`) con contraseñas hasheadas (`scrypt`) + **Modo Demo** (< 3 min).
  - **C.** Panel del Proveedor (perfil editable, preparación empresarial, distinción `Información declarada` vs. verificación pendiente).
  - **D.** Panel Empresarial (creación de demandas, requisitos obligatorios, transparencia de plazo de pago alineada a **Ley N.° 31362**).
  - **E.** Motor de Matching Individual explicable (`0–100`: Categoría 25%, Capacidad 25%, Requisitos 20%, Ubicación 15%, Experiencia 10%, Disponibilidad 5%) + filtro duro.
  - **F.** Motor de Matching Colaborativo con alternativas, aportes proporcionales y detección de brechas sin solución.
  - **G.** Diagnóstico de Brechas diferenciando `Cumplido`, `No cumplido` e `Información desconocida`.
  - **H.** Observatorio Económico Territorial con Recharts y aviso explícito de datos de plataforma/demostrativos.
  - **I.** Centro de Solicitudes y Contacto bilateral (individual y consorcio con hilo interno de mensajes y cambio de estados).

---

## Requisitos Previos (Windows)
- **Python 3.10+** (`python --version`)
- **Node.js 18+** y **npm 9+** (`node --version`)

---

## Instalación y Ejecución en Windows PowerShell

### 1. Configurar e iniciar el Backend (Terminal 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Al iniciar, FastAPI crea automáticamente las tablas en `backend/islay_connect.db` e inserta de forma idempotente la semilla demostrativa (15 proveedores, 3 empresas y 8 demandas).

- **API Healthcheck:** `http://127.0.0.1:8000/api/v1/health`
- **Documentación Swagger / OpenAPI:** `http://127.0.0.1:8000/docs`
- **Activar Gemini 3.1 Flash en vivo (opcional):** Define `GEMINI_API_KEY=tu_clave` en `backend/.env` (o pulsa el botón **"Conectar Gemini"** dentro del Asistente de Toma de Decisiones en la interfaz web). Sin clave configurada, el sistema opera con su **Síntesis Analítica Local** determinística sin fallar nunca durante la presentación.

### 2. Configurar e iniciar el Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Abrir en el navegador: **`http://localhost:5173`**

---

## Credenciales Demo y Guía Rápida (< 3 minutos)

También puedes ingresar en 1 clic usando los botones del **Modo Demo** en la Landing Page, `/auth` o la barra lateral.

| Rol | Organización | Correo | Contraseña |
| :--- | :--- | :--- | :--- |
| **Empresa** | Constructora Costera del Sur S.A.C. (Mollendo) | `empresa.demo@islayconnect.pe` | `Demo2026!` |
| **Proveedor** | Restaurante Puerto Bravo (Mollendo · 120 raciones) | `proveedor.demo@islayconnect.pe` | `Demo2026!` |
| **Empresa** | Operadora Logística Islay S.A. (Matarani) | `logistica.demo@islayconnect.pe` | `Demo2026!` |
| **Empresa** | Servicios Industriales del Sur S.A.C. (Mollendo) | `industrial.demo@islayconnect.pe` | `Demo2026!` |

### Secuencia recomendada de demostración
1. En la Landing Page, alternar la animación **Castillo Forga (Hoy) ↔ Horizonte Megapuerto de Corío (Futuro)** y pulsar **"Probar escenario demo de 300 raciones"**.
2. En **Matching Individual**, comprobar que ningún proveedor elegible alcanza solo los 300 (`Puerto Bravo 120 → 83.0/100`) y que *Catering Express del Sur* (`350` raciones) aparece **excluido por filtro duro** (sin BPM).
3. Pulsar **"Buscar agrupación colaborativa"** → se despliega la **Alternativa #1 óptima** (`120 + 100 + 80 = 300`, `100%` cobertura, `0` excedente, score grupal `95.9/100`).
4. Pulsar **"Solicitar cotización conjunta (3 proveedores)"**.
5. Cambiar a **Modo Demo → Proveedor** (*Restaurante Puerto Bravo*), abrir **Solicitudes Recibidas**, **Aceptar la cuota** y revisar el **Diagnóstico de Brechas** (`Póliza SCTR` marcada como *Información desconocida*, no como incumplimiento).
6. Abrir el **Observatorio Económico Territorial** para revisar KPIs y gráficos Recharts en vivo.

---

## Pruebas Automatizadas

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend (TypeScript + Build Vite)
```powershell
cd frontend
npm run build
```

---

## Limitaciones Conocidas del MVP (y Trabajo Futuro)
- **Datos demostrativos:** Los registros iniciales están etiquetados como `Datos demostrativos` y el Observatorio calcula métricas únicamente sobre los registros de esta plataforma (no estadísticas oficiales de toda Mollendo).
- **Verificación documental pendiente:** Todos los perfiles de proveedores se muestran como `Información declarada` (`Nivel 0`). No se realizan consultas falsas a SUNAT ni certificaciones ficticias; la integración por niveles (SUNAT Activo/Habido, CIIU, REMYPE y Licencia Municipal de Islay) corresponde a Fase 2.
- **Agrupaciones no vinculantes:** Las combinaciones recomendadas son sugerencias de articulación comercial; no generan contratos automáticos.
- **Flujo interno sin pasarelas externas:** No incluye pasarelas de pago, mensajería WhatsApp/SMS externa ni factoring en vivo (en Fase 2 se proyecta alianza con factoring regulado de Factura Negociable bajo **Ley N.° 29623**).
- **Megapuerto de Corío:** Se presenta estrictamente como proyección y horizonte futuro, nunca como infraestructura ya construida u operativa.
