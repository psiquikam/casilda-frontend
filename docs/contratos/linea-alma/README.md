# Contratos de API — Módulo Línea Alma (submódulo APH): guía, convenciones y decisiones

> **Para:** equipo de Backend de CASILDA (y, por las fronteras, el desarrollo de Psicología en el front)
> **De:** equipo de Frontend (`casilda-frontend`, Angular 21) — submódulo APH
> **Fecha:** 6 de noviembre de 2026
> **Estado (actualizado el 14 de diciembre de 2026):** el backend ya publicó los endpoints de Línea Alma. Este
> documento nació como propuesta el 6 de noviembre; lo que rige hoy está en la **sección 0**. Las secciones 1 a 3
> y 5 a 7 se conservan como guía y como registro de las decisiones tomadas.
>
> Nota de existencia previa: el front tiene un servicio heredado hacia `{apiBaseUrl}/linea-alma/registros…`
> (`src/app/services/linea-alma.service.ts`). Su pantalla `/linea-alma/atencion-pr` **ya no tiene ruta** desde el 14 de
> diciembre de 2026; el componente y el servicio siguen en el repositorio como candidatos a retiro. Ver D-ALMA-12.

## 0. Vigencia y contrato vigente (14 de diciembre de 2026)

Esta sección manda sobre el resto de la carpeta. Lo que dice sale de dos fuentes: el código del frontend
(verificado con sus pruebas) y lo que Backend acordó por escrito el 14 de diciembre de 2026 para la rama
`feat/linea-alma-integracion-frontend`. **Supuesto a confirmar:** ese backend estaba compilado y con pruebas
escritas, sin desplegar; nada de lo que sigue se probó contra QA.

### 0.1 Índice de vigencia

| Documento | Estado | Qué usar de él |
|---|---|---|
| `README.md` (este) | Vigente | Sección 0 completa, convenciones (§3), matriz (§4) e interruptores (§5). Las decisiones D-ALMA del §7 son históricas |
| `contrato-aph-atenciones.md` | Vigente con cambios | Rutas y formas de `/atenciones-aph` y `/personas/consulta`. No aplica: consentimiento en APH, rol `TECNICO_APH` |
| `contrato-aph-derivaciones-bandeja-contencion.md` | Vigente con cambios | Remisiones, rutas, bandeja APH, contención y auditoría. No aplica: sus catálogos, consentimiento en APH |
| `contrato-revision-flujos-2026-11.md` | Vigente | Solicitante, lugar de ocurrencia, evidencias, listados por perfil, novedades de remisión. Prevalece sobre los dos anteriores |
| `contrato-psicologia-bandeja-novedades.md` | Vigente con cambios | Bandeja, novedad, intentos y primer contacto. No aplica: 9 intentos, orden por defecto del §3.1 |
| `contrato-psicologia-casos-seguimientos-recontactos.md` | Reemplazado en parte | Sirve como contexto. Las formas reales están en 0.3 |
| `pedidos-backend-revision-2026-12-05.md` | Atendido en la rama del backend | B-2 |
| `pedidos-backend-postrevision-2026-12-11.md` | En implementación (iteración 2) | BE-PP-02 atendido; BE-PP-01 y BE-PP-03 son las banderas `caracterizacionAmpliada` y `ordenBandeja` (ver 0.4) |
| `pedidos-backend-postrevision-2026-12-13.md` | Atendido en la rama del backend | BE-PI-01 y BE-PI-02 |
| `contrato-formulario-violeta-2026-12.md` | Fase 3, en implementación (iteración 2) | Bloques del Formulario Violeta. Estado de cada bandera en 0.4 |
| `contrato-ajustes-post-revision-2026-12.md` | Fase 3, en implementación (iteración 2) | Contacto efectivo, reserva de caso, controles y bandeja con seguimientos. Estado de cada bandera en 0.4 |
| `plan-formulario-violeta-pendientes-psicologia-2026-12-04.md` | Plan, fase 3 | Plan y pedidos a Backend del Formulario Violeta |
| `analisis-pendientes-psicologia-formulario-2026-12-04.md` | Histórico | Foto del 4 de diciembre |
| `estado-actual-front-back-2026-11-30.md` | Histórico | Foto del 30 de noviembre |
| `linea-alma-brecha-pedido-vs-construido-2026-11-30.md` | Histórico | Cruce con lo pedido por producto |
| `revision-backend-vs-front-2026-11-20.md` | Histórico | Foto del 20 de noviembre |
| `pendientes-backend-rama-aph.md` | Histórico | Pedido inicial de APH |

