# Contrato de API — Revisión de flujos de Línea Alma (unificación APH + primer respondiente)

> **Vigencia (2026-12-14):** vigente. Backend lo implementa en la rama `feat/linea-alma-integracion-frontend` del backend (compilado; sin desplegar ni probar contra QA al 14 de diciembre). Confirmado con Backend: evidencias de hasta 5 archivos PDF, JPG o PNG, 10 MB por archivo y 25 MB en total; y `SIN_DECISION` como código de «no acepta». Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Estado:** PROPUESTO — el frontend ya lo consume con mocks (`environment.lineaAlma.mocks`).
> **Origen:** documento «Revisión de Flujos Línea Alma y revisión para ajustes» y formulario de referencia
> «Violeta Te Orienta (ahora Línea Alma)», noviembre de 2026.
> **Prefijo:** `{apiBaseUrl}/alma` (igual que el resto del módulo). Errores en el formato estándar `{ codigo, mensaje, detalles }`.
> **No sustituye** a `contrato-aph-*.md`: lo extiende. Donde diga «cambia», este documento prevalece.
> **Actualizado el 30 de noviembre de 2026** con el documento «Solicitud ajustes módulo Línea Alma» (§6 y §7).

## 1. Qué cambió en la pantalla (resumen para Backend)

| Pantalla | Cambio |
|---|---|
| «Registrar nueva atención» (antes «Nueva atención») | Dos pasos: **Registrar atención** y **Triaje y derivación**. Solicitud directa o indirecta, canal solo WhatsApp/Telefónico, información de los hechos, evidencias opcionales, APH y fecha asignados por el sistema. **Sin presunto agresor.** |
| Triaje y derivación | Triaje → nota de valoración APH → remisión a Psicología → panel de remisiones internas y externas con novedades. |
| Bandeja de remisiones | «Tomar remisión» abre la misma pantalla con todos los campos. |
| «Pendientes atención por psicología» (antes «Bandeja de Psicología») | Solo cambia el nombre. |
| Novedad de Psicología | Nuevo bloque **Datos de la persona** entre los intentos de contacto y las remisiones; precargado y editable salvo nombres y documento. |

## 2. Cambios en `AtencionAphDto` (`GET/POST/PATCH /atenciones-aph`)

| Campo | Tipo | Regla |
|---|---|---|
| `lugarOcurrencia` | `DENTRO_UDEA` \| `FUERA_UDEA` \| `null` | Opcional. |
| `evidencias[]` | `{ idEvidencia, nombre, tipo, tamanoBytes, fechaRegistro }` | Solo lectura; se llenan con el endpoint de §3. |
| `persona.fechaNacimiento` | `YYYY-MM-DD` \| `null` | Opcional; no futura, no anterior a 1900. |
| `persona.identidadGenero` | código de `identidades-genero` \| `null` | Opcional. |
| `persona.vinculoUniversidad` | código de `vinculos-udea` \| `null` | Opcional. |
| `solicitante.correo` | string \| `null` | Opcional; es el del tercero que solicita. |
| `solicitante.parentescoOtro` | string \| `null` | Obligatorio solo cuando `parentesco = OTRO`. |

- **Solicitud directa / indirecta:** sigue siendo `solicitante.esTercero` (`false` = directa). En indirecta, `parentesco` es obligatorio;
  `telefono` y `correo` son opcionales y corresponden a quien solicita, no a la persona afectada.
- **«APH que atiende» y «Fecha y hora de atención»:** no se envían. El front muestra `tomadaPor` y `fechaCreacion`, que asigna el servidor.
- **`canalIngreso`:** los códigos no cambian (`LLAMADA`, `WHATSAPP`, `REMISION_*`). Solo cambian las etiquetas: `LLAMADA` = «Telefónico».
  APH ya no ofrece «Presencial» ni «Virtual».
- **«Descripción de los hechos» → «Motivo de consulta»:** es el mismo campo `motivoConsulta`.

