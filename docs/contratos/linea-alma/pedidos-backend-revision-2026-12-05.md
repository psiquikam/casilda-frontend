# Línea Alma — Pedidos a Backend de la «Revisión Alma ACTUALIZADO 05/12»

> **Fecha:** 5 de diciembre de 2026 · **Fuente:** `docs/revisión alma ACTUALIZADO 05 12.docx` (14 observaciones del equipo de Línea Alma).
> **Alcance de este documento:** lo que Backend debe crear o confirmar para que lo ya hecho en el front de **APH** funcione con el
> servidor real, y lo que las observaciones de **Psicología** exigen del servidor. Lo que se resolvió solo en el front está en la
> sección 1 y no necesita acción de Backend.

## 1. Ya resuelto en el front de APH (sin acción de Backend)

| Observación | Qué se hizo |
|---|---|
| Teléfono de contacto de quien solicita deja escribir 2 dígitos de más | El campo corta en 10 dígitos y valida de 7 a 10. |
| «Falta correo UdeA» | Nuevo campo **Correo institucional UdeA** en la caracterización de la persona (opcional, debe terminar en `@udea.edu.co`). Solo se muestra con `environment.lineaAlma.extensiones` (ver B-2). |
| No deja cerrar la ruta externa | Al elegir el estado «Cerrada» el resultado pasa a ser obligatorio desde ese momento (etiqueta y ayuda lo dicen). Antes solo fallaba al guardar. |
| «Este seguimiento debería tener observaciones opcional» (`/linea-alma/aph/nueva`) | Se entendió como la novedad de seguimiento de una remisión (paso 4). El formulario ahora tiene un campo **Observaciones** opcional (hasta 500) y las muestra en la lista. Solo viaja con `extensiones` (ver B-6). |
| Fecha y hora del cierre de la derivación | El panel muestra «Cerrada el …» en derivaciones internas y rutas externas **cuando el servidor la devuelve** (ver B-1). |

## 2. Pedidos a Backend por las observaciones de APH

### B-1. Fecha y hora de cierre de derivaciones y rutas
- `DerivacionInternaDto` y `RutaExternaDto` deben devolver **`fechaCierre`** (ISO-8601 con zona, `null` mientras estén abiertas) y, de
  preferencia, **`cerradoPor`** (nombre o id de quien cerró).
- Se llena al pasar a `CERRADA` en `PATCH /derivaciones/internas/{id}` y `PATCH /rutas-externas/{id}`; no se modifica después.
- Si el servidor también audita el cierre, que la entrada de auditoría use el mismo instante.
- El front ya lo lee como `fechaCierre?: string | null`; hasta que llegue solo muestra «Cerrada».

### B-2. Correo institucional de la persona
- Agregar `persona.correoInstitucional` (string, opcional, máx. 150, formato de correo, dominio `udea.edu.co` o subdominios) en
  `POST /alma/atenciones`, `PATCH`/guardado de persona, primer contacto de Psicología y las respuestas que hoy traen `persona`.
- Mientras el servidor no lo acepte, el front lo oculta y lo retira del cuerpo (`environment.lineaAlma.extensiones = false`), igual que
  `fechaNacimiento`, `identidadGenero` y `vinculoUniversidad`.
- Pregunta para el equipo: ¿se exige cuando el vínculo con la universidad es estudiante, docente o administrativo? Hoy es opcional.

### B-3. Teléfono de quien solicita
- El front limita a **7–10 dígitos** (`solicitante.telefono`). Confirmar que el servidor acepta ese rango y, si su patrón es de 7 a 12,
  alinear a 10 o avisar si hay números válidos de 11–12 dígitos (p. ej. con indicativo de país).

### B-4. Cierre de la ruta externa con resultado
- Confirmar que `PATCH /rutas-externas/{id}` con `estado = CERRADA` y `resultado` del catálogo `resultados-ruta-externa` responde `200`
  y que el catálogo **trae ítems** en QA. Si el catálogo llega vacío el selector de resultado queda sin opciones y la ruta no se
  puede cerrar: probablemente es lo que vio la persona que hizo la revisión.
- Si `CERRADA` sin resultado es válido para el servidor, decirlo: hoy el front lo exige (regla del mock).
- Mensaje de `RUTAS_PENDIENTES` al cerrar la atención: incluir **cuáles** rutas faltan (`rutasPendientes: [{ idRuta, entidad }]`) para
  que la pantalla las enlace.