### 0.2 Lo que rige donde los documentos se contradicen

| Tema | Rige | Dónde se ve en el frontend |
|---|---|---|
| Máximo de intentos de contacto | 5 en todos los entornos, sin bandera. Si la novedad trae `maximoIntentos`, se usa ese valor | `shared/types/alma.types.ts` (`MAX_INTENTOS_CONTACTO`), `psicologia/services/novedades-psicologia.service.ts` |
| Contacto efectivo y conteo | Ocupa número de intento y nunca cierra la novedad | `psicologia/dominio/protocolo-intentos.ts` |
| Consentimiento en APH | APH no lo captura ni lo envía, ni al derivar a Psicología ni en sus remisiones. Psicología sí | `aph/services/atenciones-aph.service.ts` (`derivarAPsicologia` envía solo `version`) |
| Estado del backend | Tiene publicados los endpoints de APH, bandeja, novedades, intentos, primer contacto y recontactos; expediente, seguimientos, cierre, PDF y agenda están en su rama de integración | No hay «propuesta v0»: lo que falta está en 0.4 |
| Recontactos | `casosDisponibles[]`, toma obligatoria, `estadoAtencion` y `reabrirCaso` (ver 0.3) | `psicologia/dominio/recontactos.ts` |
| Ruta de creación de la atención | `POST /alma/atenciones-aph` | `aph/services/atenciones-aph.service.ts` |
| Evidencias de la atención | Hasta 5 archivos; PDF, JPG o PNG; 10 MB por archivo; 25 MB en total. Son límites propios, distintos de los del reporte de caso | `shared/evidencias/evidencias-alma.ts` |
| Código de «no acepta / no decide» | `SIN_DECISION`. `NO_APLICA` sigue igual | `shared/types/alma.types.ts` (`DESTINOS_SIN_DERIVACION`) |
| Orden por defecto de la bandeja de Psicología | En plazo (vence antes, primero), después vencidos, al final cerrados | `psicologia/dominio/orden-bandeja.ts` |
| Seguimiento del caso | Lleva `valoracionRiesgo`; nota de 5 a 3000 caracteres | `psicologia/components/seguimientos/` |
| Catálogos de APH | Los de `contrato-revision-flujos-2026-11.md` | `mocks/alma-mock-seed.ts` |
| Discapacidad | Arreglo `persona.discapacidades` (fase 3, BE-PP-01 pendiente) | `shared/components/caracterizacion-form/` |
| Vínculos del agresor | 15 en el código de ambos lados. Los documentos hablan de 18. **Sin resolver**: lo decide producto | `mocks/alma-mock-seed.ts` |
| Teléfono | El servidor admite 7 a 10 dígitos o internacional con `+`. El frontend solo deja escribir 7 a 10 dígitos | `shared/components/caracterizacion-form/caracterizacion-campos.ts` |
| Contención post-cierre | Cuerpo `{idAtencion, numeroCaso, nota}`, sin `tipoContexto`. `numeroCaso` puede ser un caso anterior cerrado o un `CAS-` de Psicología cerrado, de la misma persona | `aph/services/contenciones-alma.service.ts` |
| Cierre heredado del caso | Al cerrar el caso, sus atenciones quedan con `cierre: {motivo, observacion, fecha, numeroCaso}`. Con `numeroCaso` el cierre viene del caso y no cuenta como cierre por «No contacto» | `psicologia/services/novedades-psicologia.service.ts` (`cerradaPorNoContacto`) |
| Auditoría | La consultan `ADMIN`, `ALMA_COORDINACION` y `REVISOR` (decisión del Tech Lead, iteración 2) | `shared/permisos/alma-permisos.ts` |
| Nombre del presunto agresor | Con la bandera `violencias` viaja en `primerNombre`, `segundoNombre`, `primerApellido` y `segundoApellido`; con la bandera apagada, en `nombres` y `apellidos`. Nunca mezclados (el servidor responde 400). Al leer, el servidor devuelve las dos formas | `shared/http/alma-contrato.interceptor.ts` |
| Registro de un control (`registro`) | Pasa por la misma capa de contrato del primer contacto: `registro.persona` y `registro.presuntoAgresor` en cuatro campos de nombre y cada bloque con su bandera | `shared/http/alma-contrato.interceptor.ts` |
| `perfilOrigen` de una remisión | El frontend lo envía; el servidor lo deriva del rol y solo usa el que llega si quien registra es `ADMIN` | `shared/components/panel-derivaciones/` |
| Errores de seguridad | `401 NO_AUTENTICADO` y `403 SIN_PERMISO`, con `{codigo, mensaje, detalles}` | `shared/http/alma-error.ts` |
| Límite de consultas | `429 LIMITE_CONSULTAS` en `GET /bandeja/aph`, `/auditoria` y `/personas/consulta`, sin `Retry-After` | `shared/http/alma-error.ts` (tipo `limite`) |

