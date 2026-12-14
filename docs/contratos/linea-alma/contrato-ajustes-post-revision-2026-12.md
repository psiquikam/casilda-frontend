# Línea Alma Psicología: ajustes post-revisión de producto (diciembre de 2026)

> **Vigencia (2026-12-14):** propuesta para la fase 3. Sus banderas siguen apagadas en producción y el backend aún no implementa nada de esto. Una corrección: el contacto efectivo **sí ocupa número de intento** (lo fija BE-PI-01, `pedidos-backend-postrevision-2026-12-13.md`), contra lo que dice el §2.1. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Estado:** implementado en el frontend con el servidor simulado (`src/app/linea-alma/mocks/`). **Nada de esto existe en el backend.**
> Cada cambio de contrato va detrás de una bandera de `environment.lineaAlma.bloques`, encendida en desarrollo y demo y **apagada en producción**.
> Ninguna se enciende en producción antes de que Backend admita sus campos: el servidor valida con lista cerrada.
>
> **Fuente:** `ajustes_post_revision.md` (9 observaciones de producto tras probar la vista previa).
> **Rama:** `fix/07/22/casilda/ajustes-observaciones-linea-alma`.
> **Pruebas del contrato simulado:** `src/app/linea-alma/mocks/ajustes-post-revision.handlers.spec.ts`.

## 1. Respuesta punto por punto

| # | Observación | Qué se hizo | Bandera |
|---|---|---|---|
| 1 | Bandeja ordenada del más próximo a vencer al menos próximo | Primero lo que está en plazo (vence antes, va primero); después lo vencido (el que venció hace menos, primero); al final lo cerrado. Decisión de producto: vencidos al final. **Desde el 2026-12-11** ese es el orden por defecto: la persona puede ordenar por columna con `sort` (bandera `ordenBandeja`, BE-PP-03 de `pedidos-backend-postrevision-2026-12-11.md`). | Sin bandera (no cambia el contrato; el orden es del servidor) |
| 2 | Sin contacto efectivo no hay derivaciones | Hasta que la atención inicia Psicología no registra remisiones. **Desde el 2026-12-11** en ese lapso la novedad muestra solo las que abrió APH, en solo lectura y con el título «Remisiones registradas por APH»; si APH no registró ninguna, el panel no aparece. El servidor repite la regla. | `contactoEfectivo` |
| 3 | El ID de caso se genera al documentar violencias | Al salir del paso «Violencias» con respuesta «Sí» se reserva el `CAS-…` y se muestra en la cabecera. El caso nace con ese número al guardar. | `reservaCaso` |
| 4 | «Datos de la persona» se abre con el intento efectivo | El bloque aparece cuando hay un contacto efectivo registrado. | `contactoEfectivo` |
| 5 | Cajas de texto desalineadas en «Contexto de los hechos» | `.spyb-campo` empuja el control al fondo de la celda: las cajas quedan alineadas aunque una etiqueta ocupe dos líneas. | Sin bandera |
| 6 | Las remisiones van antes de agendar el seguimiento | Paso «Remisiones» antes de «Plan, acuerdos y control» en el primer contacto y antes de «Nota y próximo control» en cada control. | Sin bandera en el primer contacto; `controlesVioleta` en los controles |
| 7 | Todos los controles muestran el formulario Línea Alma | Cada control abre el Formulario Violeta por pasos, precargado con lo último registrado y editable. Cada control guarda su propia foto. | `controlesVioleta` |
| 8 | El seguimiento programado se ve en la bandeja y otro psicólogo lo puede tomar | La bandeja compartida incluye los controles programados; «Tomar» cambia la responsable y el control pasa a su agenda. | `seguimientosEnBandeja` |
| 9 | Cada seguimiento registra derivaciones sin reemplazar ni chocar con las de APH | Las remisiones se suman. No se abre otra al mismo destino mientras haya una abierta (de APH o de Psicología): se agrega una novedad a la existente. Cada remisión muestra quién la abrió. | `controlesVioleta` (el origen viaja también con `contactoEfectivo`) |

## 2. Cambios de contrato