## 3. Evidencias de la atención (nuevo)

| Método y ruta | Cuerpo | Respuesta |
|---|---|---|
| `POST /atenciones-aph/{id}/evidencias` | `multipart/form-data`, parte `evidencias` (1…n archivos) | `201` con la `AtencionAphDto` actualizada |
| `DELETE /atenciones-aph/{id}/evidencias/{idEvidencia}` | — | `200` con la `AtencionAphDto` actualizada |

- Mismas reglas que las evidencias del reporte de caso: máx. 5 archivos por atención, 10 MB c/u, 25 MB en total, PDF/JPG/PNG/MP4/MOV/3GP.
- Solo con la atención editable por APH (`BORRADOR` o `EN_GESTION_APH`); si no, `422 ATENCION_NO_EDITABLE`.
- Pregunta abierta: ¿el archivo se descarga por un endpoint propio? El front hoy solo lista nombre y peso.

## 4. Remisiones: listados, «no acepta» y novedades

### 4.1 Catálogos (`GET /catalogos/{nombre}`)

| Catálogo | Uso | Contenido |
|---|---|---|
| `destinos-internos-aph` (nuevo) | Panel de remisiones de APH | `SPYB`, `MASCULINIDADES`, `BIENESTAR_FACULTAD` |
| `destinos-internos` (**cambia**) | Panel de Psicología | `EA`, `SPYB`, `UAD`, `PSICOORIENTACION_GENERO`, `MASCULINIDADES`, `SIN_DECISION`, `NO_APLICA` |
| `rutas-externas` (**cambia**) | Paneles de APH **y** de Psicología | 16 opciones: las del formulario Violeta Te Orienta §6 (incl. `LINEA_123_AGENCIA_MUJER`, `LINEA_123_MUJER_ANTIOQUIA`, `MODULO_DIVERSO_123`, `OTRA`, `SIN_DECISION`) más `PROCURADURIA` |
| `parentescos-solicitante` (**cambia**) | Relación del solicitante | 16 opciones de la revisión de flujos (`OTRO` habilita «¿Cuál?») |
| `identidades-genero` (nuevo) | Caracterización | **Placeholder**: lo oficial lo entrega el Equipo de Atención |
| `vinculos-udea` (nuevo) | Caracterización | 18 opciones del formulario Violeta Te Orienta §3 |

El front agrupa en `DESTINOS_PELIGRO_INMINENTE` los códigos que admiten activarse **sin consentimiento por peligro inminente**:
`SPYB`, `LINEA_123_AGENCIA_MUJER`, `LINEA_123_MUJER_ANTIOQUIA` (antes `LINEA_123`).
`ICBF`, `CAIVAS`, `POLICIA_NACIONAL` y `DUPLA_PSICOJURIDICA` como destino interno **salen** de los catálogos.

### 4.2 «No acepta / No toma ninguna decisión» y «No aplica»

`SIN_DECISION` y `NO_APLICA` se registran con `POST /derivaciones/internas` o `POST /rutas-externas` **sin `consentimiento` ni `motivo`**.
Dejan constancia; no llegan a ninguna bandeja. El servidor debe aceptarlos aunque `motivo` venga vacío.

### 4.3 Novedades por remisión (nuevo)

| Método y ruta | Cuerpo | Respuesta |
|---|---|---|
| `POST /derivaciones/internas/{idDerivacion}/seguimientos` | `{ novedad, fechaHora }` | `201` con la `DerivacionInternaDto` |
| `POST /rutas-externas/{idRuta}/seguimientos` | `{ novedad, fechaHora }` | `201` con la `RutaExternaDto` |

- `DerivacionInternaDto` y `RutaExternaDto` ganan `seguimientos[]`: `{ idSeguimiento, fechaHora, novedad, autor }` (vacío si no hay).
- `novedad`: 5…500 caracteres. `fechaHora`: ISO-8601, **no futura** (tolerancia de 1 minuto). Es el momento en que APH captó la novedad
  al volver a comunicarse con la persona, no el de registro. Se pueden agregar tantas como haga falta.
