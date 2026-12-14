# Informe de trabajo — Seguridad a personas y bienes (SPyB) y usuario no funcionario (Fase 2)

**Fecha:** 14 de diciembre de 2026
**Repositorios:** `casilda-frontend` y `casilda-backend`
**Alcance:** (1) integración front↔back de SPyB, (2) cierre de brechas de la «Planificación completa Fase 2» para la persona usuaria no funcionaria.

---

## 1. Resumen

| Bloque | Estado | Dónde |
|---|---|---|
| Integración SPyB (solicitudes, registros, evidencias) | Hecho, PR abiertos | Front PR #69, Back PR #41 |
| Corrección de errores 500 → 400 en el backend | Hecho | Back PR #41 |
| Manual de SPyB actualizado | Hecho | `docs/manual-seguridad-personas-bienes/` |
| Mis reportes / Seguimiento real (HU-04) | Hecho (front y back) | ramas nuevas, sin subir |
| Últimos reportes en el inicio (HU-01) | Hecho | front |
| Correo al crear reporte (HU-06) | Hecho (back, apagado por defecto) | back |
| Recordatorio de cita 24 h antes (HU-07) | Hecho (back, apagado por defecto) | back |
| IP y versión del texto en habeas data (HU-09) | Hecho (back) | back |
| «Volver al inicio» uniforme (HU-03) | Hecho | front |
| Reflujo a 320 px y texto al 200 % en las vistas nuevas (HU-05) | Hecho y con prueba automática | front |
| Prueba contra QA de lo nuevo | **Pendiente**: QA no tiene el backend nuevo | — |
| Recorrido manual en el navegador de SPyB | **Pendiente** (QA devolvió 502 durante la sesión) | — |

---

## 2. Parte 1 — Integración de Seguridad a personas y bienes

### Frontend (rama `feat/12/023/casilda/spyb-integracion-backend`, PR #69)
- Modelos con `CASO_SOLICITADO`, `idSolicitud`, `codigoSolicitud`, `evidencias`, `version`, `origen`.
- `SpybApiClient.getBlob`; `SpybRegistroService.adjuntarEvidencias` y `descargarEvidencia`.
- «Reporte de novedad del vigilante» crea el registro y sube los archivos.
- Almacén de solicitudes de acompañamiento conectado al backend (`cargar()`, `asignar()` devuelve `Observable`).
- Detalle con la solicitud y descarga de evidencias; Coordinación en **solo lectura** (el servidor le responde 403 al observar/asignar).
- El aviso de demostración nombra solo las partes que siguen simuladas.
- Banderas de `environment.ts` ajustadas (solicitudes y catálogos ya no simulados en desarrollo) y pruebas actualizadas.
- Documento de integración: `docs/contratos/seguridad-personas-bienes/integracion-backend-2026-12-14.md`.

### Backend (rama `fix/12/023/casilda/errores-400-spyb`, PR #41)
- `GlobalExceptionHandler`: cuerpo ilegible, parte multipart ausente y parámetro ausente ahora responden **400** (antes 500).

### Pruebas contra QA (cuentas de prueba de SPyB)
Login, crear/adjuntar/listar/ficha de registros, observaciones, sugerencias, descarga, subsanación, crear caso, declarar independiente, radicar solicitudes presencial y virtual, listar, asignar/reasignar, evidencias de solicitud, y validaciones 400/404: **todo correcto**. Permisos verificados: Central 403 en conteos/vincular; Coordinación 403 en observar/asignar.
Datos de prueba que quedaron en QA: registros SPB-2026-00003/4/5 y solicitudes SOL-20…SOL-25.

### Manual
`manual-usuario-seguridad-personas-y-bienes` (md, html y pdf) con la sección 16 de integración.

---

## 3. Parte 2 — Usuario no funcionario (Fase 2)

Cruce contra «Planificación completa Fase 2»:

| HU | Qué pedía | Qué había | Qué se hizo |
|---|---|---|---|
| HU-01 | Inicio con últimos casos | Solo saludo y accesos | `UltimosReportesComponent` (código, estado, fecha; nunca el relato) |
| HU-02 | Registro con habeas data | Ya existía | Sin cambios |
| HU-03 | Volver al inicio en todas las vistas | Solo en login y pocas pantallas | `VolverInicioComponent` en ambos diseños (menú lateral y horizontal) |
| HU-04 | Consultar el estado de un caso | Prototipo simulado, sin backend | Backend `mis-reportes` + pantalla real |
| HU-05 | Diseño responsivo | Pendientes de reflujo | Vistas nuevas sin desborde a 320 px y 200 % de texto, con prueba |
| HU-06 | Correo al crear un reporte | No existía | Backend |
| HU-07 | Recordatorio de cita | No existía | Backend (tarea programada) |
| HU-09 | Guardar aceptación de términos con IP | Solo la casilla | Backend guarda IP y versión del texto |

### 3.1 Backend (rama `feat/12/023/casilda/fase2-usuario-no-funcionario`, commit `6c88d2f`)

**Mis reportes (HU-04)**
- `GET /reportes/mis-reportes?page=&size=` (máximo 50 por página) y `GET /reportes/mis-reportes/{codigo}`.
- El servidor filtra por el correo de la sesión; un código ajeno o inexistente responde **404** igual (no revela su existencia).
- Respuesta `MiReporteResponse`: `codigo`, `fechaRegistro`, `estado`, `estadoEtiqueta` («Recibido, en revisión» / «Ruta activada»), `rutaActivacion`, `resumen` (≤140), `cantidadEvidencias`; el detalle suma `descripcionHechos`, `lugar` y `evidencias[{nombre, tamano}]`.
- Respuestas sin caché (`no-store`).
- **SQL a ejecutar:** `database/update_consulta_reportes_notificaciones.sql` (registra las dos rutas y las asigna al rol USUARIO; idempotente).

