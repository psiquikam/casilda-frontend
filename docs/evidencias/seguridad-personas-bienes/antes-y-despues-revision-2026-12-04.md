# Seguridad a personas y bienes — Antes y después de la revisión del 4 de diciembre de 2026

Fuente: `REVISIÓN SEG PYB_04-12-2026.docx` y los mensajes del equipo del mismo día. Rama `fix/12/021/casilda/ajustes-spyb-revision-0412`, PR #58.

> **Alcance.** Todo lo de la columna «Después» funciona con el **servidor simulado** (desarrollo y demostración). Con el backend real hace falta lo que
> pide `docs/contratos/seguridad-personas-bienes/pedidos-backend-revision-2026-12-04.md`. Estado: ✅ hecho en el front · 🔶 hecho con supuesto · ⏳ depende de Backend o del equipo.

## 1. Registro de solicitud — `/seguridad/registro-solicitud`

| Tema | Antes | Después | Estado |
|---|---|---|---|
| Posición en el menú | Tercera opción de la sección. | **Primera** opción (menú lateral y catálogo de módulos). | ✅ |
| Redacción | Dirigida a la persona afectada («su solicitud»). | En **tercera persona**: la usa quien captura el caso (analista, Central o Coordinación). Título de sección «¿Qué tipo de solicitud se va a registrar?». | ✅ |
| Pestañas (solicitud indirecta) | «Información del remitente». | «**Datos de quien reporta**» y «**Datos de la persona afectada**». | 🔶 el nombre es una interpretación |
| Relación con la situación | No existía. | Campo de **selección múltiple** «Relación del reportante con la situación», 5 opciones. | ✅ |
| Cargo del reportante | Selector de «cargo». | «**Vínculo o rol institucional del reportante**», 9 opciones, con «Otro ¿cuál?» obligatorio solo si se elige «Otro». | ✅ |
| Contacto del reportante | Teléfono obligatorio. | **Correo o teléfono**: se pide al menos uno (ninguno es obligatorio por sí solo). | 🔶 pedido del equipo el 6/12 |
| Distribución de los campos | Dejaba espacios vacíos entre filas. | Tres filas de cuatro columnas; la relación con la situación ocupa dos. | ✅ |
| Destino de la solicitud | Solo la bandeja de reparto del Equipo de atención; el manual decía «no aparece en la bandeja del analista». | Aparece en la pestaña **Solicitudes de acompañamiento** del analista y de la Central (ver §3). | ✅ simulado · ⏳ Backend |

## 2. Reporte de vigilancia — `/seguridad/reportar`

| Tema | Antes | Después | Estado |
|---|---|---|---|
| Fecha y hora | Una sola fecha, escrita a mano. | **Registro**: la asigna el sistema y se muestra. **Hechos**: fecha y hora que escribe quien reporta (no puede ser futura). | ✅ |
| Tipos de registro | Novedad, alerta temprana, PQRS, informe de acompañamiento. | Se suman **Ronda rutinaria** y **Atención de una situación reportada**. | ✅ |
| Víctima / presunto agresor | No se preguntaba. | Bloque condicional según el rol de la persona atendida: víctima → pregunta por el presunto agresor; agresor → por la víctima; otro interviniente → por ambos. Pregunta «¿se encontró?» y «¿fue posible capturar los datos?», con datos opcionales. | ✅ |
| Descripción de la actuación | Un campo de texto en la sección 4. | **Sección 5**: descripción; acompañamiento preventivo, apoyo adicional e información a la Central (Sí/No/No aplica); ¿hay evidencias? y tipos de evidencia; cámaras; carga de hasta 5 archivos de 10 MB. | ✅ |
| Secciones del formulario | 4. | 5. | ✅ |

## 3. Bandeja del analista — `/seguridad/bandeja`

| Tema | Antes | Después | Estado |
|---|---|---|---|
| Pestañas | 7: Nuevos, En revisión, Pendiente vinculación, Acompañamientos, Cámaras, Remisiones, Requerimientos UAD. | 9: se suman **Solicitudes de acompañamiento** y **Todos los reportes y casos** (cualquier estado). | ✅ simulado · ⏳ Backend |
| Solicitudes de acompañamiento | No llegaban a la bandeja. | Tabla con solicitud, persona, fecha, **«Registrada por»** (analista, Central, Coordinación o Administración), **«Asignada a»** y acción de asignar. | ✅ simulado · ⏳ Backend |
| Asignar una solicitud | No existía. | Formulario en línea: nombre completo, cargo, correo y celular. Lo pueden usar la Central y el analista. | ✅ simulado · ⏳ Backend |
| Referencia del archivo institucional (cámaras) | No había dónde actualizarla; el botón solo abría el detalle. | **Actualizar custodia**: estado de la gestión, referencia del archivo institucional (obligatoria si el video queda extraído/custodiado o entregado a la autoridad), ubicación y observaciones. | ✅ |