Convenciones de siempre: `ErrorResponse` con `codigo`, `mensaje` y `detalles`; `400` para validación por campo; `version` y `409 CONFLICTO_VERSION` para concurrencia.

### 2.1 Contacto efectivo (bandera `contactoEfectivo`)

**`POST /psicologia/novedades/{id}/intentos`** admite un resultado nuevo, `CONTACTO_EFECTIVO` (se agrega al catálogo `resultados-intento`), con dos campos:

| Campo | Tipo | Regla |
|---|---|---|
| `inicioAtencion` | `'AHORA' \| 'CONCERTADA'` | Obligatorio con `CONTACTO_EFECTIVO`. Con cualquier otro resultado es un campo no permitido. |
| `fechaConcertada` | ISO 8601 | Obligatoria y futura con `CONCERTADA`. No se admite con `AHORA`. |

El intento efectivo no exige justificación, no cuenta para el cierre por agotar los intentos (nueve hoy, cinco con BE-PI-01 de `pedidos-backend-postrevision-2026-12-13.md`) y no cierra la novedad.

**`NovedadPsicologiaDto`** suma `contactoEfectivo: { fechaHora, inicioAtencion, fechaConcertada, autor } | null` y `atencionIniciada: boolean`. `BandejaPsicologiaItemDto` suma `atencionConcertada: string | null` (fecha de la atención concertada que aún no inicia).

**`POST /psicologia/novedades/{id}/iniciar-atencion`** (nuevo). Cuerpo `{ version }`. La atención concertada comienza. Idempotente si ya inició. Devuelve la novedad.

| Código | Cuándo |
|---|---|
| `422 CONTACTO_EFECTIVO_REQUERIDO` | No hay contacto efectivo registrado. |
| `422 NOVEDAD_NO_TOMADA`, `422 NOVEDAD_CERRADA`, `409 CONFLICTO_VERSION` | Como en las demás acciones de la novedad. |

**Precondición nueva:**
- `POST /psicologia/novedades/{id}/primer-contacto` responde `422 ATENCION_NO_INICIADA` si la atención no ha iniciado.
- `POST /derivaciones/internas` y `POST /rutas-externas` responden `422 NOVEDAD_NO_TOMADA` o `422 ATENCION_NO_INICIADA` cuando la registra Psicología (`perfilOrigen = PSICOLOGIA`) sobre una atención en `PENDIENTE_PSICOLOGIA`. **Las remisiones de APH no pasan por esta regla.**

### 2.2 Reserva del código del caso (bandera `reservaCaso`)

**`POST /psicologia/novedades/{id}/reserva-caso`** (nuevo). Sin cuerpo. Devuelve `201 { numeroCaso }`; repetirla devuelve `200` con el mismo código. **No sube la versión de la novedad.**

| Código | Cuándo |
|---|---|
| `422 NOVEDAD_NO_TOMADA`, `422 NOVEDAD_CERRADA` | Quien pide no tiene tomada la novedad, o ya no está pendiente. |
| `422 CASO_ACTIVO_EXISTENTE` | La persona tiene un caso activo y no se ha decidido entre vincular y abrir uno nuevo. No se gasta un consecutivo. |

`NovedadPsicologiaDto` suma `numeroCasoReservado: string | null`. El primer contacto crea el caso con ese número; si la atención se vincula a un caso existente, la reserva se descarta.

### 2.3 Remisiones: origen y conflicto (banderas `contactoEfectivo` y `controlesVioleta`)

`DerivacionInternaCrearDto` y `RutaExternaCrearDto` suman:

| Campo | Viaja con | Para qué |
|---|---|---|
| `perfilOrigen: 'APH' \| 'PSICOLOGIA'` | `contactoEfectivo` o `controlesVioleta` | Desde qué submódulo se registra. Lo ideal es que el servidor lo derive del rol; ver §4. |
| `numeroControl: number` | `controlesVioleta` | Control en el que se registró. 1 es el primer contacto. |

`DerivacionInternaDto` y `RutaExternaDto` devuelven `autor`, `perfilOrigen` y `numeroControl`.