**Correo al crear un reporte (HU-06)**
- Escucha el evento ya existente `ReporteCasoRegistradoEvent` después del commit, en segundo plano.
- Avisa a la persona (correo de la cuenta y, si lo dio, el de contacto, sin duplicar) y a los funcionarios de `app.notificaciones.reportes.destinatarios`.
- El texto solo lleva código, ruta y fecha; **nunca el relato**. Un fallo de correo no afecta al reporte.

**Recordatorio de cita (HU-07)**
- Tarea programada: citas PROGRAMADA o REPROGRAMADA en las próximas 24 h sin recordatorio previo; envía al primer correo de la persona solicitante y marca `recordatorio_enviado_en`.
- Al reprogramar se reinicia la marca.
- Limitación conocida: la cita no guarda lugar, por lo que el mensaje pide contactar al equipo.

**Habeas data (HU-09)**
- `Usuario` guarda `iphabeasdata` y `versionhabeasdata` (versión de texto `2026-12`).
- `IpCliente` toma la primera IP de `X-Forwarded-For` (máx. 45 caracteres) o la dirección remota.

**Configuración** (`application.yml`, todo apagado por defecto)

| Variable | Efecto |
|---|---|
| `CASILDA_NOTIFICACIONES_HABILITADO` | Enciende el envío de correos |
| `CASILDA_NOTIFICACIONES_REMITENTE` | Remitente |
| `CASILDA_NOTIFICACIONES_REPORTES_DESTINATARIOS` | Funcionarios que reciben el aviso de reporte |
| `CASILDA_NOTIFICACIONES_CITAS_HABILITADO` | Enciende el recordatorio de citas |
| `CASILDA_NOTIFICACIONES_CITAS_INTERVALO_MS` | Cada cuánto busca citas |

**Columnas nuevas** (las crea `ddl-auto: update`): `cita.recordatorio_enviado_en`, `usuario.iphabeasdata`, `usuario.versionhabeasdata`.

**Pruebas:** 37 pruebas unitarias en verde (`NotificacionesFase2Test` 9, `MisReportesServiceTest` 5, `IpClienteTest` 3, más `AuthRegistrationTest`, `AuthControllerTest`, `CitaServiceTest`, `CorreoRepartoServiceTest`). **No se corrieron pruebas de integración** (requieren Docker; se pidió no usarlo).

### 3.2 Frontend (rama `feat/12/023/casilda/usuario-mis-reportes`)

- `ReporteCasoService.misReportes()` y `miReporte()` con sus tipos.
- `/seguimiento` (`SeguimientoTramiteComponent`) reescrito: lista paginada, detalle, estados de carga/vacío/error con reintento, mensajes sin jerga. Solo rol USUARIO (`roleGuard`) y bandera `consultaReportes`.
- `UltimosReportesComponent` en el inicio del usuario; si falla no muestra nada.
- `VolverInicioComponent` (`/inicio`): enlace real, 44 px de alto, oculto en el propio inicio, montado en ambos diseños de `app.component.html`.
- Menús: los enlaces de «Seguimiento» del usuario dependen de `consultaReportes`; se retiró «Ruta Violeta» del menú de funcionarios (solo apuntaba al prototipo).
- **Bandera `features.consultaReportes`:** `true` en desarrollo; `false` en producción y en la demo. Se enciende cuando el backend esté desplegado y el SQL ejecutado.
- **Reflujo (HU-05):** la prueba automática encontró dos desbordes reales a 320 px / texto 200 % (columna de etiquetas del detalle y tarjeta en fila). Se corrigieron: etiqueta sobre el dato, tarjetas que envuelven, `overflow-wrap: anywhere`. Queda como prueba de regresión.
- Documentación: nota inicial en `docs/contratos/contrato-consultar-reporte.md` y entrada de bitácora en `CLAUDE.md`.

---

## 4. Verificación

| Comprobación | Resultado |
|---|---|
| Backend: compilación | Correcta |
| Backend: 37 pruebas unitarias | 37 correctas |
| Backend: pruebas de integración | **No ejecutadas** (Docker no permitido) |
| Frontend: `ng build` (desarrollo) | Correcto |
| Frontend: suite completa (`ng test`) | 1159 pruebas correctas |
| Frontend: ESLint sobre lo modificado | Sin errores |
| Contra QA: SPyB | Correcto (ver §2) |
| Contra QA: mis reportes, correos, recordatorios | **No probable todavía**: QA no tiene el backend nuevo |
| Recorrido en navegador de SPyB | **No completado** (QA respondió 502) |

---

## 5. Para poner en marcha

1. Unir y desplegar el backend de `fase2-usuario-no-funcionario`.
2. Ejecutar `database/update_consulta_reportes_notificaciones.sql`.
3. Configurar el correo y, cuando se quiera, `CASILDA_NOTIFICACIONES_*`.
4. Poner `features.consultaReportes: true` en `environment.prod.ts` (y en la demo si se quiere).
5. Probar de punta a punta con una cuenta USUARIO real: enviar un reporte, ver «Seguimiento» y el inicio, recibir el correo.

## 6. Pendientes y decisiones abiertas

- Regenerar las capturas del manual de SPyB y completar el recorrido manual cuando QA responda.
- Producto: texto del recordatorio de cita (la cita no tiene lugar), destinatarios funcionarios del aviso de reporte y validación de los textos de «Seguimiento».
- La consulta pública por código (propuesta original) **no** se hizo: se eligió «mis reportes» porque el servidor filtra por dueño. Un reporte anónimo no aparece en «Mis reportes» (no tiene dueño).
- Los PR y ramas nuevas no se han subido a GitHub.