- Pendiente: el estado de la ruta externa (`ACTIVADA`/`EN_SEGUIMIENTO`/`CERRADA`) sigue siendo un `PATCH` aparte.
- Errores: `404 DERIVACION_NO_ENCONTRADA`, `404 RUTA_NO_ENCONTRADA`, `400 VALIDACION` por campo.

## 5. Datos de la persona desde Psicología (nuevo)

`PATCH /psicologia/novedades/{idAtencion}/persona` — cuerpo `{ version, persona: { fechaNacimiento?, identidadGenero?, vinculoUniversidad?,
telefonoPrincipal?, correoPersonal?, ciudad?, estrato? } }`. Responde `200` con la `NovedadPsicologiaDto`.

- **Nunca** modifica `nombres`, `apellidos`, `tipoIdentificacion` ni `numeroIdentificacion`: el servidor los ignora.
- Exige la novedad tomada por quien llama (`422 NOVEDAD_NO_TOMADA`) y la `version` vigente (`409 CONFLICTO_VERSION`).
- `400 VALIDACION` con `persona.telefonoPrincipal`, `persona.correoPersonal` o `persona.fechaNacimiento`.

## 6. Ajustes del 30 de noviembre: qué cambia en el contrato

### 6.1 No realización del triaje (cambia `PUT /atenciones-aph/{id}/triaje`)

El peligro inminente es **solo uno** de los motivos para no realizar el triaje.

| Caso | Cuerpo | Respuesta (`omisionTriaje`) |
|---|---|---|
| Con triaje | `{ version, triaje }` | `null` |
| No se realiza, con peligro inminente | `{ version, peligroInminente: true, justificacionOmision }` | `{ peligroInminente: true, justificacion }` |
| No se realiza, por otro motivo (**nuevo**) | `{ version, peligroInminente: false, justificacionOmision }` | `{ peligroInminente: false, justificacion }` |

- `justificacionOmision`: 10 a 1000 caracteres en los dos casos de no realización.
- `422 TRIAJE_REQUERIDO` cuando no llega ni `triaje` ni la justificación, o cuando llegan juntos.
- La excepción de consentimiento (SPyB y Línea 123) aplica **solo** con `peligroInminente: true`.
- Para derivar a Psicología se sigue exigiendo triaje.
- Mientras Backend no lo admita, con `extensiones: false` el front exige confirmar el peligro inminente para no realizar el triaje.

### 6.2 Tipos de documento (`GET /catalogos/tipos-identificacion`)

Lista que muestra el front con el servidor simulado:

| Código | Etiqueta | Número | Longitud máxima en el front |
|---|---|---|---|
| `CC` | Cédula de ciudadanía | dígitos | 10 |
| `TI` | Tarjeta de identidad | dígitos | 11 |
| `RC` (**nuevo**) | Registro civil | dígitos | 11 |
| `CE` | Cédula de extranjería | alfanumérico | 6 |
| `PAS` / `PA` | Pasaporte | alfanumérico | 16 |
| `PPT` | Permiso por protección temporal | dígitos | 20 |
| `PEP` (**nuevo**) | Permiso especial de permanencia | dígitos | 15 |
| `SC` (**nuevo**) | Salvoconducto de permanencia | alfanumérico | 16 |
| `CD` (**nuevo**) | Carné diplomático | alfanumérico | 16 |
| `NUIP` | NUIP | dígitos | 10 |
| `OT` | Otro | dígitos | 20 |

Los códigos nuevos, sus formatos y longitudes son **propuesta del front**: hay que validarlos con el equipo.

### 6.3 Remisiones

- La etiqueta «Fecha de activación» pasa a **«Fecha de remisión»**. El campo sigue siendo `fechaActivacion`.
- Las novedades de §4.3 se registran desde el detalle de la atención mientras no esté cerrada, **también en
  `PENDIENTE_PSICOLOGIA`**, `ABIERTO_ACTIVO` y `EN_SEGUIMIENTO`.