### 0.3 Formas reales del ciclo del caso y de los recontactos

Rutas relativas a `{apiBaseUrl}/alma`. Los tipos del frontend están en `src/app/linea-alma/shared/types/alma-psicologia-dto.ts`
y cada operación tiene su prueba de contrato en `psicologia/services/*.spec.ts`.

| Operación | Cuerpo o consulta | Respuesta y reglas |
|---|---|---|
| `GET /casos/{numeroCaso}` | Sin consulta | `CasoDto`. `404 CASO_NO_ENCONTRADO`. `primerContacto` viene siempre (objeto o `null`). `pdfDisponible` es `true` solo con el caso `CERRADO`. `numeroSeguimientos` cuenta solo los seguimientos (0 en un caso nuevo): el frontend suma el primer contacto como control 1 |
| `POST /casos/{numeroCaso}/seguimientos` | `{version, nota (5 a 3000), valoracionRiesgo, deseaContinuar, proximoControl?}`. Lista cerrada: otro campo responde `400` | `201` con el `CasoDto`. `recordatorio`: `null` si no continúa; `{estado: "PENDIENTE", correo, fechaEnvio: null}` con correo; `{estado: "SIN_CORREO"}` sin correo. Todavía no se envía ningún correo. Errores: `409 CONFLICTO_VERSION`, `422 CASO_CERRADO`, `400 VALIDACION` |
| `POST /casos/{numeroCaso}/cierre` | `{version, motivo, observacion?}`. `observacion` hasta 2000; con `OTRO` es obligatoria, mínimo 10 | `200` con el `CasoDto`. Cierra también las atenciones vinculadas |
| `GET /casos/{numeroCaso}/pdf` | Sin consulta | Síncrono. `200 application/pdf`. `422 PDF_NO_DISPONIBLE` si el caso no está cerrado. El error llega en JSON aunque la petición sea binaria |
| `GET /psicologia/agenda` | `desde`, `hasta` (`YYYY-MM-DD`, días de Bogotá, `hasta` incluido, máximo 92 días), `alcance` (`mios` o `todos`) | Arreglo de `AgendaItemDto`. `alcance=todos` lo puede usar cualquier rol que lea la agenda. Rango inválido: `400` con `detalles.desde` |
| `GET /psicologia/recontactos` | Sin consulta | Arreglo de `RecontactoDto` con `casosDisponibles[]` (puede traer casos cerrados), `tomadaPorMi` y `tomadaPor` |
| `POST /psicologia/recontactos/{id}/resolucion` | `{version, decision, numeroCaso, nota}` más `estadoAtencion` (`CERRADO` o `EN_SEGUIMIENTO`) **solo** con `CONTENCION_PUNTUAL`, y `reabrirCaso: true` **solo** al vincular a un caso `CERRADO` | Exige que la novedad esté tomada por quien resuelve. Un campo condicional de más o de menos responde `400` |
| `GET /psicologia/recontactos/{id}/resolucion` | Sin consulta | Decisión ya tomada, o `404 RESOLUCION_NO_ENCONTRADA` |

Catálogo `motivos-cierre-psicologia` (provisional, pendiente de validar con el equipo): `OBJETIVOS_CUMPLIDOS`,
`PERSONA_NO_DESEA_CONTINUAR`, `REMITIDA_A_OTRO_SERVICIO`, `NO_CONTACTO`, `OTRO`.

### 0.4 Fase 3: banderas de `environment.lineaAlma.bloques` (iteración 2, 14 de diciembre de 2026)

El contrato exacto de cada bandera (método, ruta, campos y errores) se acordó con Backend en
`COORDINACION_FRONT_BACK_LINEA_ALMA.md`, sección 5 (documento de trabajo del equipo, fuera de este repositorio), y está
fijado en los specs `*.fase3.spec.ts` de `aph/services` y `psicologia/services` y en `shared/http/alma-contrato.interceptor.spec.ts`.
Una bandera se enciende en producción solo cuando Backend confirma por escrito que su parte está implementada y con
pruebas en verde. **Nada de esto se probó contra QA.**

