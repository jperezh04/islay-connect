---
trigger: always_on
---

# Islay Connect — Estándares de Diseño Visual y Experiencia de Usuario

## Identidad Visual Oficial ("Arquitectura Costera de Mollendo")
- **Referencias:** Linear, Stripe Dashboard, Vercel, Notion — estética SaaS B2B moderna, sobria y precisa, con identidad inconfundible de **Mollendo y la Provincia de Islay**.
- **Paleta oficial "Muy Mollendo":**
  - **Azul Pacífico Profundo (`#0B2545` / `#133C55`):** El océano de Mollendo y el muelle histórico — confianza, autoridad B2B y acciones primarias.
  - **Verde Valle de Tambo / Costero (`#0F5C58` / `#14746F`):** Conexión territorial entre la costa portuaria y el valle productivo de Islay.
  - **Terracota Casona Mollendina (`#C85A32` / hover `#A94824`):** Inspirada en las emblemáticas casonas republicanas de madera, el Castillo Forga y los atardeceres de Playa Mollendo — acento identitario cálido y diferenciador frente a SaaS azules genéricos.
  - **Turquesa Espuma / Algoritmo (`#06B6D4` / `#0EA5A4`):** Acento reservado para el motor de **Matching Colaborativo**, barras de cobertura y señales algorítmicas.
  - **Superficies Arena Costera Limpia:** Canvas `#FAF8F4` (arena/caliza muy sutil), tarjetas `#FFFFFF`, bordes finos `1px` `#E5E0D8`, texto `#0F172A` / `#475569`.
- **Tipografía:** `Space Grotesk` (titulares arquitectónicos) + `Plus Jakarta Sans` (interfaz) + `JetBrains Mono` (`tabular-nums` para puntajes, capacidades, cuotas, RUC y montos en `S/`).
- **Idioma y formato:** 100% español, moneda soles peruanos (`S/`), ubicación de referencia `Mollendo, Islay, Arequipa, Perú`.

## Prohibiciones Estrictas de UI
- **Cero emojis como sustitutos de iconos:** usar exclusivamente **Lucide React**.
- Evitar diseños genéricos de plantillas, exceso de gradientes, interfaces saturadas, tarjetas gigantes vacías, texto de relleno (*Lorem Ipsum*) y elementos que parezcan interactivos pero no ejecuten ninguna acción real.

## Usabilidad, Responsividad y Estados Obligatorios
- Responsive completo para **desktop, tablet y móvil**.
- Todo módulo conectado a la API debe implementar explícitamente los cuatro estados: **carga** (*skeleton/spinner*), **vacío** (*empty state* con acción útil), **error** (mensaje claro con reintento) y **éxito** (feedback inmediato).
- Etiquetas visuales claras e inconfundibles para: `Datos demostrativos`, `Información declarada` (vs. verificación pendiente), `Requisito obligatorio`, `Cumplido / No cumplido / Información pendiente` y estado de cada solicitud (`Borrador`, `Publicada`, `En evaluación`, `En negociación`, `Cerrada`).
