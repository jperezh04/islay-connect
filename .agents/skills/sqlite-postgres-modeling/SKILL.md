---
name: sqlite-postgres-modeling
description: >-
  Guía el diseño relacional en SQLAlchemy para SQLite (MVP) preparado para migrar a PostgreSQL,
  el esquema de entidades de CORÍO CONECTA, contraseñas hasheadas y el script de semillas
  demostrativas obligatorias. Activar al crear o modificar backend/app/models/, database.py o
  seed.py.
---

# CORÍO CONECTA — Modelado de Datos (SQLite MVP -> PostgreSQL)

Usa esta skill para diseñar tablas limpias, relaciones íntegras y semillas reproducibles que funcionen en SQLite sin fricción y migren a PostgreSQL cambiando solo `DATABASE_URL`.

## 1. Reglas de Portabilidad SQLite -> PostgreSQL
- Usar tipos estándar de **SQLAlchemy 2.0** (`Integer`, `String(n)`, `Text`, `Numeric(12, 2)`, `Boolean`, `DateTime(timezone=True)`, `JSON`) evitando dialectos exclusivos de SQLite.
- Configurar `PRAGMA foreign_keys=ON` en el evento `connect` de SQLite para garantizar integridad referencial real desde el MVP.
- Usar `DATABASE_URL` por variable de entorno (default: `sqlite:///./corio_conecta.db`).
- Almacenar montos (`S/`) y capacidades con precisión controlada (`Numeric` o `Float` validado con redondeo controlado en esquemas Pydantic).

## 2. Entidades Núcleo del Modelo

1. **`users`**:
   - `id`, `email` (unique), `password_hash` (nunca texto plano), `role` (`'supplier' | 'company'`), `full_name`, `is_demo` (bool), `created_at`.
2. **`supplier_profiles`** (1:1 con `users`):
   - `id`, `user_id` (FK unique), `commercial_name`, `legal_name` (nullable), `ruc` (11 dígitos), `category` (una de las 11 categorías oficiales), `description`, `district`, `province` (default `'Islay'`), `region` (default `'Arequipa'`), `address`, `products_services` (JSON list de strings), `max_capacity`, `capacity_unit`, `reference_price_pen`, `experience_years`, `certifications` (JSON list de strings), `declared_documents` (JSON dict para distinguir `true`/`false`/`null` -> soporta estado `unknown`), `availability` (`'available' | 'partial' | 'unavailable'`), `accepts_collaboration` (bool), `verification_status` (`'declared' | 'pending_review' | 'verified'`, default **`'declared'`** — nunca `'verified'` sin proceso real), `is_demo` (bool), `updated_at`.
3. **`company_profiles`** (1:1 con `users`):
   - `id`, `user_id` (FK unique), `organization_name`, `ruc` (nullable), `sector`, `description`, `district`, `region`, `default_payment_terms_days` (int, ej. `15`, `30`), `offers_advance_payment` (bool), `is_demo` (bool), `created_at`.
4. **`demands`** (Solicitudes comerciales de empresas):
   - `id`, `company_id` (FK -> `company_profiles.id`), `title`, `category`, `description`, `required_quantity`, `unit`, `district`, `province`, `region`, `reference_budget_pen`, `service_date_or_period`, `payment_terms_days` (int, para mostrar referencia a Ley 31362 ≤ 30d), `offers_advance_payment` (bool), `mandatory_requirements` (JSON list de códigos/nombres), `optional_requirements` (JSON list), `status` (`'Borrador' | 'Publicada' | 'En evaluación' | 'En negociación' | 'Cerrada'`), `is_demo` (bool), `created_at`, `updated_at`.
5. **`contact_requests`** (Solicitudes de contacto / cotización individual o colaborativa):
   - `id`, `demand_id` (FK), `company_id` (FK), `supplier_id` (FK), `request_type` (`'individual' | 'collaborative'`), `collaboration_group_code` (nullable string para agrupar solicitudes de un mismo consorcio propuesto), `assigned_quantity`, `unit`, `message`, `proposed_price_pen` (nullable), `status` (`'Pendiente' | 'En negociación' | 'Aceptada' | 'Rechazada'`), `is_demo` (bool), `created_at`, `updated_at`.