| Bandera | Tarea | Qué destapa | En `environment.prod.ts` |
|---|---|---|---|
| `ordenBandeja` | F3-02 | `sort=columna,direccion` en la bandeja de Psicología | Encendida |
| `remisionEspecialistas` | F3-03 | `grupo` en el catálogo de destinos y `entidadOtra` en rutas externas | Encendida |
| `caracterizacionAmpliada` | F3-04 | 16 campos de persona, `discapacidades[]` y 12 catálogos | Encendida |
| `violencias` | F3-05 | Tipología, contexto de los hechos y presunto agresor en cuatro campos de nombre | Encendida |
| `evaluacion` | F3-06 | Bloque `evaluacion` y `GET /diagnosticos` | Encendida |
| `contactoEfectivo` | F3-07 | Intento `CONTACTO_EFECTIVO`, `iniciar-atencion` y sus dos errores 422 | Encendida |
| `controlesVioleta` | F3-08 | `registro` en el seguimiento, origen de las remisiones y `409 REMISION_YA_ABIERTA` | Encendida |
| `reservaCaso` | F3-09 | `POST .../reserva-caso` y `numeroCasoReservado` | Encendida |
| `seguimientosEnBandeja` | F3-10 | Controles en la bandeja, filtro `tipo` y `POST /casos/{n}/control/tomar` | Encendida |

**Requisitos del despliegue con las banderas encendidas.** El backend de la misma iteración, con
`update_fase3_formulario_violeta.sql` aplicado (paso 17 de su guía de despliegue). Además, tres banderas dependen de una
propiedad del servidor que nace apagada: `contactoEfectivo` de `APP_ALMA_FASE3_CONTACTO_EFECTIVO`, `controlesVioleta` de
`APP_ALMA_FASE3_CONTROLES_VIOLETA` y `seguimientosEnBandeja` de `APP_ALMA_FASE3_SEGUIMIENTOS_EN_BANDEJA`. Sin la propiedad
la regla del servidor no se aplica (no llegan `ATENCION_NO_INICIADA` ni `REMISION_YA_ABIERTA`), y en el caso de
`seguimientosEnBandeja` el filtro «Tipo» de la bandeja responde `400`. La tabla de diagnósticos del servidor tiene solo ocho
de prueba: falta cargar el CIE-10 oficial antes de usar `evaluacion` con datos reales. `CONTACTO_EFECTIVO` no viene en el
catálogo `resultados-intento`; la pantalla pone su etiqueta.

En desarrollo y en la demo todas están encendidas, contra el servidor simulado. Siguen provisionales, a la espera de
producto (preguntas P-06 a P-09 del diagnóstico de brechas): si la atención concertada cambia el semáforo, si «Tomar
control» reasigna todo el caso, qué pasa con un código de caso reservado que no se usa, y los catálogos del Formulario
Violeta (incluidos los 15 o 18 vínculos del agresor).

---

## Documentos de este paquete

| Archivo | Contenido |
|---|---|
| `README.md` (este) | Guía para proponer contratos (H-0.4), plantilla, convenciones, permisos, interruptores, decisiones. |
| `contrato-aph-atenciones.md` | `GET /personas/consulta` (F2), `/atenciones-aph` (crear, leer, actualizar, triaje, derivar a Psicología F1/F3, cierre). |
| `contrato-aph-derivaciones-bandeja-contencion.md` | Derivaciones internas, rutas externas (F6), bandeja APH, tomar remisión, contención post-cierre, auditoría, catálogos. |
| `contrato-psicologia-bandeja-novedades.md` | **Psicología (Jonathan):** bandeja con SLA, notificaciones, tomar/liberar, detalle de la novedad, intentos (1 a 5), primer contacto (`CAS-…`). Decisiones D-PSI-01…11. |
| `contrato-psicologia-casos-seguimientos-recontactos.md` | **Psicología (Jonathan):** expediente, seguimientos, cierre, PDF, agenda y recontactos. Decisiones D-PSI-12…19. |
| `contrato-revision-flujos-2026-11.md` | **Revisión de flujos (2026-11):** unificación APH + primer respondiente. Solicitud directa/indirecta, lugar de ocurrencia, evidencias, listados de remisión por perfil, novedades por remisión y datos de la persona desde Psicología. Prevalece donde difiera. |

Fuentes: `docs/plan-implementacion-front-linea-alma.md` (plan, Anexo A) y
`docs/levantamiento-requerimientos-linea-alma.md`. Skill aplicado: `.claude/skills/contrato-backend/SKILL.md`.

---

## 1. Cómo proponer un contrato a Backend (H-0.4)

1. Copie la plantilla (§2) a `docs/contratos/linea-alma/contrato-<tema>.md`.
2. Todo lo que afirme del front se verifica leyendo el archivo y se cita su ruta. Todo lo que afirme del
   backend sin haberlo visto se rotula **Propuesta / pendiente**.