**Conflicto (`controlesVioleta`):** crear una remisión hacia un destino que ya tiene una abierta responde `409 REMISION_YA_ABIERTA` con `detalles: { idRemision, perfilOrigen }`. Reglas (`shared/remisiones/remisiones-abiertas.ts`, compartidas por el panel y el mock):
- Interna abierta: estado distinto de `CERRADA` y `RECHAZADA`. Externa abierta: distinto de `CERRADA`.
- El ámbito es el caso con todas sus atenciones vinculadas; una atención sin caso solo se ve a sí misma.
- «No acepta / no decide» y «No aplica» son constancias: nunca chocan.
- La entidad externa «Otra» se distingue por su texto (`entidadOtra`, sin mayúsculas ni espacios sobrantes).

**Listado (`controlesVioleta`):** `GET /derivaciones/internas` y `GET /rutas-externas` con `tipoContexto=CASO` devuelven también las remisiones de las atenciones vinculadas al caso. Hoy lo registrado en la novedad no aparece en el expediente.

### 2.4 Controles con Formulario Violeta (bandera `controlesVioleta`)

`SeguimientoCrearDto` suma `registro?: RegistroControlDto` y `SeguimientoDto` devuelve `registro?: RegistroControlLecturaDto | null`.

`RegistroControlDto` tiene la forma del primer contacto **sin** `version`, `vincularA`, `consentimiento`, `acuerdos` ni `proximoControl`: `persona`, `valoracionRiesgo`, `dimensiones`, `presuntoAgresor` y los bloques del Formulario Violeta (`relacionadaConViolencias`, `tipologiaViolencias`, `contextoHechos`, `evaluacion`), cada uno con su bandera.

Reglas:
- Mismas validaciones y lista cerrada del primer contacto. Los errores llegan con el prefijo `registro.` (por ejemplo `registro.valoracionRiesgo.nivel`).
- Cada control guarda su foto. **El servidor no modifica el registro del primer contacto ni el de controles anteriores.**
- El expediente (`persona`, `valoracionRiesgo`, `dimensiones`, `presuntoAgresor` del caso) pasa a mostrar lo último registrado.
- `nota`, `valoracionRiesgo` (nivel), `deseaContinuar` y `proximoControl` siguen igual en el primer nivel.
- El registro trae datos clínicos: solo debe llegar a quien tiene `alma.notasClinicas.consultar`.

**Numeración única:** el primer contacto es el control 1; el primer seguimiento, el control 2 (`dominio/registro-control.ts`). `numeroSeguimiento` no cambia en el contrato.

### 2.5 Controles en la bandeja compartida (bandera `seguimientosEnBandeja`)

**`GET /bandeja/psicologia`** incluye, junto a las novedades, los controles programados de los casos activos. Filtro nuevo `tipo=NOVEDAD|SEGUIMIENTO`.

`BandejaPsicologiaItemDto` suma `tipo` y `control: { numeroCaso, numeroControl, proximoControl } | null`. En una fila `SEGUIMIENTO`: `version` es la del caso, `tomadaPor` su responsable, `tomadaPorMi` lo calcula el servidor y `sla.venceEn` es la fecha del control.

- Se ordenan juntos con la regla del punto 1 (la fecha límite de un control es `proximoControl`).
- Los controles aparecen sin filtro de estado o con `estado=PENDIENTE_PSICOLOGIA`. Con filtro de semáforo no aparecen: no tienen plazo de primer contacto.

**`POST /casos/{numeroCaso}/control/tomar`** (nuevo). Cuerpo `{ version }`. Quien llama queda como responsable del caso (`profesional`). Idempotente si ya lo es. Devuelve el `CasoDto`.

| Código | Cuándo |
|---|---|
| `409 CONFLICTO_VERSION` | El caso cambió. |
| `422 CASO_CERRADO` | El caso no está activo. |
| `422 CONTROL_NO_PROGRAMADO` | El caso no tiene `proximoControl`. |

`CasoDto` suma `controlAMiCargo: boolean`, calculado por el servidor, para ofrecer «Tomar el próximo control» también desde el expediente. La agenda no cambia: sigue filtrando por `profesional`.

## 3. Pedidos a Backend