### 6.4 Datos precargados al tomar una remisión

Se precarga lo que el origen envió en `POST /remisiones-aph`, devuelto por `GET /atenciones-aph/{id}`:

| Dato | Obligatorio en la remisión |
|---|---|
| Tipo y número de documento | Sí |
| `persona.telefonoPrincipal` | Sí |
| `motivo` (llega como `motivoConsulta`) | Sí |
| Canal `REMISION_{EA, SPYB, UAD}` (no editable) | Lo asigna el servidor |
| Nombres, correo, ciudad, estrato | No |
| `solicitante` | No |

**No se precargan** el consentimiento, el peligro inminente ni `referenciaOrigen`: el servidor los guarda en `datosRemision` y la
respuesta de la atención no los devuelve. Pregunta abierta: ¿APH debe verlos al tomar la remisión?

### 6.5 Consulta previa: qué cuenta como «atención previa»

El front muestra «No encontramos atenciones previas» cuando `existe = false`. Hoy el backend solo responde `true` si la persona está en
la tabla de personas o tiene un caso de Psicología, así que **una persona con atenciones APH anteriores puede salir como sin historial**.
Se pide que `existe` sea `true` también cuando haya atenciones APH con el mismo tipo y número de documento.

## 7. Respuesta a cada punto de «Solicitud ajustes módulo Línea Alma»

| # | Solicitud | Qué quedó en el front | ¿Falta Backend? |
|---|---|---|---|
| 1 | Título «Solicitud de Atención» | Hecho (el nombre del paso en la barra sigue siendo «Solicitud») | No |
| 2 | ¿Se puede escribir quién es «Otro»? | Sí: al elegirlo aparece «¿Cuál es la relación?», obligatorio | Sí, en producción (`parentescoOtro`) |
| 3 | Completar tipos de documento | Hecho (§6.2) | Sí, en producción (catálogo) |
| 4 | ¿Qué sucede si hay atenciones previas? | Se informa el historial, la llamada queda como **atención nueva** y las anteriores no se modifican. Con seguimiento activo se avisa fecha y profesional; con caso cerrado se ofrece contención | Sí (§6.5) |
| 5 | «No realización de triaje» | Hecho; el peligro inminente se marca aparte | Sí (§6.1) |
| 6 | Actualizar el listado de entidades externas | APH ve el listado completo (decisión del 30 de nov.; la solicitud no traía la lista) | Sí (catálogo) |
| 7 | «Fecha de remisión» | Hecho | No |
| 8 | ¿Dónde se registran las novedades de las remisiones? | Remisiones recibidas → Mis atenciones → **Ver detalle** → «Agregar novedad». Ahora también después de derivar a Psicología | Sí (endpoints de §4.3) |
| 9 | ¿Qué datos llegan precargados al tomar una remisión? | §6.4; la pantalla los lista en un aviso | No |

## 8. Pendientes con el equipo (no son de Backend)

1. Catálogo oficial de **identidades de género** (hoy placeholder) y confirmar si `vinculos-udea` de Línea Alma es el mismo de Equipo de Atención.
2. **Correos y teléfonos múltiples** con «Tipo» y observaciones (como en el formulario del Equipo de Atención): el front aún usa un solo
   teléfono y un solo correo por persona.
3. **Primer y segundo nombre / apellido** por separado: el contrato sigue en `nombres` y `apellidos`.
4. De la revisión de flujos queda por definir el **«Anexo documento de seguimiento»** de Psicología y qué variables del formulario Violeta Te
   Orienta (tipología de violencias, componentes de atención, diagnóstico CIE-10) entran en el expediente.
5. Textos de ayuda y nombres de las opciones: validarlos con el equipo de atención.
6. Confirmar con quien hizo la solicitud el listado de entidades externas de APH (se aplicó el completo) y los tipos de documento de §6.2.