3. Cumpla la **Definición de Listo** del plan §10.3: método y ruta · roles (§4 de este README) · request y
   response con **ejemplo JSON** · validaciones y reglas `RN-ALMA-*` · códigos de error · paginación/filtros ·
   enums · efectos colaterales (notificaciones, correos, auditoría).
4. Abra un PR con la etiqueta `contrato`. Lo revisa Backend y, si toca una frontera (F1–F7), también la otra
   persona del front (cambios en `contracts/frontera` solo por PR con ambos revisores; plan §10.1).
5. Mientras Backend responde, el front sigue contra el mock (§5). Al publicarse el servicio se apaga el
   interruptor de su grupo **sin tocar componentes**.

## 2. Plantilla

```markdown
# Contrato de API — <tema>
> **Para / De / Fecha / Estado** (qué existe hoy y qué falta, con fecha absoluta)
## 1. Contexto y qué se necesita (+ archivos de referencia del front)
## 2. Decisiones que necesitamos de Backend   (decisión · opciones · recomendación · impacto en el front)
## 3. Endpoint(s)    (método, ruta relativa, roles, request/response JSON, códigos de estado)
## 4. Diccionario de campos   (campo · tipo · obligatorio · regla · control del front)
## 5. Validaciones en servidor
## 6. Errores   ({ codigo, mensaje, detalles })
## 7. Maestros
## 8. Privacidad y seguridad
## 9. Compatibilidad
## 10. Criterios de aceptación   (casillas comprobables con curl/Postman)
## 11. Qué hará el frontend cuando el endpoint exista
```

## 3. Convenciones comunes (propuesta)

Verificado en el front: `shared/http/alma-api.client.ts`, `shared/http/alma-error.ts`, `shared/types/alma-dto.ts`.

| Tema | Convención |
|---|---|
| Prefijo | `{apiBaseUrl}/alma` (`AlmaApiClient.PREFIJO`). Las rutas de los contratos son relativas a él. `{apiBaseUrl}` sale de `src/environments/`. |
| Autenticación | JWT en `Authorization: Bearer` (lo pone `authInterceptor`). `401` cierra sesión en el front; `403` solo falla la operación. |
| JSON | `camelCase` (el ER usa `snake_case`; el front adapta en `aph/services/*`). Ver Q14. |
| Fechas | ISO-8601 **con zona** (`2026-11-06T14:30:00-05:00`; el front también envía `Z`). Excepción: `fechaActivacion` de rutas externas viaja `YYYY-MM-DD` (D-ALMA-10). |
| Listas paginadas | `?page=0&size=20` → `{ "items": [], "page": 0, "size": 20, "total": 0 }`. El front usa `size=10`. |
| Listas por contexto | `derivaciones/internas`, `rutas-externas`, `auditoria` devuelven **arreglo simple** (no paginado). |
| Concurrencia | Recursos mutables exponen `version` (entero). `PATCH`/acciones la reciben; si no coincide → `409 CONFLICTO_VERSION`. Cada escritura exitosa la incrementa. |
| Error estándar | `{ "codigo": "STRING", "mensaje": "texto en español", "detalles": {} }`. Para `400`, `detalles` es `{ "<campoDelDTO>": "mensaje" }` (clave con punto para anidados: `persona.numeroIdentificacion`). Ver D-ALMA-03. |
| Catálogos | `GET /catalogos/{nombre}` → `[ { "codigo", "etiqueta", "activo" } ]`. El front solo muestra `activo: true`. |
| Zona horaria / reloj | El SLA se calcula con `ahoraServidor` y `venceEn`; el front **no** usa el reloj del navegador para decidir «vencido» (R6). |

### Códigos de error que el front ya traduce a mensajes

Verificado en `shared/http/alma-error.ts` (`MENSAJES_POR_CODIGO`): `CONSENTIMIENTO_REQUERIDO`,
`REMISION_YA_TOMADA`, `NOVEDAD_YA_TOMADA`, `CONFLICTO_VERSION`, `ATENCION_NO_EDITABLE`, `TRIAJE_REQUERIDO`,
`RUTAS_PENDIENTES`, `PSICOLOGIA_PENDIENTE`, `PERSONA_SIN_CASO_CERRADO`. Para `400`/`422` con otro código se muestra el
`mensaje` del servidor (por eso debe estar en español y no culpabilizar). `5xx` muestra un texto genérico.
**Los códigos `VALIDACION`, `ATENCION_INCOMPLETA`, `ATENCION_NO_ENCONTRADA`, `RUTA_NO_ENCONTRADA`,
`CATALOGO_NO_ENCONTRADO` los usa el mock** (`mocks/aph.handlers.ts`) y se proponen como estándar. Psicología añade
`NOVEDAD_NO_TOMADA`, `NOVEDAD_CERRADA`, `NOVEDAD_NO_ENCONTRADA`, `INTENTOS_AGOTADOS`, `CASO_ACTIVO_EXISTENTE`,
`CASO_CERRADO`, `CASO_NO_ENCONTRADO`, `RECONTACTO_YA_RESUELTO` y `PDF_NO_DISPONIBLE` (ya traducidos).