| ID | Pedido | Sección |
|---|---|---|
| BE-PR-01 | Ordenar la bandeja: en plazo ascendente, vencidos después, cerrados al final. | §1, punto 1 |
| BE-PR-02 | Resultado `CONTACTO_EFECTIVO`, campos `inicioAtencion` y `fechaConcertada`, y `contactoEfectivo`/`atencionIniciada` en la novedad. | §2.1 |
| BE-PR-03 | `POST .../iniciar-atencion` y la precondición `ATENCION_NO_INICIADA` en primer contacto y remisiones de Psicología. | §2.1 |
| BE-PR-04 | `POST .../reserva-caso`, idempotente y sin subir versión. | §2.2 |
| BE-PR-05 | `autor`, `perfilOrigen` y `numeroControl` en las remisiones. | §2.3 |
| BE-PR-06 | `409 REMISION_YA_ABIERTA` y listado por caso que incluya las atenciones vinculadas. | §2.3 |
| BE-PR-07 | `registro` en los seguimientos, con la validación del primer contacto. | §2.4 |
| BE-PR-08 | Controles en `GET /bandeja/psicologia`, filtro `tipo` y `POST /casos/{n}/control/tomar`. | §2.5 |
| BE-PR-09 | `motivoCierre` en el ítem de la bandeja: hoy toda novedad cerrada se rotulaba «por no contacto». | — |

Sigue pendiente de antes y bloquea la prueba real de todo esto: `/alma/casos/*` (expediente, seguimientos, cierre) y la agenda no existen en el backend (`estado-actual-front-back-2026-11-30.md`).

## 4. Preguntas abiertas

**Para producto**
1. ¿La atención concertada cambia el plazo del semáforo? Hoy no: la novedad conserva su vencimiento y solo muestra «Atención concertada · fecha».
2. ¿El contador de notificaciones debe incluir los controles vencidos sin registrar? Hoy cuenta solo novedades.
3. ¿«Tomar» un control debe reasignar todo el caso o solo ese control? Hoy cambia la responsable del caso, que es el único dato que existe.
4. ¿Un control que ya pasó debe marcarse de alguna forma además de «Ya pasó: pendiente de registrar»?
5. Textos nuevos (avisos de atención concertada, remisiones bloqueadas, formulario del control): pendientes de validar con el equipo de atención.

**Para Backend**
1. ¿Qué pasa con el consecutivo de una reserva que no termina en caso (novedad liberada, cerrada o vinculada a otro caso)? El mock lo deja sin usar.
2. `perfilOrigen`: ¿lo deriva el servidor del rol de quien registra? Sería lo correcto; el front lo envía solo porque el mock no conoce roles.
3. `almaContratoInterceptor` convierte `nombres`/`apellidos` solo en el primer nivel. `registro.persona` de los controles viaja como lo arma el formulario: confirmar la forma que espera el servidor.
4. El registro de un control ¿se devuelve siempre o solo con `alma.notasClinicas.consultar`? El front lo oculta sin el permiso, pero el filtro debe ser del servidor.

## 5. Diferencias frente al plan aprobado

- **Control de seguimiento:** el plan proponía extraer un `FormularioAlmaComponent` compartido. Se hizo un `ControlSeguimientoComponent` propio que reutiliza los bloques existentes, y se extrajo solo `PresuntoOfensorComponent`, que ahora usan el primer contacto y el control. Motivo: no reescribir el primer contacto, que ya estaba probado.
- **Remisiones:** llevan `numeroControl` en vez de `idSeguimiento`, porque la remisión se registra antes de guardar el control y el seguimiento todavía no existe.
- **Semillas:** no se agregó `primerContacto` a los casos semilla. La precarga del control cae a los datos del expediente cuando el caso no tiene registro.

## 6. Sin hacer

- Recorrido manual en el navegador de los nueve puntos y de las pantallas de APH y SPyB que usan `.spyb-grid` (el cambio del punto 5 es global).
- Pruebas de componente de `ControlSeguimientoComponent` y `PresuntoOfensorComponent` (hay pruebas de dominio, del mock y del interceptor).
- El manual de usuario de Psicología no se actualizó.