## 4. Detalle de una actuación — `/seguridad/detalle/:id`

| Tema | Antes | Después | Estado |
|---|---|---|---|
| Observaciones del analista | No había dónde escribirlas. | Línea de tiempo con formulario: **varias observaciones a lo largo del tiempo**, cada una con autor, origen y fecha, sin sobrescribir. | ✅ simulado · ⏳ Backend |
| Crear el caso | Solo vincular a un caso existente. | Panel «Clasificar el reporte y crear el caso»: **¿es VBG?**, **todas** las categorías de violencia (selección múltiple) y **Guardar y crear caso**. | ✅ simulado · ⏳ Backend |
| Vincular caso | Siempre visible. | Solo si existen **uno o más casos con esa identificación**; si no, un aviso lo explica. | ✅ |
| Informes de acompañamiento | No se podían consultar. | Bloque «Informes de acompañamiento» con la lectura de los informes de las órdenes de esa actuación. | ✅ simulado · ⏳ Backend |
| Datos del reporte | Persona y hechos. | Además: víctima/agresor, descripción de la actuación, observaciones de la Central y clasificación. | ✅ |

## 5. Central de monitoreo — `/seguridad/central`

| Tema | Antes | Después | Estado |
|---|---|---|---|
| Pestañas | 2: Consulta de medidas y Registrar recepción. | 4: se suman **Mis reportes** (lo que registró quien está en sesión, con enlace a su ficha) y **Solicitudes de acompañamiento**. | 🔶 «consultar sus casos» resuelto con Mis reportes |
| Órdenes de acompañamiento | Solo el analista las emitía. | Botón **Emitir orden de acompañamiento** en la cabecera. | ✅ · ⏳ permiso en Backend |
| Observaciones | No existían. | Campo «observaciones de la Central» en el registro; se ve en la ficha. | ✅ |
| Consentimiento | «Consentimiento de la persona». | «**Consentimiento, autorización y voluntad de la víctima**». | ✅ |
| Línea Alma | No podía enviar casos. | Interruptor **Enviar el caso a Línea Alma** con motivo; al radicar crea la remisión a `LINEA_ALMA`. | ✅ · ⏳ permiso en Backend |
| Solicitudes de acompañamiento | No las veía. | Ve las suyas y las del analista, con el actor que las generó, y puede asignarlas. | ✅ simulado · ⏳ Backend |

## 6. Preguntas de la revisión y dónde quedaron

| Pregunta | Respuesta |
|---|---|
| El reporte desapareció y no llegó a la bandeja del analista. | Los reportes de vigilancia y las recepciones de la Central llegan a **Nuevos**. Las solicitudes de acompañamiento, que antes no llegaban a ninguna bandeja del analista, tienen ahora su pestaña. Si un reporte real no aparece, es un caso para Backend. ⏳ |
| ¿Quién recibe la solicitud de cámaras («dice enviada»)? | Queda en la pestaña **Cámaras** del analista, que la sigue con *Actualizar custodia*. El manual no define quién la recibe fuera de SPyB: ⏳ equipo. |
| ¿A dónde van las órdenes de acompañamiento? | A la pestaña **Acompañamientos**; el vigilante las ejecuta con el enlace seguro o el QR y su informe se lee en la ficha. |
| ¿Cómo pasa a «pendiente vinculación»? ¿Cuándo es un caso? | El manual describe las etapas, no la regla exacta. Lo nuevo: el analista puede **crear el caso** tras clasificar. La regla del estado «pendiente vinculación» sigue por definir: ⏳ equipo y Backend. |

## 7. Lo que no se hizo o queda abierto

- Las **capturas del manual** son de la versión anterior; el texto sí está al día.
- Nada de lo nuevo se probó contra QA: el backend no tiene los endpoints (ver el documento de pedidos).
- El nombre exacto de las pestañas del registro de solicitud y el alcance de «consultar casos» de la Central requieren confirmación del equipo.
- Las solicitudes simuladas viven en memoria: se pierden al recargar la página.
- Los catálogos nuevos (relación con la situación, vínculo o rol, tipos de evidencia) son los de la revisión; falta la validación oficial.