## 4. Matriz de roles y permisos (verificado en `shared/permisos/alma-permisos.ts`)

Los permisos los aplica la interfaz (acción oculta y `almaPermisoGuard`); **el Backend es la autoridad y responde
`403 SIN_PERMISO`** a lo que no corresponde. «Eliminar» no existe (Q13). Roles desde el 14 de diciembre de 2026:
`ALMA_APH` (reemplaza a `TECNICO_APH`), `ALMA_PSICOLOGIA`, `ALMA_COORDINACION`, `REVISOR` y `ADMIN`. `COORDINADOR` y
`PROFESIONAL` (Equipo de Atención) ya no tienen permisos en Línea Alma.

| Permiso (clave) | ADMIN | ALMA_APH | ALMA_PSICOLOGIA | ALMA_COORDINACION | REVISOR |
|---|:-:|:-:|:-:|:-:|:-:|
| `alma.aph.crear` | sí | sí | no | no | no |
| `alma.aph.consultar` | sí | sí (el servidor: solo las suyas) | sí | sí | sí |
| `alma.aph.editar` | sí | sí | no | no | no |
| `alma.aph.cerrar` | sí | sí | no | no | no |
| `alma.aph.bandeja` | sí | sí | no | sí | sí |
| `alma.psicologia.crear`, `.editar`, `.cerrar` | sí | no | sí | no | no |
| `alma.psicologia.consultar` | sí | no | sí | sí | sí |
| `alma.notasClinicas.consultar` | sí | **no** | sí | sí | sí |
| `alma.pdf.consultar` | sí | **no** | sí | sí | sí |
| `alma.pdf.exportar` | sí | **no** | sí | no | no |
| `alma.alertaSeguimiento.consultar` | sí | sí | sí | sí | sí |
| `alma.auditoria.consultar` | sí | no | no | sí | sí |

La interfaz queda más cerrada que el servidor en dos puntos, a propósito: descargar el PDF (el servidor también lo
permite a `ALMA_COORDINACION` y `REVISOR`) y la contención post-cierre desde Psicología (el servidor la permite a
`ALMA_PSICOLOGIA`). La tabla completa por endpoint es la del acuerdo con Backend del 14 de diciembre de 2026.

Rutas del front: `/linea-alma/aph/{nueva, remisiones, atenciones/:idAtencion}` (`aph/routes.ts`) y
`/linea-alma/psicologia/{bandeja, novedades/:idAtencion, casos/:numeroCaso, agenda, recontactos}` (`psicologia/routes.ts`).

## 5. Interruptores mock/real (verificado en `src/environments/environment*.ts` y `mocks/alma-mock.interceptor.ts`)

`environment.lineaAlma.mocks` (hoy `true` en desarrollo, `false` en `environment.prod.ts`). Poner un grupo en
`false` hace que sus peticiones salgan a red; no se cambia ningún componente.

| Grupo | Endpoints que cubre | Contrato |
|---|---|---|
| `catalogos` | `GET /catalogos/{nombre}` | derivaciones-bandeja-contencion |
| `personas` | `GET /personas/consulta` | atenciones |
| `atencionesAph` | `/atenciones-aph` y sus acciones | atenciones |
| `derivaciones` | `/derivaciones/internas`, `/rutas-externas` | derivaciones-bandeja-contencion |
| `bandejaAph` | `/bandeja/aph`, `…/tomar` | derivaciones-bandeja-contencion |
| `contenciones` | `/contenciones-post-cierre` | derivaciones-bandeja-contencion |
| `auditoria` | `GET /auditoria` | derivaciones-bandeja-contencion |
| `bandejaPsicologia` | `GET /bandeja/psicologia`, `/psicologia/notificaciones`, `…/tomar`, `…/liberar` | psicologia-bandeja-novedades |
| `novedades` | `GET /psicologia/novedades/{id}`, `…/intentos`, `…/primer-contacto` | psicologia-bandeja-novedades |
| `casos` | `/casos/{n}`, `…/seguimientos`, `…/cierre`, `…/pdf` | psicologia-casos-seguimientos-recontactos |
| `agenda` | `GET /psicologia/agenda` | psicologia-casos-seguimientos-recontactos |
| `recontactos` | `GET /psicologia/recontactos`, `…/resolucion` | psicologia-casos-seguimientos-recontactos |