## 3. Semilla Demostrativa Obligatoria (`backend/app/seed.py`)
El script debe ser **idempotente** (puede ejecutarse al iniciar o por comando sin duplicar registros) y marcar todo registro creado con **`is_demo = True`**.

### Inventario mínimo exigido
- **3 empresas contratantes** (todas con credenciales demo documentadas):
  1. *Constructora Costera del Sur S.A.C.* (Construcción/Infraestructura, Mollendo, pago `15` días con adelanto).
  2. *Operadora Logística Islay S.A.* (Logística y Puerto, Matarani, pago `30` días).
  3. *Servicios Industriales del Sur S.A.C.* (Mantenimiento industrial, Mollendo, pago `30` días).
- **12+ proveedores locales** repartidos en al menos 7–8 categorías y varios distritos (`Mollendo`, `Matarani`, `Mejía`, `Punta de Bombón`), **todos con `verification_status = 'declared'`**:
  - **Bloque Escenario Principal (Alimentación — 300 raciones/día en Mollendo):**
    - *Restaurante Puerto Bravo* (`120` raciones/día, Mollendo, cumple `Carnet de sanidad` + `BPM`, `accepts_collaboration = True`, `experience_years = 4`).
    - *Catering Sabores de Islay* (`100` raciones/día, Mollendo, cumple `Carnet de sanidad` + `BPM`, `accepts_collaboration = True`, `experience_years = 3.5`).
    - *Comedor Marino Mollendo* (`80` raciones/día, Matarani o Mollendo, cumple `Carnet de sanidad` + `BPM`, `accepts_collaboration = True`, `experience_years = 3`).
    - *Cocina Tradicional Mejía* (`50` raciones/día, Mejía, cumple obligatorios, `accepts_collaboration = True`) -> permite demostrar optimización de `k` y `surplus = 0` + Alternativa #2.
    - *Catering Express del Sur* (`350` raciones/día, Mollendo, **NO tiene BPM**) -> demuestra exclusión por filtro duro pese a alta capacidad.
  - **Resto de proveedores (7+):** Transporte de personal, Hospedaje, Mantenimiento eléctrico/soldadura, Limpieza industrial, Seguridad patrimonial, Construcción/Obras civiles, Logística/Almacenaje — variando certificaciones (algunos con `null` en SCTR/ISO para probar estado `unknown` en brechas).
- **8 solicitudes comerciales** cubriendo:
  1. **Escenario principal colaborativo:** `300 raciones/día` en Mollendo (Alimentación, obligatorio: `Carnet de sanidad`, `BPM`).
  2. **Caso individual compatible:** Transporte de personal o hospedaje cubierto por un proveedor individual.
  3. **Caso bloqueado por certificación obligatoria:** Demanda (ej. Mantenimiento industrial o Seguridad) que exige `ISO 45001` u `Homologación de Seguridad Portuaria` que ningún proveedor registrado cumple.
  4. **Caso sin cobertura suficiente (brecha de capacidad):** Demanda cuya suma total de proveedores elegibles no alcanza el volumen solicitado.
  5. **4 solicitudes adicionales** en distintas categorías y estados (`Publicada`, `En evaluación`, `En negociación`, `Cerrada`) para enriquecer el Observatorio Económico Territorial.

## 4. Checklist de Validación
- [ ] ¿Todas las contraseñas están hasheadas?
- [ ] ¿Todos los proveedores semilla tienen `verification_status = 'declared'` e `is_demo = True`?
- [ ] ¿Se conserva la persistencia real en disco (`corio_conecta.db`) al reiniciar FastAPI?
- [ ] ¿El escenario de `300` raciones devuelve exactamente `{Puerto Bravo (120), Sabores de Islay (100), Comedor Marino (80)}` como Alternativa #1?
