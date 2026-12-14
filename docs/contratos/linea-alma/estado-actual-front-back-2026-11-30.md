# Línea Alma: estado actual de Frontend y Backend

> **Vigencia (2026-12-14):** histórico. Ya no es la foto técnica vigente: el frontend volvió a `SIN_DECISION`, sí usa `GET .../recontactos/{id}/resolucion`, y el backend ya tiene expediente, seguimientos, cierre, PDF y agenda en su rama de integración. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Para:** equipo de desarrollo de CASILDA (Frontend y Backend), como insumo del análisis interno.
> **Fecha de corte:** 30 de noviembre de 2026.
> **Qué se comparó:** `casilda-frontend` en `867950d` (igual a `origin/main`, rama de trabajo
> `fix/07/20/casilda/ajustes-LA-psicologia`) contra `casilda-backend` en `origin/main` `3e0ae44` (30 nov., incluye los PR #25
> Psicología, #27 recontactos y #28 hotfix de catálogos).
> **Cómo se revisó:** lectura estática de código y SQL en ambos repositorios. **No se ejecutó nada contra QA** ni se confirmó
> qué scripts SQL están aplicados en el servidor.
> **Foco:** submódulo Psicología, Recontactos y Mi agenda. APH va resumido en el §9.
> **Reemplaza como foto vigente** a `revision-backend-vs-front-2026-11-20.md` (actualizada el 24 nov.), que se conserva como
> historial. Ese documento decía que recontactos no existía y que Psicología estaba en una rama sin PR: ya no es cierto.

Convención de este documento: **Hecho** es algo leído en el código. **Supuesto** es una inferencia sin confirmar. Lo que
quedó sin verificar está en el §11.

---

## 1. Resumen

1. **El backend avanzó más de lo que el front tiene registrado.** Bandeja, tomar y liberar, detalle de la novedad, intentos de
   contacto, notificaciones, primer contacto y **recontactos** ya están en `main` del backend. El front sigue con los cinco
   grupos de Psicología simulados en desarrollo y demo.
2. **Recontactos es el desfase más grande.** El backend lo implementó con un contrato distinto al que usa el front: devuelve una
   lista `casosDisponibles` (incluye casos cerrados) en lugar de un único `casoActivo`, exige que la novedad esté tomada, pide
   `estadoAtencion` en la contención puntual y `reabrirCaso` para vincular a un caso cerrado. **Con el backend real la pantalla
   de recontactos falla tal como está** (§5).
3. **Mi agenda no tiene backend.** No existe `GET /alma/psicologia/agenda`. El dato base sí existe (`casopsicologia.proximocontrol`),
   pero no hay seguimientos ni recordatorios en el servidor (§6).
4. **El expediente del caso tampoco tiene backend.** No existe ningún `/alma/casos/*` (expediente, seguimientos, cierre, PDF) ni
   el catálogo `motivos-cierre-psicologia`. El primer contacto real crea el caso `CAS-…` y el front navega al expediente, que
   respondería `404` (§7).
5. **Acceso:** en el front solo ADMIN entra a Psicología (`ROLES_HABILITADOS_PSICOLOGIA`). El backend ya permite escribir a
   `PROFESIONAL`, `COORDINADOR` y `ADMIN`, y leer además a `REVISOR` (§8).

| Bloque | Frontend | Backend (`main`) | Estado conjunto |
|---|---|---|---|
| Bandeja de Psicología | Completo, con mock | Implementado | Alineado en contrato; falta probar con HTTP |
| Tomar y liberar | Completo | Implementado | Alineado |
| Detalle de la novedad | Completo | Implementado | Alineado, con diferencias menores (§4.2) |
| Intentos de contacto (9) | Completo | Implementado | Alineado |
| Notificaciones (polling 30 s) | Completo | Implementado | Alineado |
| Primer contacto | Completo | Implementado | Alineado con 3 diferencias (§4.4) |
| **Recontactos** | Completo contra mock | Implementado **con otro contrato** | **Desfasado: hay que ajustar el front** |
| **Mi agenda** | Completo contra mock | **No existe** | Bloqueado por Backend |
| Expediente, seguimientos, cierre, PDF | Completo contra mock | **No existe** | Bloqueado por Backend |
| Datos de la persona en la novedad (`PATCH`) | Hecho, oculto con `extensiones: false` | No existe | Bloqueado por Backend |

---

## 2. Cómo está armado el módulo hoy

### 2.1 Frontend

**Hecho.** Código en `src/app/linea-alma/` (`aph/`, `psicologia/`, `shared/`, `mocks/`). Todas las llamadas pasan por
`AlmaApiClient`, que antepone `{apiBaseUrl}/alma`.

| Ruta | Pantalla | Permiso que exige | Servicio |
|---|---|---|---|
| `/linea-alma/psicologia/bandeja` | Pendientes atención por psicología | `alma.psicologia.consultar` | `BandejaPsicologiaService` |
| `/linea-alma/psicologia/novedades/:idAtencion` | Novedad (intentos, primer contacto) | `alma.psicologia.consultar` | `NovedadesPsicologiaService` |
| `/linea-alma/psicologia/casos/:numeroCaso` | Expediente del caso | `alma.notasClinicas.consultar` | `CasosAlmaService` |
| `/linea-alma/psicologia/agenda` | Mi agenda | `alma.psicologia.consultar` | `CasosAlmaService.agenda()` |
| `/linea-alma/psicologia/recontactos` | Recontactos | `alma.notasClinicas.consultar` | `RecontactosPsicologiaService` |

Todas llevan además `psicologiaHabilitadaGuard` (hoy solo ADMIN). Las tres entradas de menú (bandeja, recontactos, agenda)
están en `sidebar`, `horizontal-nav` y `CATALOGO_MODULOS`.

**Interruptores por entorno** (`environment.lineaAlma`):

| Entorno | `extensiones` | Mocks de APH | Mocks de Psicología (`bandejaPsicologia`, `novedades`, `casos`, `agenda`, `recontactos`) |
|---|---|---|---|
| Desarrollo (`environment.ts`) | `true` | Encendidos | Encendidos |
| Demo (`environment.demo.ts`) | `true` | Encendidos | Encendidos |
| Producción (`environment.prod.ts`) | `false` | Apagados | Apagados |

Consecuencia: **en producción el front ya llama al backend real en todo Línea Alma**, incluidas agenda, expediente y
recontactos. Lo que no existe o no coincide falla allí, aunque en desarrollo y demo se vea bien.

`almaContratoInterceptor` adapta `nombres`/`apellidos` a los cuatro campos separados y, con `extensiones: false`, retira los
campos que el backend rechaza.

### 2.2 Backend

**Hecho.** Controladores bajo `/alma`: `AtencionAlmaController`, `BandejaAphController`, `BandejaPsicologiaController`,
`NovedadPsicologiaController`, `NotificacionesPsicologiaController`, `RecontactoPsicologiaController`,
`DerivacionInternaAlmaController`, `RutaExternaAlmaController`, `ContencionPostCierreController`, `AuditoriaAlmaController`,
`ConsultaPreviaAlmaController`, `CatalogoAlmaController`. El `LineaAlmaController` (`/linea-alma/registros/...`) es el módulo
antiguo de primer respondiente y el front nuevo no lo usa.

Los cuerpos se validan con una lista cerrada de campos (`comprobarObjeto`): **cualquier campo desconocido responde `400`**.
Los errores salen como `{ codigo, mensaje, detalles }`.

**Modelo de datos de Psicología** (`database/migration_primer_contacto_psicologia.sql` y `update_permisos_gestion_psicologia.sql`):

| Tabla | Para qué | Nota |
|---|---|---|
| `atencionalmaaph` (+ `idusuariotomadorpsicologia`, `fechatomapsicologia`) | La novedad es la misma atención APH derivada | No hay entidad «novedad» aparte |
| `intentocontactopsicologia` | Intentos 1 a 9 | Único por atención y número |
| `casopsicologia` | Caso propio de Línea Alma (`CAS-AAAA-NNNNNN`) | Estados `ABIERTO`, `ACTIVO`, `EN_CIERRE`, `CERRADO`; guarda `proximocontrol` |
| `consecutivocasopsicologia` | Consecutivo anual | Evita chocar con códigos de `caso` |
| `primercontactopsicologia` | Contenido clínico del primer contacto (JSONB) | Una fila por atención; apunta a `casopsicologia` o a `caso` (Equipo de Atención) |
| `eventocasopsicologia` | Historial del caso propio | Creación, vinculación, reapertura |
| `resolucionrecontactopsicologia` | Decisión del recontacto | Una por atención; guarda `reabrio` y `fechacierreanterior` |

**No existen** tablas de seguimientos, recordatorios ni cierre del caso de Psicología.

---

## 3. Matriz de endpoints de Psicología

Rutas relativas a `{apiBaseUrl}/alma`.

| # | Endpoint | Front lo consume | Back lo expone | Roles en el back | Estado |
|---|---|---|---|---|---|
| 1 | `GET /bandeja/psicologia` | Sí | Sí | No restringe por rol en el servicio (ver §8) | Alineado |
| 2 | `POST /bandeja/psicologia/{id}/tomar` | Sí | Sí | PROFESIONAL, COORDINADOR, ADMIN | Alineado |
| 3 | `POST /bandeja/psicologia/{id}/liberar` | Sí | Sí | PROFESIONAL, COORDINADOR, ADMIN | Alineado |
| 4 | `GET /psicologia/notificaciones` | Sí (cada 30 s) | Sí | + REVISOR | Alineado |
| 5 | `GET /psicologia/novedades/{id}` | Sí | Sí | + REVISOR | Alineado |
| 6 | `GET /psicologia/novedades/{id}/intentos` | Sí | Sí | + REVISOR | Alineado |
| 7 | `POST /psicologia/novedades/{id}/intentos` | Sí | Sí (`201`) | PROFESIONAL, COORDINADOR, ADMIN | Alineado |
| 8 | `POST /psicologia/novedades/{id}/primer-contacto` | Sí | Sí (`201`) | PROFESIONAL, COORDINADOR, ADMIN | Alineado con diferencias (§4.4) |
| 9 | `PATCH /psicologia/novedades/{id}/persona` | Sí, solo con `extensiones` | **No** | | Falta Backend |
| 10 | `GET /psicologia/recontactos` | Sí | Sí | + REVISOR | **Respuesta distinta** (§5) |
| 11 | `POST /psicologia/recontactos/{id}/resolucion` | Sí | Sí (`200`) | PROFESIONAL, COORDINADOR, ADMIN | **Cuerpo y reglas distintos** (§5) |
| 12 | `GET /psicologia/recontactos/{id}/resolucion` | **No** | Sí | + REVISOR | Sin usar en el front |
| 13 | `GET /psicologia/agenda` | Sí | **No** | | Falta Backend |
| 14 | `GET /casos/{numeroCaso}` | Sí | **No** | | Falta Backend |
| 15 | `GET` / `POST /casos/{numeroCaso}/seguimientos` | Sí | **No** | | Falta Backend |
| 16 | `POST /casos/{numeroCaso}/cierre` | Sí | **No** | | Falta Backend |
| 17 | `GET /casos/{numeroCaso}/pdf` | Sí | **No** | | Falta Backend |

---

## 4. Psicología: bandeja, novedad, intentos y primer contacto

### 4.1 Bandeja

**Hecho, alineado.** Respuesta `{ items, page, size, total }` con `idAtencion`, `version`, `persona`, `triaje`, `canalIngreso`,
`estado`, `fechaDerivacion`, `tomadaPor`, `tomadaPorMi`, `recontacto`, `intentosRealizados` y `sla { horasLimite, venceEn,
ahoraServidor }`. Coincide con `BandejaPsicologiaItemDto`.

- Filtros del back: `estado` (`PENDIENTE_PSICOLOGIA` por defecto, o `CERRADO`, que solo trae los cerrados por `NO_CONTACTO`),
  `triaje`, `semaforo`, `documento`, `page`, `size` (1 a 100). Coincide con `ESTADOS_BANDEJA_PSICOLOGIA` del front.
- SLA: 12, 24 y 48 horas por triaje alto, medio y bajo. Semáforo: rojo con menos del 20 % del plazo, amarillo hasta el 50 %.
  Coincide con los umbrales del front (Q3).
- Orden: por vencimiento del SLA.
- `recontacto` es `true` si la persona tiene **cualquier** caso previo, activo o cerrado, propio de Línea Alma o del Equipo de
  Atención, y la atención no tiene resolución ni primer contacto. El front lo describe como «caso activo» (ver §5).

### 4.2 Detalle de la novedad

**Hecho.** El back parte de la respuesta de la atención APH y la ajusta: quita `notaAph`, `solicitante` y `aceptaPsicologia`,
renombra a `consentimientoAph` y `notasAph`, y agrega `casoActivo`, `recontacto`, `tomadaPorMi`, `tomadaPor`, `intentos`,
`intentosRealizados` y `gestionSimultanea`.

| Punto | Backend | Frontend | Efecto |
|---|---|---|---|
| `gestionSimultanea` | Siempre `false` (fijo) | `AlertaGestionSimultaneaComponent` lo lee | La alerta nunca aparece con el back real |
| `casoActivo` | Primer caso elegible, **puede venir `CERRADO`** | Lo presenta como caso activo | Texto engañoso si el caso está cerrado |
| Cierre por contención puntual | Devuelve `cierre.motivo = CONTENCION_PUNTUAL` con `observacion: null` y `numeroCaso` | El mock guarda la nota en `observacion` | La nota de la decisión no llega por este camino; está en `GET .../resolucion` (#12) |
| Datos de la persona | No hay `PATCH .../persona` | Bloque `DatosPersonaComponent`, oculto con `extensiones: false` | Sin efecto en producción |

### 4.3 Intentos de contacto

**Hecho, alineado.** Cuerpo `{ version, fechaHora, resultado, nota, justificacion }`.

- Máximo 9. El noveno cierra la atención con `cierre.motivo = NO_CONTACTO`. El décimo responde `422 INTENTOS_AGOTADOS`.
- `protocolo`: `PROTOCOLO_1`, `PROTOCOLO_2`, `PROTOCOLO_3` y `ADICIONAL` desde el cuarto.
- Exige novedad **tomada por quien escribe** (`422 NOVEDAD_NO_TOMADA`), pendiente (`422 NOVEDAD_CERRADA`) y `version` vigente
  (`409 CONFLICTO_VERSION`).
- `resultado` debe ser un código activo de `resultados-intento`. Los 7 códigos del back son los mismos del mock del front.

| Validación | Backend | Frontend |
|---|---|---|
| `nota` | 5 a 2000 | 5 a 1000 (más estricto, no rompe) |
| `justificacion` | Obligatoria desde el 4.º intento, 10 a 2000 | Máximo 1000. **Por verificar** si el front exige el mínimo de 10 (§11) |
| `fechaHora` | ISO con zona, no futura | Conversión `datetime-local` a ISO en `dominio/seguimientos.ts` |
| Advertencias de día y horario | No las valida | Solo las muestra el front (son avisos, no bloquean) |

### 4.4 Primer contacto

**Hecho.** Cuerpo admitido: `version`, `consentimiento`, `persona`, `valoracionRiesgo { nivel, descripcion }`, `dimensiones`,
`presuntoAgresor { nombres, apellidos, vinculo, convivencia, observaciones }`, `acuerdos`, `proximoControl`, `vincularA`.
Respuesta `201 { numeroCaso, idAtencion, version, estadoAtencion, vinculado }`, igual a `PrimerContactoRespuestaDto`.

Qué hace el back: crea el caso en `casopsicologia` (o lo vincula a uno existente, propio o del Equipo de Atención), guarda el
contenido clínico en `primercontactopsicologia`, deja la atención en `ABIERTO_ACTIVO` y genera una nota automática con riesgo
y acuerdos. La prioridad del caso sale del triaje (ALTO→ALTA, MEDIO→MEDIA, BAJO→BAJA).

Diferencias a resolver:

| # | Punto | Backend | Frontend | Quién ajusta |
|---|---|---|---|---|
| PC-1 | Longitud de `valoracionRiesgo.descripcion` y `acuerdos` | 10 a **2000** | 10 a **3000** | Front (bajar a 2000) o Back (subir a 3000) |
| PC-2 | Error nuevo `422 RECONTACTO_PENDIENTE` | Lo lanza si la persona solo tiene casos **cerrados**, no hay resolución y no se envió `vincularA` | Solo maneja `CASO_ACTIVO_EXISTENTE`; este caería como mensaje genérico del servidor | Front: tratarlo y llevar a Recontactos |
| PC-3 | Después de guardar | Devuelve `numeroCaso` | Navega a `/linea-alma/psicologia/casos/{numeroCaso}` | El expediente no existe en el back (§7): `404` |
| PC-4 | `persona` | Solo 8 campos (`primerNombre`, `segundoNombre`, `primerApellido`, `segundoApellido`, `telefonoPrincipal`, `correoPersonal`, `ciudad`, `estrato`) | El front ya envía solo esos | Alineado |
| PC-5 | `dimensiones-salud-mental` | 15 códigos provisionales `DIM_01…DIM_15` | Los mismos placeholder | Alineado; falta la lista oficial (Q6) |
| PC-6 | Si hubo resolución `CASO_NUEVO` | Fuerza caso nuevo y rechaza otro `vincularA` | No lo contempla de forma explícita | Supuesto: funciona, porque el front enviaría `CASO_NUEVO` o nada. Probar |

---

## 5. Recontactos

**Conclusión: el backend está hecho, pero con reglas más ricas que las del front. Hay que rehacer parte de la pantalla.**

### 5.1 Qué hace hoy cada lado

| Tema | Backend (`RecontactoPsicologiaService`) | Frontend (`recontactos.page`, `RecontactoDto`) |
|---|---|---|
| Qué es un recontacto | Atención `PENDIENTE_PSICOLOGIA`, sin resolución ni primer contacto, de una persona con algún caso **activo o cerrado** (propio o del Equipo de Atención) | Persona con **un caso activo** que volvió a llamar |
| Casos que ofrece | `casosDisponibles[]`: todos los elegibles, cada uno con `numeroCaso`, `estado`, `fechaApertura`, `profesional`, `numeroSeguimientos`, `proximoControl`, `ultimaNota` | `casoActivo` (un solo objeto) |
| Toma de la novedad | Devuelve `tomadaPorMi` y `tomadaPor`. **Resolver exige que la novedad esté tomada por quien resuelve** (`422 NOVEDAD_NO_TOMADA`) | No muestra quién la tomó ni ofrece «Tomar» |
| Cuerpo de la resolución | `version`, `decision`, `numeroCaso`, `nota`, `reabrirCaso`, `estadoAtencion` | `version`, `decision`, `numeroCaso`, `nota` |
| Vincular a caso | Si el caso está cerrado exige `reabrirCaso: true`; lo reabre y deja evento `REAPERTURA`. La atención queda `EN_SEGUIMIENTO` | No tiene el concepto de reabrir |
| Contención puntual | Exige `estadoAtencion` ∈ `CERRADO` \| `EN_SEGUIMIENTO`. Permite caso cerrado sin reabrir | Asume que la atención siempre se cierra; no envía `estadoAtencion` |
| Caso nuevo | No admite `numeroCaso` ni `reabrirCaso`. La atención sigue `PENDIENTE_PSICOLOGIA` y el primer contacto queda forzado a caso nuevo | Igual |
| Nota | 5 a 1000 | 5 a 1000 |
| Respuesta | `{ idAtencion, version, decision, numeroCaso, estadoAtencion, reabrioCaso }` | Igual, sin `reabrioCaso` |
| Consultar una resolución ya tomada | `GET .../{id}/resolucion` → `{ decision, numeroCaso, nota, reabrioCaso, fecha, autor }` | No se usa |
| Errores | `RECONTACTO_YA_RESUELTO`, `NOVEDAD_NO_TOMADA`, `NOVEDAD_CERRADA`, `NOVEDAD_NO_ENCONTRADA`, `CONFLICTO_VERSION`, `RESOLUCION_NO_ENCONTRADA`, `400` por campo | Maneja `RECONTACTO_YA_RESUELTO` y conflicto |

### 5.2 Qué pasaría hoy con el backend real

| # | Desfase | Efecto | Gravedad |
|---|---|---|---|
| RC-1 | El back no envía `casoActivo`; envía `casosDisponibles[]` | La plantilla lee `r.casoActivo.numeroCaso` y falla al pintar la lista | **Bloqueante** |
| RC-2 | La novedad debe estar tomada | Toda resolución responde `422 NOVEDAD_NO_TOMADA`; la pantalla no permite tomarla | **Bloqueante** |
| RC-3 | Contención puntual sin `estadoAtencion` | `400` en `estadoAtencion` | **Bloqueante** para esa decisión |
| RC-4 | Vincular a un caso cerrado sin `reabrirCaso` | `400` en `reabrirCaso` | **Bloqueante** cuando el caso está cerrado |
| RC-5 | Varios casos elegibles | El front no deja elegir cuál | Funcional |
| RC-6 | Textos | Hablan de «caso activo» y de que la contención «cierra la atención»; con el back ninguna de las dos es siempre cierta | Contenido (validar con el equipo) |
| RC-7 | El mock del front no replica estas reglas | La demo se comporta distinto al servidor | Hay que actualizar `mocks/psicologia.handlers.ts` |
| RC-8 | Enlace «Abrir el expediente» | Lleva a `/casos/{numeroCaso}`, que no existe en el back | Depende del §7 |

### 5.3 Decisiones que debe tomar el equipo antes de ajustar

1. ¿El recontacto sobre un caso **cerrado** es el comportamiento que quiere producto? El back lo implementó así; el contrato
   original del front (RN-ALMA-06, F2) hablaba solo de caso activo.
2. En la contención puntual, ¿quién decide si la atención queda `CERRADO` o `EN_SEGUIMIENTO`, y con qué texto se le pregunta a
   la profesional?
3. ¿La toma se hace desde la misma pantalla de recontactos o se obliga a pasar por la bandeja?

---

## 6. Mi agenda

**Conclusión: la pantalla existe y funciona contra el mock; el backend no tiene nada.**

**Frontend (hecho).** `GET /psicologia/agenda?desde&hasta&alcance`, con `alcance` `mios` o `todos`. Espera
`AgendaItemDto[]`: `numeroCaso`, `nombreCompleto`, `proximoControl`, `numeroSeguimientos`, `profesional`, `recordatorio
{ estado, correo, fechaEnvio }`. Rango por defecto: hoy más 14 días. Marca «Hoy» y «Pendiente de registrar» si la fecha ya
pasó. «Todo el equipo» lo ve quien edita en APH y en Psicología (hoy COORDINADOR y ADMIN).

**Backend (hecho).** No hay controlador ni servicio de agenda. Lo que sí existe para construirla:

| Dato que pide el front | ¿Existe en el back? |
|---|---|
| `proximoControl` | Sí: `casopsicologia.proximocontrol`, que se escribe en el primer contacto |
| `profesional` | Sí: `casopsicologia.idprofesional` |
| `nombreCompleto` | Sí, vía `idpersona` o los datos de la atención |
| `numeroSeguimientos` | **No**: para casos propios el back devuelve `0` fijo, porque no hay tabla de seguimientos |
| `recordatorio` | **No**: no hay envío de correo ni estado de recordatorio |
| Controles posteriores al primero | **No**: sin seguimientos, `proximocontrol` solo se actualiza al vincular otra atención |

**Supuesto.** Una agenda mínima (casos activos con `proximocontrol` en el rango, filtrada por profesional) se puede servir
solo con `casopsicologia`. La agenda completa depende de que existan los seguimientos (§7).

Pendientes propios del front en esta pantalla:

- Los campos «Desde» y «Hasta» son `type="date"` nativos, no `matDatepicker` (en UAD ya se migraron).
- Usa etiqueta flotante, no el estilo de tarjetas con `EtiquetaCampoComponent` del resto de Línea Alma.
- La regla de «Todo el equipo» se deduce de dos permisos; conviene un permiso propio cuando se fije la matriz de roles.

---

## 7. Expediente del caso, seguimientos, cierre y PDF

**Hecho.** El front tiene la pantalla completa (`caso.page`, `SeguimientosComponent`, `CierreCasoDialogComponent`) y consume
`GET /casos/{numeroCaso}`, `GET`/`POST .../seguimientos`, `POST .../cierre` y `GET .../pdf`. **Ninguno existe en el backend**,
y el catálogo `motivos-cierre-psicologia` tampoco (`CatalogoAlmaService` responde `404`).

Lo que el front espera y Backend aún debe definir:

- Seguimientos con `valoracionRiesgo` obligatoria, `deseaContinuar`, `proximoControl` y recordatorio por correo. Contador de
  controles que no bloquea después del tercero (RN-ALMA-05).
- Cierre con `{ version, motivo, observacion }` y motivos `OBJETIVOS_CUMPLIDOS`, `PERSONA_NO_DESEA_CONTINUAR`,
  `REMITIDA_A_OTRO_SERVICIO`, `NO_CONTACTO`, `OTRO` (placeholder del front).
- PDF del expediente (el front espera descarga directa, con tiempo máximo).
- Un punto de diseño abierto: el back vincula atenciones tanto a `casopsicologia` como a `caso` del Equipo de Atención. El
  expediente debe resolver los dos orígenes con el mismo `numeroCaso`.

Este bloque condiciona a los otros dos: la agenda completa y el enlace «Abrir el expediente» de recontactos dependen de él.

---

## 8. Roles y acceso

| Tema | Backend | Frontend |
|---|---|---|
| Escritura en Psicología | `PROFESIONAL`, `COORDINADOR`, `ADMIN` | Matriz: los mismos (`alma.psicologia.editar`). **En la práctica solo ADMIN**, por `ROLES_HABILITADOS_PSICOLOGIA` |
| Lectura | Los anteriores más `REVISOR` | Igual en la matriz |
| Cerrar caso | Sin implementar | COORDINADOR no tiene `alma.psicologia.cerrar` (inconsistencia D-PSI-11 sin resolver) |
| Especialidad | No distingue psicóloga de otro `PROFESIONAL` | Tampoco |
| `ALMA_COORDINACION` | Existe el rol (`update_add_rol_coordinacion_alma.sql`) y `/alma/auditoria` lo exige | **No aparece en el front**: no está en `RolAlma` ni en `auth.service.ts` (F-1 sigue abierto) |
| Permisos por endpoint | Tablas `endpoint` y `endpointrole`, cargadas por los scripts SQL | No aplica |

**Hecho.** `GET /alma/bandeja/psicologia` no llama a `verificarRol` en el servicio. **Supuesto:** el control lo hace la tabla
`endpointrole` (script `update_permisos_derivacion_psicologia.sql`). No se confirmó qué roles tiene asignados.

**Riesgo operativo.** Los permisos dependen de scripts que se ejecutan a mano. La migración de primer contacto dice que debe
**reejecutarse antes de desplegar recontactos**. Si QA no la corrió, los endpoints responden `403` aunque el código esté.

---

## 9. APH: estado resumido

Sin cambios de fondo desde la revisión del 24 de noviembre. Lo vigente:

| Tema | Estado al 30 nov. |
|---|---|
| Atenciones, triaje, derivación, cierre, bandeja, remisiones, contención, auditoría, consulta previa | Implementado en el back; el front lo consume |
| Texto de consentimiento (`textos-consentimiento`) | **Sigue sin cargarse** («No se carga texto de consentimiento hasta recibir una versión oficial»). Sin él no se puede derivar a Psicología, así que **no llega ninguna novedad real a la bandeja** |
| Campos de la revisión de flujos (`fechaNacimiento`, `identidadGenero`, `vinculoUniversidad`, `lugarOcurrencia`, `solicitante.correo`, `parentescoOtro`) | El back sigue sin admitirlos. El front los oculta con `extensiones: false` |
| Evidencias, novedades y cierre de remisiones | Sin endpoints en el back |
| Teléfono | Back `^\+?\d{7,15}$`; front 7 a 12 dígitos |
| Derivación interna | Sigue devolviendo `estado: "REGISTRADA"` y `fechaEnvio: null`; el front lo tolera |
| `gestionSimultanea` en la atención | Sigue `null` |

**Catálogos tras el hotfix (PR #28).** El back actualizó `parentescos-solicitante` (16), `destinos-internos` (7),
`rutas-externas` y `vinculos-agresor` (15). Quedan estas diferencias de código con el front:

| Catálogo | Backend | Frontend (mock y constantes) | Efecto |
|---|---|---|---|
| Sin decisión | `NO_ACEPTA_NO_DECIDE` | `SIN_DECISION` (`DESTINOS_SIN_DERIVACION`) | El front no reconoce la opción del back como «sin derivación» |
| Línea 123 | `LINEA_123` (el hotfix no la tocó; `RutaExternaAlmaService` exige ese código en peligro inminente) | `LINEA_123_AGENCIA_MUJER`, `LINEA_123_MUJER_ANTIOQUIA` (`DESTINOS_PELIGRO_INMINENTE`) | Peligro inminente con ruta externa fallaría contra el back |
| `vinculos-agresor` | 15 opciones | 8 en el mock | Sin efecto real (el front lee el catálogo del servidor); el mock quedó corto |
| `destinos-internos-aph`, `rutas-externas-aph`, `identidades-genero`, `vinculos-udea` | No existen como catálogo de `/alma` | El front los pide solo con `extensiones: true` | Sin efecto en producción |
| `motivos-cierre-psicologia` | No existe | Se pide al cerrar un caso | `404` (§7) |

---

## 10. Lista consolidada de desfases

Ordenada por impacto en Psicología, Recontactos y Mi agenda. La columna «Quién» es una propuesta.

| # | Desfase | Quién | Bloquea |
|---|---|---|---|
| 1 | Recontactos: `casosDisponibles[]` en vez de `casoActivo`, toma obligatoria, `estadoAtencion`, `reabrirCaso`, selección entre varios casos (RC-1 a RC-5) | Front, previa decisión de producto (§5.3) | Recontactos con back real |
| 2 | Actualizar el mock de recontactos a las reglas del back (RC-7) | Front | Que la demo refleje el servidor |
| 3 | `GET /alma/psicologia/agenda` no existe | Back | Mi agenda |
| 4 | `/alma/casos/*` (expediente, seguimientos, cierre, PDF) y `motivos-cierre-psicologia` no existen | Back | Expediente; agenda completa; paso posterior al primer contacto |
| 5 | Tras el primer contacto el front navega a un expediente inexistente (PC-3) | Front (mitigar) y Back (#4) | Flujo de primer contacto con back real |
| 6 | Error `RECONTACTO_PENDIENTE` sin tratar en el primer contacto (PC-2) | Front | Experiencia cuando solo hay casos cerrados |
| 7 | Longitudes 3000 frente a 2000 en primer contacto (PC-1) | Front o Back | `400` con textos largos |
| 8 | Texto de consentimiento sin cargar | Back y equipo clínico/legal | Que llegue cualquier novedad a Psicología en QA |
| 9 | `PATCH /psicologia/novedades/{id}/persona` no existe | Back | «Datos de la persona» en la novedad |
| 10 | `gestionSimultanea` fijo en `false` o `null` | Back | Alerta de gestión simultánea |
| 11 | Solo ADMIN entra a Psicología en el front; `ALMA_COORDINACION` no reconocido; COORDINADOR sin cierre | Equipo decide; Front aplica | Pruebas con usuarios reales de Psicología |
| 12 | Códigos de catálogo `NO_ACEPTA_NO_DECIDE` y `LINEA_123` distintos a los del front | Back y Front acuerdan uno | Remisiones APH con back real |
| 13 | `GET .../recontactos/{id}/resolucion` sin usar; la nota de la contención no llega en la novedad | Front | Trazabilidad de la decisión en pantalla |
| 14 | Agenda con campos de fecha nativos y sin estilo de tarjetas | Front | Consistencia visual |
| 15 | `CLAUDE.md` §5 y `revision-backend-vs-front-2026-11-20.md` dicen que recontactos no existe en el back | Front | Documentación al día |

---

## 11. Lo que no se verificó

- **QA:** no se probó ningún endpoint. No se sabe si el despliegue de QA corresponde a `3e0ae44` ni qué scripts SQL se
  ejecutaron (`migration_primer_contacto_psicologia.sql`, `update_permisos_gestion_psicologia.sql`,
  `hotfix_catalogos_linea_alma.sql`).
- **Roles de la bandeja:** no se leyó `update_permisos_derivacion_psicologia.sql`; los roles de `GET /alma/bandeja/psicologia`
  son un supuesto.
- **Justificación del intento:** no se confirmó si el front exige el mínimo de 10 caracteres desde el cuarto intento o solo
  la obligatoriedad.
- **Detalle campo a campo de la novedad:** se comparó la forma general y los campos que agrega Psicología; los que hereda de
  la atención APH (`derivaciones`, `rutasExternas`, `omisionTriaje`, `sla`) se dan por alineados según la revisión del 24 nov.
- **Rama `hotfix/linea-alma-regresion-tecnica`** del backend: tiene un commit por delante de `main` (29 nov.) que solo agrega
  pruebas de SLA. No cambia el contrato.
- **Módulo antiguo** `/linea-alma/atencion-pr` y `LineaAlmaController`: fuera de esta revisión.

---

## 12. Siguientes pasos propuestos

Las fechas quedan por acordar en la reunión de análisis.

| Acción | Responsable | Fecha | Resultado esperado |
|---|---|---|---|
| Cruzar este documento con las observaciones de producto para Psicología, Recontactos y Mi agenda | Frontend y Backend | Por acordar | Lista única de ajustes, cada uno marcado como front, back o ambos |
| Decidir las tres preguntas de recontactos (§5.3) | Producto con el equipo de atención | Por acordar | Reglas cerradas para ajustar la pantalla |
| Confirmar versión desplegada y scripts aplicados en QA | Backend | Por acordar | Saber contra qué se puede probar |
| Definir contrato de agenda y de `/alma/casos/*` partiendo de los DTO del front | Backend, con revisión de Frontend | Por acordar | Contrato acordado antes de implementar |
| Ajustar recontactos y su mock al contrato real (#1, #2, #6, #13) | Frontend | Por acordar | Recontactos probado con HTTP |
| Cargar texto de consentimiento provisional en QA | Backend | Por acordar | Derivaciones reales llegando a la bandeja |
| Definir qué roles entran a Psicología además de ADMIN | Equipo | Por acordar | `ROLES_HABILITADOS_PSICOLOGIA` y matriz actualizadas |
