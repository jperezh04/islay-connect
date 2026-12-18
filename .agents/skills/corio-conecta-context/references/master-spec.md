# CORÍO CONECTA — Especificación Maestra del MVP (Innovathon Mollendo 2026)

## 1. Identidad y Territorio
- **Nombre:** CORÍO CONECTA
- **Eslogan:** "Conectamos capacidades locales con grandes oportunidades"
- **Mensaje principal:** "El desarrollo de Mollendo comienza conectando lo que tenemos con lo que necesitamos"
- **Territorio piloto:** Mollendo, provincia de Islay, Arequipa, Perú (soporte territorial para Matarani, Mejía, Punta de Bombón y región Arequipa).
- **Contexto estratégico:** Articulación comercial actual de Mollendo/Islay y preparación de capacidades locales frente al futuro desarrollo del Megapuerto de Corío (sin presentarlo nunca como construido u operativo).

## 2. Recorrido Demostrable Obligatorio (< 3 minutos)
1. Mostrar un proveedor local y sus capacidades declaradas.
2. Ingresar como empresa contratante (o crear una cuenta/usar Modo Demo).
3. Publicar una necesidad comercial (o cargar escenario demo de 300 raciones diarias en Mollendo).
4. Ejecutar el motor de **Matching Individual** -> evidenciar que ningún proveedor elegible satisface los 300 solos y que proveedores sin certificación obligatoria quedan excluidos por filtro duro.
5. Ejecutar el motor de **Matching Colaborativo** -> recomendar la agrupación óptima de 3 proveedores (`120 + 100 + 80 = 300`, `100%` cobertura, `0` excedente) con aportes, compatibilidad explicable y alternativas.
6. Inspeccionar el **Diagnóstico de Brechas** (`cumplido` / `no cumplido` / `información desconocida`).
7. Enviar una solicitud de contacto / cotización conjunta y verificar su estado en el panel del proveedor.
8. Mostrar el **Observatorio Económico Territorial** con el impacto potencial y brechas registradas en la plataforma.

## 3. Categorías Económicas Iniciales (11)
1. Alimentación
2. Transporte
3. Hospedaje
4. Construcción
5. Mantenimiento
6. Limpieza
7. Seguridad
8. Tecnología
9. Agricultura
10. Logística
11. Otros

## 4. Estados de Solicitudes Comerciales (Demandas)
`Borrador` | `Publicada` | `En evaluación` | `En negociación` | `Cerrada`

## 5. Datos Semilla Mínimos Obligatorios (Etiquetados como Demostrativos)
- Mínimo **12 proveedores**, **3 empresas contratantes** y **8 solicitudes comerciales** en diversas categorías, distritos, capacidades y niveles de preparación.
- **Escenario principal:** Empresa constructora requiere `300` raciones diarias en `Mollendo` con requisito obligatorio de certificación sanitaria/BPM.
  - Restaurante A: `120` raciones (cumple obligatorios, acepta colaborar).
  - Restaurante B: `100` raciones (cumple obligatorios, acepta colaborar).
  - Restaurante C: `80` raciones (cumple obligatorios, acepta colaborar).
  - Restaurante D: `50` raciones (para demostrar que `{A, B, C}` gana por menor `k` y `0` excedente, y sirve como alternativa).
  - Proveedor X de gran capacidad sin certificación obligatoria (para demostrar exclusión por filtro duro).
- **Escenario bloqueado por certificación obligatoria:** Demanda donde existen proveedores de la categoría, pero ninguno cumple una certificación obligatoria exigida.
- **Escenario sin cobertura suficiente:** Demanda cuya suma total de proveedores elegibles no alcanza la cantidad requerida, mostrando la brecha exacta.

## 6. Criterios de Aceptación Final
- Registro funcional de proveedores y empresas con persistencia real en SQLite.
- Publicación y edición de demandas con requisitos obligatorios y condiciones de pago.
- Ejecución algorítmica real de matching individual y matching colaborativo con explicación numérica.
- Diagnóstico de brechas diferenciando cumplido, incumplido e información desconocida.
- Observatorio Económico Territorial con Recharts y aviso claro de datos de plataforma/demostrativos.
- Envío, consulta y aceptación/rechazo de solicitudes de contacto.
- Persistencia verificada tras reiniciar el servidor.
- `README.md` con instrucciones exactas para Windows PowerShell, credenciales demo y limitaciones conocidas.
