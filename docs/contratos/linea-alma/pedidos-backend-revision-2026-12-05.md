# Línea Alma APH — Pedidos a Backend de la «Revisión Alma ACTUALIZADO 05/12»

> **Vigencia (2026-12-14):** B-2 (correo institucional) está implementado en la rama `feat/linea-alma-integracion-frontend` del backend, según lo que Backend reportó. Se corrigió una errata: la ruta de creación es `POST /alma/atenciones-aph`. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Fecha:** 5 de diciembre de 2026 · **Fuente:** `docs/revisión alma ACTUALIZADO 05 12.docx`.
> **Alcance:** solo lo que Backend debe crear o confirmar para que los ajustes ya hechos en el front de **APH** funcionen con el
> servidor real. Mientras tanto el front los oculta o los retira del cuerpo con `environment.lineaAlma.extensiones = false`.

| # | Pedido | Endpoint |
|---|---|---|
| B-1 | Fecha y hora de cierre de derivaciones y rutas | `PATCH /derivaciones/internas/{id}`, `PATCH /rutas-externas/{id}` |
| B-2 | Correo institucional de la persona | `POST /alma/atenciones-aph` y respuestas con `persona` |
| B-3 | Rango del teléfono de quien solicita | `solicitante.telefono` |
| B-4 | Cierre de la ruta externa con resultado | `PATCH /rutas-externas/{id}` y catálogo `resultados-ruta-externa` |
| B-5 | Observaciones en la novedad de una remisión | `POST .../seguimientos` |
| B-6 | Novedades de las remisiones (ya pedido: BE-24…27) | ver `revision-backend-vs-front-2026-11-20.md` §0.7 |

## B-1. Fecha y hora de cierre de derivaciones y rutas
- `DerivacionInternaDto` y `RutaExternaDto` deben devolver **`fechaCierre`** (ISO-8601 con zona, `null` mientras estén abiertas) y, de
  preferencia, **`cerradoPor`** (nombre o id de quien cerró).
- Se llena al pasar a `CERRADA` y no se modifica después. Si el cierre se audita, la entrada usa el mismo instante.
- El front ya lo lee como `fechaCierre?: string | null`; sin el dato solo muestra «Cerrada».

## B-2. Correo institucional de la persona
- Agregar `persona.correoInstitucional` (string, opcional, máx. 150, formato de correo, dominio `udea.edu.co` o subdominios) al crear la
  atención y en las respuestas que hoy traen `persona`.
- Sin esto el front no muestra el campo ni lo envía (igual que `fechaNacimiento`, `identidadGenero` y `vinculoUniversidad`).
- Pregunta para el equipo: ¿debe ser obligatorio cuando el vínculo con la universidad es estudiante, docente o administrativo? Hoy es opcional.

## B-3. Teléfono de quien solicita
- El front limita a **7–10 dígitos**. Confirmar que el servidor acepta ese rango; si su patrón es de 7 a 12, alinearlo a 10 o avisar si
  hay números válidos de 11–12 dígitos (p. ej. con indicativo de país).

## B-4. Cierre de la ruta externa con resultado
- Confirmar que `PATCH /rutas-externas/{id}` con `estado = CERRADA` y un `resultado` del catálogo `resultados-ruta-externa` responde `200`,
  y que el catálogo **trae ítems** en QA. Si llega vacío, el selector de resultado no tiene opciones y la ruta no se puede cerrar: es lo
  más probable de lo que vio quien hizo la revisión.
- Si `CERRADA` sin resultado es válido para el servidor, decirlo: hoy el front exige el resultado.
- `RUTAS_PENDIENTES` al cerrar la atención: incluir **cuáles** rutas faltan (`rutasPendientes: [{ idRuta, entidad }]`) para que la
  pantalla las enlace.

## B-5. Observaciones en la novedad de una remisión
- `POST /derivaciones/internas/{id}/seguimientos` y `POST /rutas-externas/{id}/seguimientos` deben aceptar **`observaciones`** (string,
  opcional, máx. 500) y devolverlo en `SeguimientoRemisionDto`.
- El front lo interpretó como la novedad de seguimiento de una remisión (paso 4 de `/linea-alma/aph/nueva`); la captura de la revisión no
  mostraba la pantalla. Si era otra, avisar.

## B-6. Novedades de las remisiones
Sigue pendiente lo de `revision-backend-vs-front-2026-11-20.md` §0.7 (BE-24…27). Sin esos endpoints, las novedades y el cierre de
derivaciones internas solo existen con mocks.
