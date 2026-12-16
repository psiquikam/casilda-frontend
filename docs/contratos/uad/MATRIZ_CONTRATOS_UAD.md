# Matriz requisito → UI → contrato → endpoint — UAD Equipos 3 y 4

**Actualizada el 2026-12-15** con el estado del backend (`casilda-backend/docs/UAD_BACKEND_ENTREGA{1,2,3,4}.md`) y las decisiones P1 a P6 y T1 a T9 del 2026-12-15.

Estados: `REUTILIZABLE`, `ADAPTACIÓN`, `PARCIAL`, `NO ENCONTRADO`, `NO VERIFICABLE`, `PENDIENTE DE VALIDACIÓN`.

- **BACKEND E1 / E2 / E3:** el endpoint existe en `main` del backend (la Entrega 3 entró con el PR #24 del 2026-11-23). Falta desplegarlo y probarlo.
- **BACKEND E4:** existe en la rama `feat/12/023/casilda/uad-integracion` del backend.
- **UI:** la pantalla funciona con los adaptadores HTTP y mock (un adaptador por puerto). Ninguna pantalla se ha probado todavía contra un servidor desplegado.
- Toda la NDA queda como Entrega 3 (antes figuraba también como Entrega 1).

## Entrega 1 (implementada en el frontend y en el backend)

| Requisito | UI (archivo) | Modelo TS / schema OpenAPI | Endpoint (operationId) | Estado |
|---|---|---|---|---|
| UAD-NOT-01 Bandejas NDI y NDA separadas | `paginas/bandeja-noticias` (pestañas) | `TipoNoticia` | `GET /uad/noticias?tipo=` (`listarNoticias`) | BACKEND E1, UI |
| UAD-NOT-02 Consecutivo NDI/NDA asignado por el servidor | Bandeja y cabecera de evaluación | `NoticiaResumen.consecutivo` | (lo genera la radicación) | BACKEND E1 |
| UAD-NOT-03 NDI remitida conserva su `casoId` | Escenario `NDI-2026-000144` | `OrigenNoticia.actorRemitente`, `casoId` | `listarNoticias` / `obtenerNoticia` | BACKEND E1, UI |
| UAD-NOT-04 NDA sin identidad | Bandeja (fila "No aplica"), evaluación ("Noticia anónima") | `DetalleExpandible`, `reportante: null` | `listarNoticias`, `obtenerNoticia` | BACKEND E1, UI |
| UAD-NOT-05/06 Reparto Equipo 3 / Equipo 4 | Filtrado por el servidor (mock) | `dominio/competencia.ts` (solo para simular) | `listarNoticias` | BACKEND E1, UI |
| UAD-NOT-07 "No sé" visible a ambos | Fila expandible "visible a ambos equipos" | `clasificada` | `listarNoticias` | BACKEND E1, UI |
| UAD-NOT-08 Reclasificación y aviso de revisión simultánea | Evaluación: "Guardar clasificación", chip "En revisión por otra persona" (solo mock, D-UAD-31), 409 | `ClasificacionRequest/Response`, `RevisionConcurrente`, `version` | `POST /uad/noticias/{id}/clasificacion` (`clasificarVinculacion`) | BACKEND E1, UI |
| UAD-NOT-09 NDA visibles a ambos | Pestaña NDA | — | `listarNoticias` | BACKEND E1, UI |
| UAD-NOT-10 Columnas de la bandeja | Tabla de la bandeja | `NoticiaResumen` | `listarNoticias` | BACKEND E1, UI |
| UAD-NOT-11 Fila expandible sin "Asunto" ni expediente | Fila con teléfono, correo y hechos | `DetalleExpandible` | `listarNoticias` | BACKEND E1, UI |
| UAD-NOT-12 Historial de ingreso, estados y responsables | Columna "Historial de actuaciones" | `EventoHistorial` | `GET /uad/noticias/{id}/historial` (`historialNoticia`) | BACKEND E1, UI |
| UAD-EVA-01 Detalle de la evaluación | `paginas/evaluacion-noticia` | `NoticiaDetalle` | `GET /uad/noticias/{id}` (`obtenerNoticia`) | BACKEND E1, UI |
| UAD-EVA-02 Cuatro decisiones según validaciones | Radios habilitados por `accionesDisponibles` | `TipoDecision`, `AccionNoticia`, `motivosNoDisponible` | `POST /uad/noticias/{id}/decisiones` (`registrarDecisionEvaluacion`) | BACKEND E1, UI |
| UAD-EVA-03 Evaluar no crea caso | GET seguro; prueba de página y de mock | — | `obtenerNoticia` | BACKEND E1, UI |
| UAD-EVA-04/05 Subsanación sin cierre automático | Subformulario "Solicitar información", tarjeta de solicitud vencida | `SolicitudInformacionDatos`, `SolicitudInformacionVigente` | `registrarDecisionEvaluacion`; respuesta en E3 | BACKEND E1 y E3, UI. Solo con reporte radicado con cuenta (T5, BACKEND E4) |
| UAD-EVA-06/07 Casos asociados solo en evaluación | `componentes/casos-asociados` (dentro de "Continuar trámite") | `CasoAsociado` | `GET /uad/noticias/{id}/casos-asociados` (`consultarCasosAsociados`) | BACKEND E1, UI |
| UAD-EVA-08 Vincular conserva el ID y el consecutivo | Modo "Sí: vincular" con selección y confirmación | `ContinuarTramiteDatos.modoCaso = VINCULAR_EXISTENTE` | `registrarDecisionEvaluacion` | BACKEND E1, UI |
| UAD-EVA-09 No vincular por coincidencia de documento | Casilla obligatoria de "mismos hechos" | `confirmaMismosHechos` | `registrarDecisionEvaluacion` | BACKEND E1, UI |
| UAD-EVA-10 Registrar quién consultó o asoció | Evento `CASOS_ASOCIADOS_CONSULTADOS` | `EventoHistorial` | (efecto del servidor) | BACKEND E1, UI |
| UAD-EVA-11 Expediente opcional y aviso a la víctima | Campo "(opcional)", estado de notificación en el resultado | `expedienteUad`, `NotificacionEstado` | `registrarDecisionEvaluacion` | BACKEND E1 (notificación siempre `PENDIENTE`: no hay servicio de correo) |
| UAD-EVA-12 Admisión operativa ≠ inicio jurídico | Textos de la decisión y de la confirmación | — | — | Hecho (UI) |
| UAD-ID-05/06/07 IDs nuevo o conservado; expediente opcional | Cabecera de identificadores; `CONSERVAR_ASIGNADO` | `ModoCaso` | `registrarDecisionEvaluacion` | BACKEND E1, UI |
| UAD-REM-01 a 06 Remisión por competencia | Subformulario sin radicado de salida y con justificación opcional | `RemisionCompetenciaDatos` | `registrarDecisionEvaluacion` | BACKEND E1, UI |
| Inhibitorio (BIT §8, §16) | Subformulario con aviso de pendiente jurídico; justificación obligatoria | `InhibitorioDatos` | `registrarDecisionEvaluacion` | BACKEND E1, UI; causales PENDIENTE DE VALIDACIÓN |
| Decisión registrada en campos propios (P3) | Tarjeta «Decisión registrada» en la evaluación, solo lectura | `NoticiaDetalle.decision` (`DecisionRegistrada`) | `obtenerNoticia` | BACKEND E4, UI |
| UAD-PRU-03 / UAD-SEG-08 Descarga autorizada y registrada | Botón "Descargar" (mock entrega archivo sintético) | `EvidenciaMetadato` | `GET /uad/evidencias/{id}/descarga` (`descargarEvidencia`) | BACKEND E1, UI |
| Catálogos (causales, entidades, tipos de solicitud) | Selects de la evaluación | `MaestroUad` (= `MaestroDTO`) | `GET /maestros/uad-*` | BACKEND E1 |
| Contexto y competencias del usuario | Panel de simulación, "Acceso restringido", aviso «Solo consulta» | `ContextoUsuarioUad`, `dominio/contexto-uad.ts` | `GET /uad/contexto` (`obtenerContextoUad`) | BACKEND E1, UI |
| Roles ADMIN y coordinación (P2, D-UAD-03) | Bandejas, evaluación y Gestionar caso: ADMIN con ambos equipos; coordinación sin formularios ni botones de escritura | `CapacidadUad.LECTURA_GLOBAL`, 403 `SIN_PERMISO` | Todas las de lectura; escritura → 403 | BACKEND E4, UI |

## Entrega 2 (implementada en el frontend y en el backend)

| Requisito | UI (archivo) | Modelo TS / schema OpenAPI | Endpoint (operationId) | Estado |
|---|---|---|---|---|
| UAD-CAS-01/02 Tercera bandeja con columnas acordadas | `paginas/bandeja-casos` | `CasoUadResumen` | `GET /uad/casos` (`listarCasosUad`) | BACKEND E2, UI |
| UAD-CAS-03 Fecha de admisión | Columna y cabecera | `fechaAdmision` | `listarCasosUad`, `obtenerCasoUad` | BACKEND E2, UI |
| UAD-CAS-04 a 07 Competencia por fase y equipo | Bandeja filtrada por el servidor | `faseActual`, `equipoResponsable`, `equipoInstructor`, `equipoDecisor` | `listarCasosUad` | BACKEND E2, UI |
| UAD-CAS-08 a 10 Traslado instrucción → decisión | Acción permanente "Finalizar etapa de instrucción" con casilla y diálogo | `TrasladoRequest`, `ResultadoAccionCaso.visibleParaUsuario` | `POST /uad/casos/{id}/traslado-decision` (`finalizarInstruccion`) | BACKEND E2, UI |
| UAD-CAS-11 "Pliego de cargos" no traslada | Actuación ordinaria; prueba de mock | — | `registrarActuaciones` | BACKEND E2, UI |
| UAD-CAS-12 Solo bandejas activas por rol, equipo y fase | Bandeja de casos | `EstadoGestionUad` | `listarCasosUad` | BACKEND E2, UI |
| Casos activos y finalizados con lectura global (P2, D-UAD-23) | Filtro «Estado de la gestión» y columna «Gestión UAD» en la bandeja de casos | `FiltroEstadoGestion` | `GET /uad/casos?estadoGestion=` | BACKEND E4, UI |
| Bitácora §7 Catálogo por fase y equipo | `paginas/gestionar-caso` (casillas) | `ActuacionDisponible`, `CodigoActuacion` | `GET …/actuaciones/catalogo` (`catalogoActuaciones`) | BACKEND E2, UI (Mediación PENDIENTE) |
| Bitácora §8 Acciones permanentes siempre visibles | Lista "Acciones permanentes" | `permanente`, `pendienteValidacion` | `catalogoActuaciones` | BACKEND E2, UI |
| Bitácora §8 Sin decisiones incompatibles en una confirmación | Ordinarias y permanentes en operaciones separadas | — | `registrarActuaciones` rechaza permanentes | BACKEND E2, UI |
| UAD-HIS-01 a 05 Guardar con confirmación; observaciones opcionales | Botón "Guardar actuación" + diálogo | `RegistrarActuacionesRequest` | `POST …/actuaciones` (`registrarActuaciones`) | BACKEND E2, UI |
| UAD-HIS-06/07 Traslado y recursos no borran ni cierran | Prueba de mock | — | `finalizarInstruccion`, `registrarActuaciones` | BACKEND E2, UI |
| UAD-HIS-08 Historial consultable y auditable | Tabla "Historial de actuaciones" | `EventoHistorial` (+ `RECTIFICACION` reservado) | `GET …/historial` (`historialCaso`) | BACKEND E2 / PENDIENTE DE VALIDACIÓN (rectificación) |
| UAD-ID-07 Expediente registrable después | "Registrar" / "Corregir" en la cabecera | `ExpedienteRequest`, evento `EXPEDIENTE_ACTUALIZADO` | `PATCH …/expediente` (`registrarExpedienteUad`) | BACKEND E2, UI |
| UAD-PRU-01 a 05 Pruebas del caso | Tabla con descarga; "Cargar prueba" deshabilitado | `EvidenciaMetadato` | `GET …/evidencias` (`evidenciasCaso`), `descargarEvidencia` | BACKEND E2, UI; carga PENDIENTE DE VALIDACIÓN |
| UAD-REM-01 a 06 Remisión desde Gestionar caso | Acción permanente con formulario; tarjeta «Remisión por competencia registrada» (P3) | `RemisionCompetenciaCasoRequest`, `CasoUadDetalle.remision` | `POST …/remisiones-competencia` (`remitirCasoPorCompetencia`) | BACKEND E2 (registro estructurado: E4), UI |
| UAD-RUT-01 a 05 Remisión a otro actor de la Ruta (P5) | Acción permanente con actor destino, motivo y confirmación; lista «Remisiones a otros actores de la Ruta» | `RemisionRutaRequest`, `CasoUadDetalle.remisionesRuta` | `POST …/remisiones-ruta` (`remitirActorRuta`) | BACKEND E4, UI. Queda `PENDIENTE_RECEPCION`: el actor destino aún no la recibe |
| Inhibitorio y Terminación desde Gestionar caso | Visibles y deshabilitadas con motivo | `pendienteValidacion` | — | PENDIENTE DE VALIDACIÓN |

## Entrega 3 (transversal)

| Requisito | UI | Schema | Endpoint propuesto | Estado |
|---|---|---|---|---|
| UAD-FOR-01 a 11 Formulario general | Formulario de reporte existente; **solo se agregó el acceso a la queja anónima** | `ReporteCasoRequest` (real) | `POST /reportes` (real) | ADAPTACIÓN, bloqueado por D-UAD-05. El backend ya crea la NDI al radicar (D-UAD-17, regla provisional) |
| UAD-FOR-12 Acceso visible a la queja anónima | Enlace junto a la selección de ruta en `formulario-anonimo` (flag `uadQuejaAnonima`) | — | — | Hecho (UI) |
| UAD-FOR-12, UAD-NOT-02/04, UAD-SEG-06 Queja anónima NDA | `paginas/queja-anonima` (`/uad/queja-anonima`, pública, flag `uadQuejaAnonima`) | `RadicacionNdaRequest/Response` | `POST /uad/noticias-anonimas` (`radicarNoticiaAnonima`), sin credenciales | BACKEND E3, UI. 429 con `Retry-After` (D-UAD-29): BACKEND E4; la UI dice cuánto esperar |
| UAD-NOT-02, UAD-EVA-04 «Mis reportes disciplinarios» (P1) | `paginas/mis-reportes` (`/mis-reportes`, rol USUARIO, flag `uadMisReportes`); convive con «Seguimiento de trámite» | `MiReporteResumen`, `MiReporteDetalle` | `GET /mis-reportes`, `GET /mis-reportes/{codigo}` | BACKEND E3, UI. Solo reportes que llegaron a la UAD; textos aprobados provisionalmente (P6, D-UAD-32) |
| UAD-EVA-04/05 Respuesta a la subsanación | `paginas/mi-reporte` (`/mis-reportes/:codigo`): formulario de respuesta con confirmación. La evaluación muestra la respuesta a la UAD | multipart `respuesta` (`evidencias` → 400) | `POST /reportes/{codigo}/solicitudes-informacion/{id}/respuesta` | BACKEND E3, UI, solo texto (D-UAD-09) |

## Mapeo contrato → TypeScript → puerto → adaptadores

| Schema OpenAPI | Tipo TS (`contratos/uad-api.types.ts`) | Método del puerto (`UadApiPort`) | HTTP (`UadHttpAdapter`) | Mock (`UadMockAdapter`) |
|---|---|---|---|---|
| `ContextoUsuarioUad` | `ContextoUsuarioUad` | `obtenerContexto()` | `GET /uad/contexto` | Deriva del rol (`AuthService`) como el backend; ADMIN con ambos equipos (el panel «Actuar como» puede limitarlo a uno). |
| `Pagina` + `NoticiaResumen` | `Pagina<NoticiaResumen>` | `listarNoticias(filtro)` | `GET /uad/noticias` (`sort=fechaRecepcion,desc`) | Filtra por competencia (o todo con lectura global), estado, fechas y consecutivo; pagina. |
| `NoticiaDetalle` | `NoticiaDetalle` | `obtenerNoticia(id)` | `GET /uad/noticias/{id}` | Calcula `accionesDisponibles` (solo consulta para la coordinación) y devuelve `decision`; 404 si no es visible. |
| `ClasificacionRequest/Response` | ídem | `clasificarVinculacion(id, cuerpo)` | `POST …/clasificacion` | Exige versión vigente; puede quitar la visibilidad. |
| `CasoAsociado[]` | `CasoAsociado[]` | `consultarCasosAsociados(id)` | `GET …/casos-asociados` | Por clave sintética de persona; registra la consulta. |
| `DecisionEvaluacionRequest/Response` | ídem | `registrarDecision(id, cuerpo)` | `POST …/decisiones` | `validarDecision` + efectos + 409. |
| `EventoHistorial[]` | ídem | `historialNoticia(id)` | `GET …/historial` | Append-only en memoria. |
| binario | `Blob` | `descargarEvidencia(id)` | `GET /uad/evidencias/{id}/descarga` | Archivo de texto sintético. |
| `MaestroDTO[]` | `MaestroUad[]` | `catalogo(nombre)` | `GET /maestros/{nombre}` | `CATALOGOS_MOCK`. |
| `Pagina` + `CasoUadResumen` | `Pagina<CasoUadResumen>` | `listarCasos(filtro)` | `GET /uad/casos` (`fase`, `estadoGestion`) | Equipos: activos de su equipo en su fase. Lectura global: ambos equipos según `estadoGestion`. |
| `CasoUadDetalle` | `CasoUadDetalle` | `obtenerCaso(id)` | `GET /uad/casos/{id}` | 404 si no es del equipo y la fase del usuario. |
| `ActuacionDisponible[]` | ídem | `catalogoActuaciones(id)` | `GET …/actuaciones/catalogo` | `catalogoParaCaso()` (`dominio/catalogo-actuaciones.ts`). |
| `RegistrarActuacionesRequest` → `ResultadoAccionCaso` | ídem | `registrarActuaciones(id, cuerpo)` | `POST …/actuaciones` | `validarActuaciones()`; un evento por actuación; sin cambio de fase. |
| `EventoHistorial[]` | ídem | `historialCaso(id)` | `GET …/historial` | Append-only en memoria. |
| `EvidenciaMetadato[]` | ídem | `evidenciasCaso(id)` | `GET …/evidencias` | Pruebas copiadas de la noticia al admitir. |
| `ExpedienteRequest` → `ResultadoAccionCaso` | ídem | `registrarExpediente(id, cuerpo)` | `PATCH …/expediente` | Guarda valor anterior y nuevo en el historial. |
| `TrasladoRequest` → `ResultadoAccionCaso` | ídem | `finalizarInstruccion(id, cuerpo)` | `POST …/traslado-decision` | Cambia fase y equipo; `visibleParaUsuario: false` para el instructor. |
| `RemisionCompetenciaCasoRequest` → `ResultadoAccionCaso` | ídem | `remitirCasoPorCompetencia(id, cuerpo)` | `POST …/remisiones-competencia` | Gestión UAD `FINALIZADA`; guarda `remision`; no envía nada. |
| `RemisionRutaRequest` → `ResultadoAccionCaso` | ídem | `remitirActorRuta(id, cuerpo)` | `POST …/remisiones-ruta` | `validarRemisionRuta()`; gestión sigue activa; agrega a `remisionesRuta` con `PENDIENTE_RECEPCION`, evento `REMISION_RUTA`. |
| `RadicacionNdaRequest` → `RadicacionNdaResponse` | ídem | `UadRadicacionPort.radicarNoticiaAnonima(cuerpo)` | `POST /uad/noticias-anonimas` con `SIN_CREDENCIALES` | `UadMockStore.radicarNda()`: consecutivo NDA, sin reportante ni contacto; aparece en la bandeja NDA. |
| `Pagina` + `MiReporteResumen` | `Pagina<MiReporteResumen>` | `UadMisReportesPort.listar(page, size)` | `GET /mis-reportes` | NDI del formulario web con reportante; nunca NDA ni remitidas. |
| `MiReporteDetalle` | `MiReporteDetalle` | `UadMisReportesPort.obtener(codigo)` | `GET /mis-reportes/{codigo}` | 404 si no es propio. |
| multipart `respuesta` → `MiReporteDetalle` | ídem | `UadMisReportesPort.responder(codigo, solicitudId, respuesta)` | `POST /reportes/{codigo}/solicitudes-informacion/{id}/respuesta` | Mismas reglas del backend; deja la respuesta en el store que lee la evaluación. |
| `ErrorResponse` / `ValidationErrorResponse` | `ErrorResponseUad` → `ErrorUad` | (errores de todos) | `interpretarErrorUad` (lee `Retry-After` en 429) | Mismo intérprete, desde `HttpErrorResponse` simulado. |