## 6. Fronteras con Psicología

| ID | Frontera | Contrato donde vive |
|---|---|---|
| F1 | Derivación APH → Psicología (`idAtencion`, triaje, nota, consentimiento, canal, `fechaDerivacion`, `sla`) | atenciones §3.6 |
| F2 | Recontacto (`seguimientoActivo`, `tieneCasoCerrado`; **+ `ultimoCasoCerrado`**) | atenciones §3.1 |
| F3 | SLA (`horasLimite`, `venceEn`, `ahoraServidor`) | atenciones §3.6 y bandeja |
| F5 | Consentimiento (`otorgado`, `medio`, `fechaRegistro`; **+ `versionTexto`**) | atenciones §4, derivaciones |
| F6 | Derivaciones/rutas y contención reutilizables con `contexto = { tipo, id }` | derivaciones-bandeja-contencion |
| F7 | Concurrencia y errores (`version`, 409) | este README §3 |

Desde Psicología (consumidor): F1 y F3 en la bandeja (`bandeja-psicologia`), F2 en recontactos
(`contrato-psicologia-casos-seguimientos-recontactos.md` §3.6), F4/F5 en el primer contacto, F6 en el expediente
(`PanelDerivaciones` con contexto `CASO`). Los códigos de error de Psicología que el front traduce están en
`alma-error.ts` y se listan en §6 de cada contrato de Psicología.

## 7. Registro de decisiones y pendientes (D-ALMA-*)

Cada una tiene un supuesto con el que el front ya funciona. «Impacto» = qué cambia en el front según la respuesta.