### B-6. Observaciones en la novedad de una remisión
- `POST /derivaciones/internas/{id}/seguimientos` y `POST /rutas-externas/{id}/seguimientos` deben aceptar **`observaciones`** (string, opcional, máx. 500) y devolverlo en `SeguimientoRemisionDto`.
- Si la observación era sobre otra pantalla, avisar: la captura del documento no la mostraba.

### B-5. Novedades de las remisiones (ya pedido: BE-24…27)
Sigue pendiente lo de `revision-backend-vs-front-2026-11-20.md` §0.7; sin esos endpoints las novedades y el cierre de derivaciones
internas solo existen con mocks.

## 3. Pedidos a Backend por las observaciones de Psicología

Ninguna de estas se implementó en el front todavía; la mayoría necesita una **decisión de producto** antes de tocar contratos
(`estado-actual-front-back-2026-11-30.md` §5.3).

| # | Observación | Qué necesita Backend | Decisión previa |
|---|---|---|---|
| P-1 | Bandeja: aparezca primero lo más próximo a vencer. | `GET /psicologia/bandeja` con `sort=vencimientoSla,asc` por defecto (o devolver `fechaVencimientoSla`). El front puede ordenar la página, pero la paginación exige que lo haga el servidor. | No |
| P-2 | Al tomar el caso se pueden registrar derivaciones **sin que el contacto sea efectivo**; solo debe ser posible si la atención inicia. | Rechazar `POST /derivaciones/*` y `POST /rutas-externas` de contexto Psicología con `422 CONTACTO_NO_EFECTIVO` mientras la novedad no tenga un intento efectivo / primer contacto registrado. | Qué cuenta como «efectivo» (¿intento con resultado «Contactada», o el primer contacto guardado?). |
| P-3 | El ID de caso debe generarse al documentar el caso de violencia, no antes. | Hoy la novedad nace con `CAS-` al tomarla. Crear el caso (y su número) al guardar el primer contacto; antes la novedad se identifica solo con `ALMA-`. Afecta recontactos y el expediente (`404` hasta entonces). | Sí: cambia D-PSI sobre la entidad de la novedad. |
| P-4 | «Datos de la persona» debe abrirse cuando un intento de llamada sea efectivo y se concerte atención. | Exponer en la novedad un indicador `contactoEfectivo` (o estado) para que el front abra el bloque; `PATCH .../novedades/{id}/persona` sigue sin existir (§5 del estado actual). | Igual que P-2. |
| P-5 | Lista desplegable «Equipo de Atención» incompleta; ¿se adiciona la pregunta en Equipo de Atención? | Catálogo completo y oficial de equipos/servicios del Equipo de Atención. Si se adiciona la pregunta allá, es un cambio del módulo VBG, no de Línea Alma. | **Sí, el equipo debe responder lo que pregunta el documento.** |
| P-6 | Las remisiones se generan **antes** de agendar el nuevo seguimiento. | Validar en `POST .../seguimientos` que el seguimiento anterior tenga sus remisiones registradas (o aceptar «sin remisiones» explícito). | Confirmar la regla exacta. |
| P-7 | Todos los controles de seguimiento muestran el formulario Línea Alma. | Que el seguimiento guarde los mismos bloques del primer contacto (violencias, contexto, evaluación). Hoy `/alma/casos/*` no existe. | Qué bloques se repiten en cada control. |
| P-8 | Un seguimiento programado no aparece en la bandeja de Psicología; hoy va solo a «Mi agenda», y debe ser visible para todos y poder tomarlo otro psicólogo. | Los seguimientos programados entran a la bandeja compartida con tipo `SEGUIMIENTO` (distinto de `PRIMER_CONTACTO`), con `GET /psicologia/bandeja?tipo=` y toma/liberación como las novedades (con `version`). «Mi agenda» queda como vista de lo propio. | Sí: contradice el diseño actual de la agenda personal. |
| P-9 | Cada seguimiento debe permitir registrar derivaciones sin reemplazar las previas ni chocar con una abierta por APH. | Las derivaciones se asocian al **seguimiento** (`tipoContexto = SEGUIMIENTO`) además del caso; el listado del caso devuelve todas, con origen (`APH`/`PSICOLOGIA`) y estado. Si ya hay una abierta al mismo destino, responder `409 DERIVACION_ABIERTA_EXISTENTE` con la existente, en vez de duplicar. | Qué hacer si es el mismo destino: ¿novedad sobre la existente o nueva derivación? |

## 4. Pendiente del lado del front (no es de Backend)

- Observaciones de Psicología de solo interfaz que sí puede hacer el front sin contrato nuevo: alinear las cajas de texto del
  primer contacto y ordenar la bandeja visible por vencimiento (provisional, mientras P-1 no exista).