| # | Decisión | Recomendación | Impacto en el front | Relacionada |
|---|---|---|---|---|
| **D-ALMA-01** | **Resuelta el 2026-12-14: el rol es `ALMA_APH`.** Texto original. **Rol del Técnico APH:** el front asume el código `TECNICO_APH` (en `auth.service.ts`: `ROLES_CASILDA`, normalizador que reconoce cualquier rol que contenga `APH`). ¿Existe en `rol.codigo`? ¿Qué trae el login en `rol`/`roles`? | Crear el rol `TECNICO_APH` (nombre «Técnico APH») y devolverlo en `roles` del login. | Si el código difiere, se cambia `ROLES_CASILDA` y la tabla de §4: una línea. | P-02 |
| **D-ALMA-02** | **Estado `BORRADOR`** (no está en el levantamiento). `POST /atenciones-aph` crea en `BORRADOR` y genera `ALMA-…`; **`PUT …/triaje` mueve `BORRADOR → EN_GESTION_APH`** y exige `motivoConsulta` no vacío (si falta: `422 ATENCION_INCOMPLETA` con `detalles.motivoConsulta`). Tomar una remisión la pasa a `EN_GESTION_APH` directamente. | Adoptar así. Alternativa: endpoint `POST …/finalizar`. | Con alternativa, el paso 4 del stepper llamaría `finalizar` antes del triaje. | Q1, Q4 |
| **D-ALMA-03** | **Formato de error:** el plan (A.1) fija `{ codigo, mensaje, detalles }`; el resto del backend (p. ej. `/contenidos`) responde `400 { message, validationErrors }`. El front de Alma acepta **ambos** (`alma-error.ts` lee `detalles`, `validationErrors`, `mensaje` y `message`). | Un solo formato por módulo: el de A.1 para Alma. | Ninguno si Backend usa cualquiera de los dos; solo cambia qué se documenta. | Q14 |
| **D-ALMA-04** | **Derivar a Psicología sin triaje:** si el triaje se omitió por peligro inminente no hay `horasLimite`. Supuesto del front: `422 TRIAJE_REQUERIDO` también con omisión; la persona debe registrar el triaje después (un `PUT triaje` posterior es válido mientras la atención sea editable). | Aceptar. Alternativa: SLA por defecto del nivel más exigente (12 h). | Con alternativa se quita el aviso en `paso-derivacion`. | Q3 |
| **D-ALMA-05** | **Adición a F2:** `ultimoCasoCerrado: { numeroCaso, fechaCierre } \| null` además de `tieneCasoCerrado`. Sin él la contención post-cierre no sabe sobre qué caso registrarse. | Añadir (aditivo). Es dato no clínico. | Sin él, H-1.7 queda deshabilitado. | Q8 |
| **D-ALMA-06** | **Adición a F5:** `consentimiento.versionTexto` (código de versión del texto aceptado). | Añadir y guardarlo: sin versión no se puede demostrar qué texto aceptó la persona. | Opcional para el front (`versionTexto?`). | Q9 |
| **D-ALMA-07** | **Acceso a auditoría por rol:** el front muestra `GET /auditoria` a quien tenga `alma.aph.consultar` (ADMIN, COORD, PROF, TAPH, REV). La matriz del levantamiento no lo define. | Decidir; la auditoría contiene nombres de usuarios internos. | Se cambia la condición en `detalle-atencion.page.html`. | RNF-ALMA-003 |
| **D-ALMA-08** | **Documento inmutable en PATCH:** `persona.tipoIdentificacion`/`numeroIdentificacion` solo se envían al crear; el front los deshabilita después (`nueva-atencion.page.ts`, `construirDto`). | Ignorar o rechazar (`400`) si llegan en PATCH. | Ninguno. | – |
| **D-ALMA-09** | **Catálogos placeholder:** los códigos de `alma-mock-seed.ts` (p. ej. `NO_ACEPTA_PSICOLOGIA`, `LINEA_123`) son inventados por el front; los oficiales no se han entregado. | Backend define los códigos. Excepción: **`SPYB` y `LINEA_123` están en el código** (`DESTINOS_PELIGRO_INMINENTE`, `alma.types.ts`) por la excepción de RN-ALMA-02: o se conservan o se expone un indicador en el catálogo. | Si cambian, se actualiza esa constante. | Q6 |
| **D-ALMA-10** | **`fechaActivacion` de rutas externas** viaja como fecha `YYYY-MM-DD` (campo `type="date"`), no datetime. | Aceptar fecha; Backend la interpreta en zona del servidor. | Con datetime, se construye el instante en el front. | – |
| **D-ALMA-11** | **Cambió el 2026-12-12: APH ya no exige consentimiento en sus remisiones; Psicología sí.** Texto original. **Consentimiento en rutas externas:** el plan H-1.5 solo lo exige a las internas; RN-ALMA-02 lo exige a «rutas externas/internas». El front lo exige a **ambas**, salvo `peligroInminente` hacia `SPYB` (interna) o `LINEA_123` (externa). | Mantener (RN-ALMA-02 prevalece). Backend debe repetir la regla. | Si solo internas, se quita el bloque en la rama externa del panel. | RN-ALMA-02 |
| **D-ALMA-12** | **Convivencia con `/linea-alma/registros`** (módulo heredado, `LineaAlmaService`). ¿Se reemplaza, se migra o conviven? | Convivir hasta migrar datos; no reutilizar `ALMA-…` entre ambos. | Ninguno ahora. | – |
| **D-ALMA-13** | **Código de «ya tomada»:** APH usa `REMISION_YA_TOMADA` (409); Psicología, `NOVEDAD_YA_TOMADA` (plan A.3-3). | Dos códigos, mismo `409`. | El front ya traduce ambos. | RNF-ALMA-001 |

### Pendientes del plan (§12.1) que afectan a APH

| Q | Cómo afecta a APH | Supuesto del front |
|---|---|---|
| Q1 estados | Etiquetas, filtros y contratos de estado | `alma.types.ts` es el único lugar; estados del flujo para la atención |
| Q2 `id_caso` FK | Derivaciones/rutas/contención se asocian por `contexto = { tipo, id }` | `ATENCION_APH` + `ALMA-…` |
| Q3 SLA | Qué se muestra en bandeja «mis atenciones» y detalle | Reloj desde `fechaDerivacion`; Backend entrega `venceEn` y `ahoraServidor` |
| Q4 momento del `ALMA-…` | Se genera al primer guardado (borrador) | Sí; un borrador consume consecutivo |
| Q5 variables de caracterización | Campos de `persona` solo | `caracterizacion-campos.ts` único punto de extensión |
| Q6 catálogos | Todos los de APH | Placeholders (D-ALMA-09) |
| Q8 contención puntual | Contención post-cierre no suma seguimientos | Nota `POST_CIERRE` |
| Q9 consentimiento digital | Texto, versión, archivo | Texto desde catálogo; casilla + marca de tiempo; sin archivo |
| Q13 «Eliminar» | No se construye | – |
| Q14 camelCase | Todo el contrato | `camelCase` |
| Q15 gestión simultánea | Alerta en detalle | Campo `gestionSimultanea` en la atención |
