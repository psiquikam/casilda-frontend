# CLAUDE.md — Contexto y trazabilidad del frontend de Casilda

> Archivo vivo. Se actualiza al cerrar cada fase de trabajo para que cualquier
> sesión posterior (humana o asistida) retome sin repetir el análisis.
>
> **Última actualización:** 15 de diciembre de 2026 (módulo UAD: integración de la Entrega 4, con un adaptador por puerto, roles de ADMIN y coordinación, decisiones registradas, remisión a la Ruta y límite de la NDA; antes, Línea Alma, iteración 2: fase 3 con sus nueve banderas encendidas en producción y `REVISOR` con auditoría; antes, Línea Alma: integración con el backend, roles del catálogo, recontactos completos, evidencias con límites propios y `extensiones` encendida en producción; antes, Línea Alma Psicología: cierre por «No contacto» en el quinto intento, con pedido BE-PI-01 para Backend; antes, cinco observaciones de producto, con pedidos BE-PP-01…03; antes, manual de usuario del módulo Equipo de Atención; antes, Línea Alma Psicología: ajustes post-revisión de producto, con mocks y banderas
> apagadas en producción; antes, Formulario Violeta en el primer contacto; antes, recontactos al contrato real del backend y ajustes que no dependen de decisiones; antes, módulo UAD: pantalla «Mis reportes» con mock; antes, documentación
> al día con el backend y calendario en los campos de fecha; antes, Entregas 1 a 3 del módulo UAD, reporte de caso v2 y Línea Alma)

---

## 1. Qué es este repositorio

`casilda-frontend` (proyecto Angular `Casilda-FNSP`) es la capa web de **CASILDA**, el
sistema de vigilancia en salud pública de la Universidad de Antioquia para el abordaje
de las discriminaciones y violencias basadas en género (VBG).

Documentos de referencia, en orden de precedencia para decisiones de diseño:

| Documento | Para qué sirve |
|-----------|----------------|
| `.agents/supports/casilda-diseno-v1.md` | **Fuente de verdad de UI/UX** (v1): marca UdeA, tokens, Salida Rápida (§4), briefing de landing/login (§5) y hoja de ruta por fases (§6). **Donde divirja del estado actual prevalecen §3 de este archivo y `src/styles/_tokens.scss`** (ver la entrada «Incorporación de los documentos de contexto» en §5). |
| `ANALISIS_ARQUITECTURA_Y_MIGRACION.md` | Arquitectura, rutas, servicios y deuda técnica detectada. ⚠️ **No está en el repositorio ni en el historial de Git** (ver pendiente 11). |
| `AGENTS.md` | Prompt/rol de la migración Angular 17 → 21 (ya completada). Se conserva como trazabilidad de cómo se condujo la migración; cita el `ANALISIS_…` anterior. |
| `.agents/skills/angular_frontend_guidelines/SKILL.md` | Convenciones obligatorias de código Angular del equipo. Único skill versionado. |
| `.agents/skills/accessibility/SKILL.md` | Criterios WCAG 2.2 aplicados. ⚠️ **Solo local**: la regla `skills/` de `.gitignore` lo excluye (ver pendiente 11). |
| `docs/evidencias/accesibilidad/plan_accesibilidad.md` | Diagnóstico, hallazgos H-01…H-18, plan por fases hacia WCAG 2.2 AA y **estado de cada tarea** (§4, §6). |
| `docs/evidencias/accesibilidad/01-fases-1-5-correcciones.md` | Cómo se implementó cada corrección de las fases 1–5 (evidencia de la entrega del 2026-09-11). |
| `.claude/skills/casilda-ux/SKILL.md` | Orquesta las fuentes anteriores para toda tarea de UI/UX; incluye flujo de verificación y formato de reporte. ⚠️ **Solo local**: misma regla `skills/` de `.gitignore` (ver pendiente 11). |
| `docs/contratos/MATRIZ_MODULO_ATENCION_VBG.md` | Campos, etiquetas y validaciones del módulo Equipo de Atención. Prevalece en contenido de formularios; en lo visual prevalecen §3 y `.agents/supports/casilda-diseno-v1.md`. |
| `docs/contratos/DASHBOARDS_POR_ROL.md` | Contenido del panel de inicio autenticado por rol y enfoque informado en trauma (no cubre la portada pública). |
| `docs/contratos/GLOSARIO_VBG.md` | Glosario de términos del módulo Equipo de Atención, con la columna del rol Usuario. |
| `docs/contratos/DECISIONES_PROVISIONALES_VBG.md` | 19 decisiones de contenido/comportamiento pendientes de validar con el equipo clínico/legal; permiten demostrar el módulo mientras se confirma la versión oficial. |
| `docs/contratos/contrato-contenidos-home.md` | Contrato del endpoint público `GET {apiBaseUrl}/contenidos/home` y del CRUD de administración del gestor de contenidos del home. |
| `docs/contratos/contrato-reportar-caso.md` | Contrato con Backend para crear reportes desde `/reportar-caso` y el reporte anónimo. El §0 (2026-11-11) recoge el contrato v2 implementado (víctima, contacto, presunto agresor, evidencias multipart, maestros) y los pendientes P-REP-01…05. |
| `docs/contratos/contrato-consultar-reporte.md` | Propuesta de `GET /reportes/{codigo}` para «Seguimiento de trámite». Hoy no existe ningún endpoint de consulta por código. |
| `docs/contratos/linea-alma/` | **Empiece por la sección 0 del `README.md`: índice de vigencia de los 17 documentos y contrato vigente al 2026-12-14.** Contratos para Backend de Línea Alma: APH (`README.md` con guía, plantilla y decisiones D-ALMA-01…13; atenciones/triaje/derivación; derivaciones, bandeja, contención y auditoría) y **Psicología** (`contrato-psicologia-bandeja-novedades.md`, `contrato-psicologia-casos-seguimientos-recontactos.md`, decisiones D-PSI-01…19). Plan: `docs/plan-implementacion-front-linea-alma.md`. **Pedidos vigentes para Backend de Psicología:** `pedidos-backend-postrevision-2026-12-11.md` (BE-PP-01…03) y `pedidos-backend-postrevision-2026-12-13.md` (BE-PI-01…02, protocolo de intentos), escritos para ejecutarse sin leer el front. |
| `docs/contratos/seguridad-personas-bienes/` | Diseño técnico de SPyB y `contrato-registro-solicitud-canal-virtual.md`: lo que Backend necesita para `/seguridad/registro-solicitud` (permisos, canal virtual, evidencias). |
| `docs/contratos/uad/` | Módulo UAD Equipos 3 y 4: `openapi-uad.yaml` (**fuente de verdad** de los contratos; cada operación lleva su `x-estado`: Entregas 1 a 3 en `main` del backend, Entrega 4 en la rama de integración), matriz requisito→contrato, `DECISIONES_PENDIENTES_UAD.md` (D-UAD-01…32) y la auditoría del 2026-11-14 (histórica). |
| `.claude/skills/contrato-backend/SKILL.md` | Skill para redactar contratos de API para Backend a partir del código del front. ⚠️ **Solo local**: misma regla `skills/` de `.gitignore` (ver pendiente 11). |

## 2. Stack y comandos

- Angular **21.2** standalone (sin `NgModule`), TypeScript **5.9 strict**, Angular Material 21 (tema M2 compat), RxJS 7.8, Karma/Jasmine.
  **SweetAlert2 fue retirado** (ver §4): diálogos y confirmaciones van por `DialogoService`/`MatDialog`, notificaciones por `NotificacionService`.
- Rutas con `loadComponent` (lazy) y guards `authGuard` / `roleGuard` / `featureCapabilityGuard`.

```powershell
npm start        # ng serve → http://localhost:4200
npm run build    # build de producción → dist/casilda-fnsp
npm run test:ci  # pruebas headless con cobertura
npm run lint     # ESLint (tope actual: 299 warnings heredados; reglas de accesibilidad = error)
npm run a11y:audit  # auditoría estática de accesibilidad (falla con deuda P0); `-- --detalle` lista cada caso
npm run a11y:rules  # pruebas de la regla ESLint propia casilda/mat-icon-button-accessible-name
npm run check    # lint + a11y:audit + tests + build
```

## 3. Sistema de diseño (obligatorio para toda UI nueva)

Los tokens viven en **`src/styles/_tokens.scss`** y se cargan globalmente desde
`src/styles.scss`. **Ningún componente debe declarar colores, tipografías,
espaciados ni radios literales**: siempre `var(--token)`.

- **Color primario:** verde institucional UdeA `#026937` (Pantone 349 C, 5.16:1 sobre blanco).
- **Secundario / enlaces:** turquesa oscuro `#0e7774`.
- **Tipografía:** `Lora` (`--font-serif`) exclusivamente para `h1`–`h3` y para el
  nombre "Casilda"; `Inter` (`--font-sans`) para todo lo demás, incluido el tema
  Material. Ambas se cargan en `src/index.html`. `Times New Roman` queda como
  primer respaldo del serif para no perder el carácter institucional si Lora no carga.
- **Rojo de marca `#ef434d`:** solo bordes y elementos gráficos (3.76:1 con blanco,
  válido para componentes pero **no** para texto). Para superficies rojas con texto
  blanco se usan `--color-danger-surface` (#c62828) y `--color-danger-surface-hover`.
- **Utilidades globales** en `src/styles/_base.scss`: `.boton` (`--primario`,
  `--secundario`, `--emergencia`), `.casilda-alerta` (+ `--peligro`, `--precaucion`,
  `--exito`), `.visually-hidden`, `.skip-link`, foco visible y `prefers-reduced-motion`.
- **Marca UdeA:** la jerarquía institucional la sostiene el logosímbolo horizontal
  de la UdeA — `assets/Logo-Udea-Blanco-horizontal.png`, recortado a la caja real
  de la marca (ancho mínimo 130 px, tokens `--udea-logo-min-width` y
  `--udea-logo-aspect`) — con el nombre de la dependencia en serif bold. "Casilda" se presenta como texto estilizado
  acompañado del distintivo `logo-custom`, **nunca** integrado al escudo: el manual
  prohíbe crear un logosímbolo propio para iniciativas. El uso del distintivo está
  pendiente de aval de Comunicaciones; si se niega, se retira de
  `header.component.html` y `login.component.html`.

## 4. Componentes transversales

| Componente / servicio | Ubicación | Nota |
|---|---|---|
| `QuickExitComponent` | `src/app/components/quick-exit/` | Botón flotante de **Salida rápida**, montado globalmente en `app.component.html`. |
| `QuickExitService` | `src/app/core/security/quick-exit.service.ts` | Limpia `sessionStorage` + llaves `casilda_*` y `userSession`, y redirige con `location.replace()` a `environment.quickExitUrl`. |
| `ContenidoHomeService` | `src/app/services/contenido-home.service.ts` | Contenido editable del home (`imagen`, `titulo`, `contenido`, vigencia, sección). Hoy devuelve un **mock**; el endpoint previsto es `GET {apiBaseUrl}/contenidos/home`. |
| `CasildaCardComponent` | `src/app/components/casilda-card/` | Tarjeta puramente presentacional alimentada por `ContenidoDestacadoDto`. |
| `PanelInicioComponent` | `src/app/components/dashboard/` | Panel del personal, armado por zonas Z1–Z6 desde `DASHBOARD_POR_ROL`. Resuelve el rol **al construirse**: `auth.currentUser` no es una señal. |
| `PanelUsuarioComponent` | `src/app/components/dashboard-usuario/` | Vista de la persona que solicita acompañamiento, con enfoque informado en trauma. No escribe en `localStorage`. |
| `ZonaPanelComponent` | `src/app/components/dashboard/zona-panel/` | Envoltura de zona: `h2`, y estados de carga, vacío y error con reintento. **Toda zona nueva la usa.** |
| `KpiCardComponent` | `src/app/components/dashboard/kpi-card/` | Tarjeta de indicador: etiqueta en tipo oración, definición accesible, periodo, denominador y fecha de corte. |
| `DASHBOARD_POR_ROL` | `src/app/core/dashboard/dashboard-por-rol.ts` | **Único lugar** donde se decide qué widgets ve cada rol; el orden del registro es el orden visual. |
| `CATALOGO_MODULOS` | `src/app/core/navegacion/catalogo-navegacion.ts` | **Único nombre, ícono y ruta por módulo**, para menú, panel y títulos de ruta. |
| `esTelefonoPublicable()` | `src/app/core/security/telefono-crisis.ts` | Un teléfono de crisis solo se muestra si es real: rechaza vacíos, marcadores y secuencias. |
| `suprimirCeldasPequenas()` | `src/app/core/vigilancia/supresion-celdas.ts` | Supresión de conteos identificables en vistas filtradas, con supresión secundaria. Se aplica **en el servicio**, no en la vista. |
| `DashboardMetricasService` · `DashboardTrabajoService` · `VigilanciaService` · `MiProcesoService` | `src/app/services/` | Fuentes de datos del panel. Mock tipado + endpoint previsto, con latencia y error simulables (`dashboard-mock.ts`). |
| `CasildaTitleStrategy` | `src/app/core/a11y/casilda-title.strategy.ts` | Título del documento por ruta (`title` en `app.routes.ts`) + sufijo «Casilda — UdeA». |
| `EnfoqueRutaService` | `src/app/core/a11y/enfoque-ruta.service.ts` | Foco al `<main id="contenido-principal">` tras cada navegación. |
| `FiltroColumnaDirective` | `src/app/core/a11y/filtro-columna.directive.ts` | `<input appFiltroColumna="ID del caso">`: nombre accesible, `type="search"`, foco visible. Obligatoria en filtros de cabecera de tabla. |
| `ResumenErroresComponent` + `recolectarErrores()` | `src/app/core/a11y/resumen-errores.component.ts`, `errores-formulario.ts` | Resumen enfocable de errores al enviar (`role="alert"`) con salto al campo. Los inputs listados llevan `id="<prefijo>-<control>"`. |
| `NotificacionService` | `src/app/core/a11y/notificacion.service.ts` | `error()` / `exito()` / `info()` sobre MatSnackBar con `role` adecuado. **Reemplaza a `console.error`** en los `subscribe`. |
| `DialogoService` | `src/app/core/a11y/dialogo.service.ts` | `aviso()` y `confirmar()` sobre MatDialog (`AvisoDialogComponent`, `ConfirmDialogComponent`). **SweetAlert2 fue retirado.** |
| `getPaginadorIntlEs()` | `src/app/core/i18n/paginador-es.ts` | Paginador en español provisto una sola vez en `app.config.ts`. |
| `MaestrosVbgService` | `src/app/services/maestros-vbg.service.ts` | Catálogos del módulo Equipo de Atención (ámbito, modalidades, vínculos, rutas, grupos de atención…) con respaldo tipado y endpoint previsto; si el backend falla cae al mismo respaldo y avisa por `NotificacionService`. |
| `RegistroVbgDatosService` | `src/app/services/registro-vbg-datos.service.ts` | Listado paginado de citas y casos para `registro-caso`/`registro-atencion`; delega en `CasosSimuladosService` en modo de demostración. |
| `CasosSimuladosService` | `src/app/services/casos-simulados.service.ts` | Datos simulados del módulo Equipo de Atención (modo de demostración); nombres, documentos y teléfonos evidentemente ficticios. |
| `catalogo-vbg.ts` | `src/app/core/catalogos/catalogo-vbg.ts` | **Único catálogo** de códigos y etiquetas literales de la matriz VBG (ámbito, modalidades, vínculos, rutas internas/externas, grupos de atención). |
| `SeccionSeguimientosComponent` | `src/app/components/seccion-seguimientos/` | Bloque «Seguimientos» compartido entre `registro-caso` y `registro-atencion`; aísla por especialidad y cierra con alerta de última profesional activa. |
| `esUltimaProfesionalActiva()` | `src/app/core/vbg/ultima-profesional-activa.ts` | Predicado único para decidir si cerrar un seguimiento deja sin profesional activa a esa especialidad. |
| `catalogo-contenidos.ts` · `reglas-contenido.ts` | `src/app/core/contenidos/` | **Único lugar** con secciones, destinos de enlace, límites e imagen de respaldo del home, y con las reglas puras (vigencia, URL de imagen, enlace interno). Los comparten la portada y el módulo de gestión. |
| `ContenidoAdminService` + `interpretarErrorContenido()` | `src/app/services/contenido-admin.service.ts` | CRUD multipart de `/contenidos` (roles `GESTOR_CONTENIDO` y `ADMIN`) y traducción de los dos formatos de error `400` del backend a mensajes por campo. |
| `GestionContenidosComponent` · `EditorContenidoComponent` | `src/app/components/gestion-contenidos/` | Módulo «Contenidos del inicio» (`/gestion-contenidos`): listado por sección con filtro por estado, y editor con vista previa en vivo hecha con `CasildaCardComponent`. |
| `SelectorImagenComponent` | `src/app/components/selector-imagen/` | Carga de una imagen con vista previa, arrastrar y soltar, y validación de tipo y peso en el cliente. Controlado: el padre es dueño del archivo y de la URL temporal. |
| `cambiosSinGuardarGuard` | `src/app/core/navegacion/cambios-sin-guardar.guard.ts` | `canDeactivate` reutilizable: confirma antes de abandonar un formulario con cambios (`ConCambiosPendientes`). |
| `alma.types.ts` · `alma-dto.ts` · `alma-psicologia-dto.ts` | `src/app/linea-alma/shared/types/` | **Único lugar** de estados, enums, validadores `ALMA-`/`CAS-` y DTO de Línea Alma (Q1/Q2). Dueño: Jonathan; APH solicita cambios. |
| `CatalogosAlmaService` (`etiquetaDe`, `etiquetasDe`) | `src/app/linea-alma/shared/catalogos/` | `GET /catalogos/{nombre}` con caché por sesión; único lector de catálogos del módulo (equivale a `useCatalogo`). |
| `SlaBadgeComponent` · `RelojServidorService` · `sla.ts` | `src/app/linea-alma/shared/sla/`, `shared/components/sla-badge/` | Semáforo SLA (RN-ALMA-01, F3) con ícono y texto; el reloj se ancla a `ahoraServidor` y avanza con el tiempo transcurrido local (R6). Umbrales en `UMBRALES_SLA_POR_DEFECTO` (Q3). |
| `BorradorLocal` (`crearBorrador`) | `src/app/linea-alma/shared/borrador/` | «Guardar progreso» local en `sessionStorage` con prefijo `casilda_` (lo borra la Salida rápida). Equivale a `useBorrador`. |
| `BloqueoOptimista` | `src/app/linea-alma/shared/concurrencia/` | `version` en cada acción; ante 409 avisa, recarga y relanza; nunca reintenta solo (RNF-ALMA-001, F7). Equivale a `useBloqueoOptimista`. |
| `AlertaGestionSimultaneaComponent` | `src/app/linea-alma/shared/components/alerta-gestion-simultanea/` | Caso con actuaciones activas en Equipo de Atención y Línea Alma (Q15). La usan APH y Psicología. |
| `ROLES_HABILITADOS_PSICOLOGIA` · `psicologiaHabilitadaGuard` · `AlmaPermisosService.psicologiaHabilitada()` | `src/app/linea-alma/psicologia/psicologia-habilitacion.ts` | Roles que ven y entran al submódulo Psicología: `ADMIN`, `ALMA_PSICOLOGIA`, `ALMA_COORDINACION` y `REVISOR` (menú, catálogo y guard leen la lista). Qué hace cada uno dentro lo decide la matriz. |
| `alma-permisos.ts` (`PERMISOS_POR_ROL`, `permisosDeRoles`, `rolesConPermiso`) | `src/app/linea-alma/shared/permisos/` | **Único lugar** de la matriz de permisos de Línea Alma, igual a la tabla acordada con Backend el 2026-12-14. `ALMA_COORDINACION` y `REVISOR` solo leen, auditoría incluida. Un permiso de más aquí es un botón que termina en `403`. |
| `ROLES_LINEA_ALMA` · `AuthService.isSoloLineaAlma()` | `src/app/services/auth.service.ts` | Roles `ALMA_APH`, `ALMA_PSICOLOGIA` y `ALMA_COORDINACION`. `normalizarCodigoRol` reconoce primero el código exacto del catálogo; `TECNICO_APH` solo vale como alias de `ALMA_APH` en sesiones guardadas. |
| `evidencias-alma.ts` (`LIMITES_EVIDENCIAS_ALMA`, `validarEvidenciasAlma`, `mensajeErrorEvidencia`) | `src/app/linea-alma/shared/evidencias/` | Límites **propios** de las evidencias de la atención APH (5 archivos; PDF, JPG o PNG; 10 MB cada uno; 25 MB en total, contando lo guardado). **No usar `LIMITES_EVIDENCIAS` del reporte de caso en Línea Alma.** |
| `dominio/recontactos.ts` (`construirResolucion`, `pideEstadoAtencion`, `pideReapertura`) | `src/app/linea-alma/psicologia/dominio/` | Cuerpo de la resolución de un recontacto: `estadoAtencion` solo con contención puntual y `reabrirCaso: true` solo al vincular a un caso cerrado, con confirmación en pantalla. |
| `conCuerpoLegible()` · `AlmaApiClient.descargar()` | `src/app/linea-alma/shared/http/` | Descargas binarias: la capa de contrato no las transforma y el `codigo` de un error que llega como `Blob` se lee antes de traducirlo. |
| `SelectorFechaComponent` · `fecha-hora.ts` | `src/app/linea-alma/shared/components/selector-fecha/` | Fecha, o fecha y hora, **por selección**: calendario y lista de horas cada 5 minutos; nadie digita. Control de formulario cuyo valor es el mismo texto de los campos nativos (`YYYY-MM-DD` o `YYYY-MM-DDTHH:mm`). **Todo campo de fecha u hora nuevo de Línea Alma lo usa.** |
| `RecontactosPsicologiaService.resolucionDe()` | `src/app/linea-alma/psicologia/services/` | Decisión ya tomada sobre un recontacto (`GET .../recontactos/{id}/resolucion`). La recuerda por sesión, también el «no tiene»: la novedad no avisa si existe, y así se pregunta una sola vez. |
| `bloqueActivo()` · `BLOQUES_ALMA` | `src/app/linea-alma/shared/bloques/bloques-alma.ts` | Banderas por bloque del Formulario Violeta (`environment.lineaAlma.bloques`) y las claves que aporta cada uno. **Todo campo nuevo del primer contacto va detrás de una.** |
| `ControlSeguimientoComponent` · `dominio/registro-control.ts` | `src/app/linea-alma/psicologia/` | Control de seguimiento con el Formulario Violeta precargado (bandera `controlesVioleta`). Cada control guarda su propia foto. **Numeración única:** el primer contacto es el control 1 (`numeroControlDe()`, `numeroControlSiguiente()`). |
| `PresuntoOfensorComponent` (`crearGrupoPresuntoOfensor`, `construirPresuntoOfensor`) | `src/app/linea-alma/psicologia/components/presunto-ofensor/` | Formulario del presunto ofensor, con la regla de «¿Cuál?» y sus catálogos. Lo comparten el primer contacto y los controles. |
| `remisiones-abiertas.ts` (`internaAbiertaHacia`, `rutaAbiertaHacia`, `etiquetaOrigenRemision`) | `src/app/linea-alma/shared/remisiones/` | Reglas puras de las remisiones: no se abre otra hacia un destino que ya tiene una abierta. Las comparten `PanelDerivaciones` y el mock. |
| `compararBandeja()` | `src/app/linea-alma/psicologia/dominio/orden-bandeja.ts` | Orden de la bandeja de Psicología: en plazo (vence antes, primero), vencidos después, cerrados al final. Novedades y controles se ordenan juntos. |
| `TipologiaViolenciasComponent` · `ContextoHechosComponent` · `EvaluacionComponent` · `dominio/violencias.ts` | `src/app/linea-alma/psicologia/` | Bloques del Formulario Violeta, independientes del primer contacto. Las reglas de la tipología son puras y las comparte el mock. |
| `NotificacionesPsicologiaService` | `src/app/linea-alma/psicologia/services/` | Polling cada 30 s de `GET /psicologia/notificaciones` detrás de una abstracción intercambiable por SSE/WebSocket (Q7). |
| `UadApiPort` · `UadHttpAdapter` · `UadMockAdapter` · `provideUadApi()` | `src/app/uad/` | Puerto del módulo UAD y sus dos adaptadores. **Un adaptador por puerto:** `environment.uad.adaptadores.{bandejas,radicacion,misReportes}` (`'mock'` en desarrollo y demo, `'http'` en prod); `adaptadorUad(puerto)` lo lee. `/uad` va detrás del flag `uadBandejas`. Se provee en las rutas `/uad`, no en la raíz. |
| `UadFacade` · `interpretarErrorUad()` | `src/app/uad/servicios/`, `infraestructura/uad-error.ts` | Lo único que inyectan las páginas UAD; errores del `ErrorResponse` real del backend traducidos a `ErrorUad`, igual en mock y HTTP. |
| `competencia.ts` · `decision-evaluacion.ts` · `etiquetas.ts` | `src/app/uad/dominio/` | Reglas puras de reparto Equipo 3/4 y de la decisión de evaluación; **único lugar** de etiquetas de los enums UAD. |
| `fechaContrato()` · `inicioDelDia()` | `src/app/uad/dominio/decision-evaluacion.ts` | Puente entre el calendario de Material (`Date`) y las fechas `YYYY-MM-DD` del contrato UAD, y límites `min`/`max` del calendario. |
| `SIN_CREDENCIALES` | `src/app/services/auth.interceptor.ts` | `HttpContextToken` opt-in: la petición marcada sale sin `Authorization` y un 401 no cierra la sesión. Lo usa la queja anónima UAD; el servidor igual debe ignorar tokens en esa ruta. |
| `UadRadicacionPort` · `provideUadRadicacion()` | `src/app/uad/` | Radicación **pública** UAD (queja anónima NDA), separada de `UadApiPort`; ruta `/uad/queja-anonima` fuera de `roleGuard`, flag `uadQuejaAnonima`. |
| `UadMisReportesPort` · `provideUadMisReportes()` | `src/app/uad/` | «Mis reportes disciplinarios» de quien radicó (rol USUARIO): ruta `/mis-reportes` fuera de `/uad`, flag `uadMisReportes`. Convive con «Seguimiento de trámite» (P1). El dueño lo filtra el servidor. |
| `contexto-uad.ts` (`tieneLecturaGlobal`, `esSoloConsulta`, `puedeVerBandejas`) · `remision-ruta.ts` | `src/app/uad/dominio/` | Lectura de `GET /uad/contexto` para mostrar u ocultar (coordinación en solo consulta, ADMIN con ambos equipos) y reglas de la remisión a la Ruta. No autorizan: el servidor responde 403 `SIN_PERMISO`. |
| `mis-reportes.ts` (`mensajeParaReportante`, `validarRespuestaSolicitud`) | `src/app/uad/dominio/` | Reglas y textos para la persona usuaria; los de `uad-error.ts` hablan de «bandeja» y «equipo» y no se usan con ella. |
| `ROLES_UAD` · `AuthService.puedeVerUad()` | `src/app/services/auth.service.ts` | Roles `UAD_COORDINACION`/`UAD_EQUIPO_3`/`UAD_EQUIPO_4`. El backend los crea con `database/uad_modulo_entrega1.sql`, que no los asigna a ningún usuario. El menú muestra las bandejas con `puedeVerUad()` y el flag `uadBandejas`. |
| `orden-columna-bandeja.ts` (`siguienteOrden`, `aParametroSort`, `compararPorColumna`) | `src/app/linea-alma/psicologia/dominio/` | Orden por columna de la bandeja de Psicología (bandera `ordenBandeja`). El orden es del servidor (`sort=columna,direccion`) porque la bandeja pagina allá; el mock comparte los comparadores. |
| `construirDireccion()` · `ModalDireccionComponent` (`DatosModalDireccion`) | `src/app/core/direccion/`, `src/app/components/modal-direccion/` | Texto único de una dirección a partir de sus piezas, y el modal que las captura. Con `sinBarrio` y `longitudMaxima` lo reutiliza Línea Alma; sin datos se comporta como en Equipo de Atención. **Toda captura nueva de dirección de residencia los usa.** |
| `alternarOpcion()` · tipo `multiple` de `CAMPOS_CARACTERIZACION` | `src/app/linea-alma/shared/components/caracterizacion-form/` | Campo de casillas sobre un catálogo, con una opción excluyente. El valor del control es `string[]` (`ValoresCaracterizacion`). Lo usa la discapacidad. |
| `remisionesDeOrigen()` · `PanelDerivaciones` (`soloOrigen`, `titulo`, `listado`) | `src/app/linea-alma/shared/remisiones/`, `shared/components/panel-derivaciones/` | Lista solo las remisiones que abrió un perfil; una sin origen cuenta como de APH. Lo usa la novedad antes del contacto efectivo. |
| `protocolo-intentos.ts` · `seguimientos.ts` | `src/app/linea-alma/psicologia/dominio/` | Reglas puras con pruebas: protocolo de intentos (RN-ALMA-03), cuyo tope sale de `maximoIntentosContacto()` (5 en todos los entornos; la novedad usa `maximoIntentos` si el servidor lo envía; **nadie escribe el número fijo**), contador de controles que no bloquea (RN-ALMA-05), fecha futura, conversión `datetime-local` ↔ ISO. |

## 5. Bitácora de avances

### 2026-08 — Migración Angular 17 → 21 y estabilización
Cuatro fases incrementales con `ng update`, control flow homogeneizado a `@if`/`@for`,
lazy loading por ruta, feature flags por entorno y suite de tests reparada.
Evidencias en `docs/evidencias/auditoria-angular21/`.

### 2026-09-02 — Fases 1 a 3 del sistema de diseño UdeA (este cambio)
Detalle completo en `docs/evidencias/rediseno-udea/01-fases-1-3-sistema-diseno.md`.

- **Fase 1 — Cimientos:** `src/styles/_tokens.scss` y `src/styles/_base.scss`; tema
  Material repaletizado al verde UdeA (antes morado `#814ea5`/`#348F41`);
  `index.html` con `lang="es"`, título descriptivo, `meta description` y fuente Lato.
- **Fase 2 — Salida rápida:** componente flotante + servicio, con clic, `Alt + Q` y
  doble `Escape` (< 1 s), `aria-keyshortcuts`, colapso a botón circular de 44 px
  en pantallas ≤ 900 px y reserva de espacio en el header para no solaparlo.
- **Fase 3 — Landing y login:** home con hero serif, CTAs (reporte seguro /
  orientación telefónica), aviso de privacidad de baja carga y tarjetas servidas
  por el gestor de contenidos; login en dos paneles (institucional + formulario)
  con etiquetas asociadas, `autocomplete`, toggle de contraseña anunciado,
  estado `aria-live` y recuperación de contraseña por correo de soporte.
- **Retiro de acceso público a "Consultar caso"** en la navegación pública y en el
  login (la ruta `/seguimiento` queda tras feature flag, para uso autenticado).

### 2026-09-03 — Ajustes de la primera revisión
- **Tipografía modernizada:** `Lora` + `Inter` en reemplazo de `Times New Roman` + `Lato`
  (decisión del equipo; se conserva un serif para no romper el tono institucional).
- **Retorno al inicio:** el bloque de marca del header es ahora un enlace a `/home`
  (con el distintivo de Casilda restituido a su izquierda), la navegación pública
  abre con "Inicio" y marca la ruta activa con `aria-current="page"`, y el login
  —que se renderiza a pantalla completa, sin header— tiene su propio
  "Volver al inicio".
- **Distintivo de Casilda:** se mantiene acompañando al texto en el header y en el
  panel del login, documentado como pendiente de aval de marca.

### 2026-09-03 — Ajustes de la segunda revisión: proporción del cromo fijo
Motivo: el encabezado, la navegación y el pie ocupaban ~250 px en escritorio y
hasta ~280 px en móvil, dejando poco alto útil y obligando a desplazarse en
exceso; el formulario multipaso se veía recortado.

- **Logosímbolo UdeA recortado:** `assets/Logo-Udea-Blanco-horizontal.png` es el
  PNG original recortado a la caja real de la marca (1470 × 378, relación 3.89:1).
  El archivo original tenía un lienzo transparente de 2043 × 1222 que, al aplicar
  el ancho mínimo de 130 px, aportaba 55 px de alto vacío al encabezado. **El
  ancho mínimo del manual se conserva y ahora corresponde a la marca visible.**
  El asset original queda en el repositorio sin uso, por si Comunicaciones exige
  un recorte distinto.
- **Encabezado en una sola fila:** el descriptor institucional y el nombre de la
  dependencia pasan a acompañar horizontalmente a su marca (filete de separación)
  en lugar de apilarse. Alto: 96 px → **64 px** (escritorio) y **56 px** (≤900 px).
  El descriptor sólo se muestra desde 1200 px; por debajo, el mismo mensaje
  encabeza la portada.
- **Navegación pública:** en ≤600 px el texto visible se acorta ("Iniciar",
  "Reportar VBG") y el complemento queda oculto visualmente pero disponible para
  lectores de pantalla, de modo que el nombre accesible completo se conserva
  (WCAG 2.5.3). Antes la fila se rompía en dos o tres líneas.
- **Pie público dentro del área desplazable:** deja de ocupar alto fijo del
  viewport y aparece al final del contenido (`app.component.html`). En móvil
  llegaba a robar tres filas. Conserva los tres canales de contacto.
- **`100dvh`** en los tres contenedores de página: con `100vh` la barra de
  direcciones móvil dejaba el último tramo del contenido fuera de la pantalla.
- **Formulario anónimo:** se eliminaron las alturas forzadas de 36 px y los
  desplazamientos fijos de la etiqueta flotante (rompían el área táctil mínima y
  recortaban los campos); ahora los campos miden 48 px y la etiqueta usa su
  posición nativa. Se recuperó la visibilidad de `mat-hint` y de los mensajes de
  error, que estaban ocultos con `display: none` sobre el subscript de MDC. En
  ≤768 px la cabecera del stepper (5 pasos) se desplaza en horizontal en vez de
  comprimirse. Espaciados y sombras migrados a tokens.

### 2026-09-11 — Plan de accesibilidad, fases 0 a 5 (WCAG 2.2 AA)
Detalle y métricas en `docs/evidencias/accesibilidad/01-fases-1-5-correcciones.md`
(línea base en `00-linea-base.json`, resultado en `01-tras-fases-1-5.json`).

- **Instrumentación:** `tools/auditar-accesibilidad.mjs` (deuda H-01/02/03/12/13/14) y regla
  ESLint propia `casilda/mat-icon-button-accessible-name` con prueba; ambos en CI.
- **P0 a cero:** 98 botones de ícono con nombre contextual, 42 filtros con `appFiltroColumna`
  y foco visible, 21 rutas con `title` + `CasildaTitleStrategy`.
- **Orientación:** foco al `<main>` al navegar, `h1` en las 6 vistas que no lo tenían,
  `aria-current` en menús, sidenav superpuesto bajo 900 px, tablas con `aria-label` y `scope`,
  filas expandibles con `aria-expanded` + `inert`.
- **Formularios:** `autocomplete` con política de privacidad documentada (reporte anónimo),
  instrucciones en `<mat-hint>` (no `placeholder`), entrada sin mutación al teclear, resumen
  de errores enfocable en reporte anónimo y solicitud de acompañamiento.
- **Retroalimentación:** `NotificacionService` reemplaza 47 `console.error`; SweetAlert2
  retirado en favor de `DialogoService`/MatDialog.
- **Tokens:** paleta heredada `#348F41` eliminada (→ `--color-primary`), 524 literales
  migrados a tokens, piso tipográfico de 14 px, `LOCALE_ID` es-CO.
- **Colateral:** handlers «Eliminar» intercambiados entre Rutas activadas y Remisiones en
  `registro-caso` y `registro-atencion`, corregidos.

### 2026-10-04 — Optimización del panel de inicio por rol (subfases 0 a 4)
Contrato: `docs/contratos/DASHBOARDS_POR_ROL.md`. Diagnóstico y plan en
`docs/evidencias/dashboards/00-diagnostico-y-plan.md`; un reporte por subfase (01 a 05).

- **Subfase 0 — Contenido de crisis y atajo.** `telefonoOrientacion` queda **vacío a
  propósito** en ambos entornos: llevaba `1234567890`, también en `environment.prod.ts`, y
  se renderizaba sin condición en el banner del rol Usuario. Nuevo
  `core/security/telefono-crisis.ts` con `esTelefonoPublicable()`, que rechaza vacíos,
  textos de relleno, repeticiones y rachas consecutivas de 7+ dígitos en cualquier
  posición. Alcance añadido: el pie público y el CTA de la portada mostraban el mismo
  número. `Alt + Q` pasa a reconocerse también en macOS (`Option + Q` produce «œ») sin
  dispararse con `AltGr + Q` del teclado latinoamericano.
- **Subfase 1 — Correcciones transversales.** Fecha y cifras con pipes sobre `es-CO`
  (la fecha la rompía un `text-transform: capitalize`, no un pipe); **0 colores literales**
  en el panel y el encabezado; `h1`–`h3` en `--font-serif`; stepper sin truncar; enlaces
  `tel:`; el rol pasa de aparecer cuatro veces a una. Se corrigieron `--color-danger` y
  `--color-info`, que apuntaban a variables inexistentes y afectaban a más de 20
  componentes fuera del panel.
- **Subfase 2 — Arquitectura común.** Zonas Z1–Z6 con Z2 antes que Z3; registro
  `DASHBOARD_POR_ROL` indexado por los cinco roles reales; catálogo central de navegación;
  servicios mock con DTO y endpoint previsto (patrón `ContenidoHomeService`), con latencia
  y error simulables; estados de carga, vacío y error en toda zona; franja «Datos de
  demostración». El panel deja de duplicar el menú lateral.
- **Subfase 3 — Dashboards del personal.** Vista analítica con filtros de periodo, sede y
  dependencia para el perfil de Reportes, y **supresión de celdas pequeñas** aplicada en el
  servicio —con supresión secundaria, sin la cual el valor oculto se recupera restando del
  total—. Aviso sutil de última profesional activa.
- **Subfase 4 — Rol Usuario.** Vista propia con enfoque informado en trauma: estado del
  proceso con siguiente paso y quién lo hace, próxima sesión, acuerdos, canal de contacto y
  líneas de ayuda. Sin cifras, sin relato de hechos, sin jerga, sin rojo y **sin escribir
  nada en `localStorage`**. **Sus textos son una propuesta pendiente de validación con el
  equipo de atención.**

**Componentes y servicios nuevos** (ver §4): `PanelInicioComponent`, `PanelUsuarioComponent`,
`ZonaPanelComponent`, `KpiCardComponent`, siete widgets, `DashboardMetricasService`,
`DashboardTrabajoService`, `VigilanciaService`, `MiProcesoService`,
`core/navegacion/catalogo-navegacion.ts`, `core/dashboard/dashboard-por-rol.ts`,
`core/vigilancia/supresion-celdas.ts`.

### 2026-10-05 — Estandarización del módulo Equipo de Atención contra la matriz VBG (M1 a M5) y corrección de navegación
Contrato: `docs/contratos/MATRIZ_MODULO_ATENCION_VBG.md`. Diagnóstico y plan en
`docs/evidencias/estandarizacion-vbg/00-diagnostico-y-plan.md`; un reporte por subfase (01 a
05). Nuevos contratos de contenido: `docs/contratos/GLOSARIO_VBG.md` y
`docs/contratos/DECISIONES_PROVISIONALES_VBG.md` (19 decisiones provisionales, pendientes de
validar con el equipo clínico/legal).

- **M1 — Higiene y cimientos.** Modo de demostración transversal (`MaestrosVbgService`,
  `RegistroVbgDatosService`, `CasosSimuladosService`) para probar el módulo sin backend, con
  la misma franja «Datos de demostración» y datos evidentemente ficticios que ya usaba el
  panel de inicio. Corregidos de paso: módulo inalcanzable (EST-01), catálogo sin respaldo
  ante fallo del backend (EST-02), código muerto (EST-04), el spec de `RegisterComponent`
  (`NG0201`, con `provideRouter([])` en el `TestBed`) y los 3 avisos de lint que habían hecho
  subir el tope a 302.
- **M2 — Clasificación y documentación del hecho.** La mayoría de los campos de las
  secciones 0–3 de la matriz ya existían; el trabajo fue de posición (filtro VBG como primer
  campo de la pestaña), obligatoriedad condicional (Ámbito/Forma de Ocurrencia solo si
  VBG = Sí) y dos niveles de Relación Misional/Institucional con validación de al menos una
  opción marcada.
- **M3 — Identificación, presunto agresor y apreciaciones.** «Datos del presunto agresor» y
  «Apreciaciones» se extrajeron a componentes compartidos (`ModalPresuntoAgresorComponent`,
  `SeccionApreciacionesComponent`) en vez de duplicar la plantilla entre `registro-caso` y
  `registro-atencion`. Se agregó el campo «¿Cuál?» para cuando el vínculo (universidad o
  víctima) es «Otro»: no existía en el modal del agresor (el diagnóstico original citaba el
  control de un campo distinto).
- **M4 — Acuerdos, compromisos, seguimientos y cierre.** Rutas Internas/Externas pasan de un
  modal único a dos grupos de checkboxes independientes; «Fecha de Cumplimiento» queda como
  encabezado correcto (de paso se corrigió un bug preexistente: las columnas «Profesional» y
  «Compromiso» de esa tabla se mostraban intercambiadas). Se retira «Otros casos y medidas de
  protección» de la UI sin borrar sus datos ni sus handlers. `SeccionSeguimientosComponent`
  aísla los seguimientos por especialidad y alerta si cerrar uno deja sin profesional activa
  a esa especialidad (`esUltimaProfesionalActiva()`). Confirmación antes de vaciar rutas o
  remisiones al poner Acuerdos = No (EST-03). Especialidades agregadas a las cuentas de
  prueba `PROFESIONAL` (P-12), requisito para el aislamiento anterior.
- **M5 — Alineación terminológica y grupo de atención. Cierra el plan M1–M5.** «Grupo de
  atención» (sección 9 de la matriz) llegaba vacío a la UI por una pérdida de datos en tres
  capas (`aCitaDto()`/`aCasoDto()` y los dos mapeadores de tabla de `registro-caso`/
  `registro-atencion`); ahora es un campo de solo lectura propio, sin `FormControl`. Se
  alineó la terminología del rol Usuario con `P-VBG-02` (`fechaAcordada` →
  `fechaCumplimiento`, «Lo que acordamos» → «Lo que decidiste hacer»); los KPI del panel
  declaran su alcance (`P-VBG-01/03`) y el umbral de 15 días del indicador de trabajo queda
  en una constante documentada (`P-VBG-07`).
- **Corrección de navegación (hallazgo de M5, fuera de la matriz VBG).** `sidebar` y
  `horizontal-nav` no consumen `CATALOGO_MODULOS` y tenían una entrada duplicada de
  «Auditoría de Casos» en Reportes y Métricas; se retiró la duplicada y se corrigieron los
  títulos de ruta de `solicitud-acompanamiento` y `cita` para que coincidan con el menú. La
  arquitectura de fondo **no se tocó**: ambos componentes tienen reglas de visibilidad por
  rol distintas entre sí y secciones institucionales («UAD Equipos 3 y 4», «Ruta Violeta»)
  que hoy no están modeladas en el catálogo — ver pendiente más abajo.
- **Selector de rol de «Modo Prueba» (`cambiarRolMock()`).** Cambiar de rol desde el
  encabezado no refrescaba el panel: `router.navigate(['/inicio'])` es un no-op cuando ya se
  está en `/inicio` (`onSameUrlNavigation: 'ignore'`, el valor por defecto de Angular, sin
  override en `app.config.ts`). Se reemplaza por una recarga completa de la página.

**Componentes y servicios nuevos** (ver §4): `MaestrosVbgService`, `RegistroVbgDatosService`,
`CasosSimuladosService`, `core/catalogos/catalogo-vbg.ts`, `core/vbg/caso-simulado.model.ts`,
`SeccionSeguimientosComponent`, `esUltimaProfesionalActiva()`, `ModalPresuntoAgresorComponent`,
`SeccionApreciacionesComponent`.

### 2026-10-05 — Incorporación de los documentos de contexto (cierra P-01)
Dos documentos que `CLAUDE.md` §1 declaraba normativos vivían solo en el disco local. Se
versionan para que cualquier sesión posterior los tenga sin depender de un respaldo personal.

- **`.agents/supports/casilda-diseno-v1.md` — cierra el pendiente P-01.** Es el documento real
  del que se derivó el sistema de diseño: **55 de sus 60 tokens CSS son idénticos** a
  `src/styles/_tokens.scss`, y su `SITIO_NEUTRAL` (`https://www.google.com`) es el valor de
  `environment.quickExitUrl` en ambos entornos. La ruta elegida no es nueva: ya la citaba
  `docs/evidencias/accesibilidad/plan_accesibilidad.md` §791.
  - **Las 5 divergencias son evoluciones deliberadas, no errores del repositorio:**
    `--font-serif` y `--font-sans` (el documento dice `Times New Roman` + `Lato`; el proyecto
    usa `Lora` + `Inter` por decisión del 2026-09-03, conservando los del documento como
    respaldo), `--color-danger` y `--color-info` (renombrado del prefijo `--udea-red-032` /
    `--udea-blue-633` a `--udea-pantone-*`) y `--focus-ring` (indirección a
    `--focus-ring-color`). Por eso §3 y `_tokens.scss` **prevalecen** sobre el documento.
  - **Lo que el documento no define:** tarjeta de indicador (DSH-11-05), zonas de panel ni
    paleta `--color-data-*` (P-03). Su hoja de ruta §6 tiene 4 fases y no contempla el panel
    de inicio, de modo que la arquitectura Z1–Z6 del 2026-10-04 no lo contradice.
- **`AGENTS.md`** se versiona como trazabilidad del prompt con que se condujo la migración
  Angular 17 → 21 (ya completada). No tiene efecto sobre el código.
- Ninguno de los dos contiene credenciales, datos personales ni teléfonos de relleno.

### 2026-10-20 — Conexión al backend QA y modo de demostración apagado
- **Backend QA:** `environment.ts` apunta a `https://casildaqa.duckdns.org/api-casilda`
  (login probado con un usuario real; CORS abierto; OpenAPI en `/api-casilda/api-docs`).
  `environment.prod.ts` sigue con la URL anterior hasta configurar el despliegue.
- **`environment.datosDemostracion` gobierna todo dato ficticio** y queda en `false` en ambos
  entornos. Antes, en `false` solo se ocultaba la franja: el panel seguía mostrando cifras
  simuladas **sin aviso** y las cuentas de prueba seguían activas en producción. Ahora, sin el flag:
  - Cuentas de prueba deshabilitadas en `AuthService` (sin atajo ni respaldo con token falso,
    `loginAsMock()` falla, `isMockUser()` y `getEspecialidadActual()` no aplican) y ocultas en el
    login y en el menú del encabezado. Una sesión de prueba guardada en el navegador se descarta.
  - Panel de inicio: solo saludo, accesos y ayuda. `WIDGETS_SIN_BACKEND`
    (`core/dashboard/dashboard-por-rol.ts`) lista los widgets cuyo endpoint (`/dashboard/*`,
    `/vigilancia/*`) no existe en el backend; cuando exista, el widget sale de la lista.
  - Rol Usuario: no se pide ni se muestra `MiProcesoService` (sin endpoint).
  - Home: `ContenidoHomeService` consulta `GET /contenidos/home`, público en QA. **Hoy devuelve
    `[]`**: la portada no muestra tarjetas hasta que se cargue contenido.
  - Módulo Equipo de Atención: catálogos, citas y casos vienen del backend.
- Las pruebas que cubren el modo de demostración lo activan de forma explícita; hay pruebas
  nuevas para el comportamiento sin él.

### 2026-10-27 — Módulo «Contenidos del inicio» (rol `GESTOR_CONTENIDO`)
Contrato: `docs/contratos/contrato-contenidos-home.md` §8.1 (forma real del CRUD, verificada contra el
OpenAPI de QA y el `ContenidoController` de `origin/main` del backend).

- **Rol `GESTOR_CONTENIDO` (rol_id 6).** `AuthService` no lo conocía: `getRoleCode()` lo degradaba a
  `USUARIO` y `isValidSession()` **descartaba su sesión en cada recarga**, porque el login trae en `rol` el
  *nombre* («Gestor de contenidos») y solo miraba ese campo. Ahora revisa `rol` y `roles` contra
  `ROLES_CASILDA`, y expone `isGestorContenido()`. Entra en `DASHBOARD_POR_ROL` (solo accesos),
  `CATALOGO_MODULOS` (`contenidos-home`), los accesos frecuentes, `sidebar` y `horizontal-nav`; se le
  ocultan UAD y Ruta Violeta, cuyas rutas lo rechazaban.
- **Módulo `/gestion-contenidos`** (lista, `nuevo`, `:id`). El listado imita la portada: un bloque por
  sección con los mismos títulos, estado calculado (publicado/programado/vencido) con la regla de vigencia
  de la portada y filtro local. El editor agrupa el formulario en cuatro preguntas (qué dice, dónde va,
  cuándo se ve, con qué imagen), muestra una **vista previa en vivo con la misma tarjeta de la portada**,
  pide fechas por día (inicio 00:00, fin 23:59:59 local; conserva el instante original si el día no cambia),
  limita el enlace a rutas públicas, sugiere la siguiente posición libre y protege los cambios sin guardar.
- **Portada:** las imágenes subidas por el gestor llegaban como `/contenidos/imagenes/…`, relativas a la
  API, y el navegador las pedía al dominio del frontend: **no se veía ninguna**. `resolverImagenContenido()`
  las resuelve contra `apiBaseUrl`, con respaldo si falta o falla la imagen; un `enlace` que no es ruta
  interna ya no navega. Los títulos de sección salen del catálogo compartido.
- **Colateral:** `ZonaPanelComponent` pintaba su acción con `href`, que recargaba la SPA completa en cada
  clic del panel de inicio; ahora usa `routerLink` (+ `accionParametros`).

**Componentes y servicios nuevos** (ver §4): `core/contenidos/*`, `ContenidoAdminService`,
`GestionContenidosComponent`, `EditorContenidoComponent`, `ContenidoItemComponent`,
`EstadoVigenciaComponent`, `SelectorImagenComponent`, `cambiosSinGuardarGuard`.

### 2026-11-06 — Reporte anónimo conectado a `POST /reportes`
Hallazgo de pruebas: «Finalizar y enviar reporte anónimo» no hacía ninguna petición. `enviarReporte()`
inventaba el código con `Math.random()` y abría el diálogo de éxito; el reporte no se guardaba. El backend
ya tenía el endpoint público en `main` y desplegado en QA.

- **`ReporteCasoService`** (`src/app/services/reporte-caso.service.ts`): `crear()`, el mapeo puro
  `construirReporteCasoRequest()` (víctima solo si se eligió darla, campos del lugar contrario en `null`,
  fecha `YYYY-MM-DD`) y `interpretarErrorReporte()` (400 por campo, 401, 429, sin conexión).
- **El código CAS lo da el servidor.** El diálogo solo se abre con `201`; el botón queda deshabilitado
  mientras espera. Tras el envío los formularios se deshabilitan, los pasos dejan de ser editables y se
  borra el borrador local. Al pulsar «Entendido» se navega a `RUTA_TRAS_REPORTE` (`/home` en anónimo,
  `/inicio` en autenticado). Los `validationErrors` se marcan en su control y llevan al paso afectado.
- **Colateral:** el selector de campus guardaba el `nombre`; ahora guarda el `id` que espera `campusId`.

### 2026-11-06 — Línea Alma, submódulo APH (tareas de Hinara del plan)
Plan: `docs/plan-implementacion-front-linea-alma.md`; contratos: `docs/contratos/linea-alma/`. Rama
`feature/alma-aph/H-aph-linea-alma`. Código en `src/app/linea-alma/` (`aph/`, `psicologia/` stubs, `shared/`, `mocks/`).

- **Fase 0 (H-0.1…0.4):** rol `TECNICO_APH` en `AuthService`; matriz de permisos pura (`shared/permisos/`) con
  `almaPermisoGuard` y menús; `AlmaApiClient` + `interpretarErrorAlma` (mensajes no revictimizantes); servidor
  simulado como interceptor (`mocks/`), con **interruptor por grupo** en `environment.lineaAlma.mocks` (`true` en
  desarrollo, `false` en prod) y seed del Anexo B; rutas `/linea-alma/aph/*` y stubs de `/linea-alma/psicologia/*`.
- **APH (H-1.1…H-3.1):** registro por pasos con consulta por documento y alerta de seguimiento (F2), triaje manual u
  omisión por peligro inminente, consentimiento y derivación a Psicología (F1/F5), `PanelDerivaciones` (F6),
  bandeja de remisiones con toma y 409, cierre, contención post-cierre, detalle y `AuditTrail`.
- **Provisionales de Jonathan** (marcados en su cabecera): `shared/types/alma.types.ts`, `CatalogosAlmaService`,
  `NotasTimelineComponent`. Su versión prevalece al llegar.
- **Sin hacer:** H-2.2 (integración con Psicología), H-3.3 (revisión de textos con el equipo) y H-3.4 (cambio a
  servicios reales) dependen de otras personas o de Backend. La ruta antigua `/linea-alma/atencion-pr` no se tocó.

### 2026-11-09 — Línea Alma, submódulo Psicología (tareas de Jonathan del plan)
Plan: `docs/plan-implementacion-front-linea-alma.md` §5 y §7; contratos: `docs/contratos/linea-alma/contrato-psicologia-*.md`
(decisiones D-PSI-01…19). Rama `feature/06/018/casilda/submodulo-psicologia`. Código en `src/app/linea-alma/psicologia/`
(páginas, componentes, servicios, `dominio/`), `shared/` (tipos, catálogos, SLA, borrador, concurrencia) y `mocks/psicologia.*`.

- **Fase 0 (J-0.1…0.4):** `alma.types.ts` deja de ser provisional y centraliza estados de atención **y** de caso, prioridad,
  protocolo de intentos, seguimientos, recordatorios, decisiones de recontacto y formateadores `ALMA-`/`CAS-` (Q1/Q2);
  `alma-psicologia-dto.ts`; `CatalogosAlmaService` con catálogos placeholder de Psicología («Dimensión 1…15», Q6);
  `SlaBadge` + `RelojServidorService` (umbrales 50 %/20 %, Q3); `BorradorLocal` y `BloqueoOptimista`, con pruebas.
- **Psicología (J-1.1…J-1.8, J-2.1):** bandeja compartida con semáforo, filtros, paginación, refresco cada 30 s y «Tomar»
  con 409; novedad con notas APH de solo lectura, triaje no editable (RN-ALMA-04), tomar/liberar, protocolo de hasta 9
  intentos (justificación desde el 4.º, advertencias de día/horario, cierre automático por «No contacto»), primer contacto
  por pasos (consentimiento verbal → caracterización → valoración → 15 dimensiones → presunto agresor → acuerdos) con
  borrador local y decisión explícita ante caso activo (RN-ALMA-06); expediente consolidado en una llamada, seguimientos
  con contador que no bloquea y recordatorio por correo, cierre por motivo + PDF, «Mi agenda» y resolución de recontactos
  (vincular / caso nuevo / contención puntual). `PanelDerivaciones`, `ConsentimientoInformado`, `CaracterizacionForm`,
  `NotasTimeline` y `AuditTrail` se reutilizan sin cambios; `AlertaGestionSimultanea` reemplaza el provisional de APH.
- **Mocks:** `psicologia.handlers.ts` + `psicologia-mock-seed.ts` sobre el **store compartido** (lo que APH deriva aparece en
  la bandeja; el primer contacto deja a la persona con «seguimiento activo» y el cierre con «caso cerrado» para F2).
  Interruptores nuevos en `environment.lineaAlma.mocks`: `bandejaPsicologia`, `novedades`, `casos`, `agenda`, `recontactos`.
- **Acceso:** la matriz §11 no cambia, pero el submódulo queda en **despliegue controlado**: solo ADMIN lo ve y entra
  (`ROLES_HABILITADOS_PSICOLOGIA`) hasta que el equipo defina a quién más habilitar. COORD sigue la matriz (edita, no
  cierra): el plan es inconsistente en J-3.2 (D-PSI-11).
- **Sin hacer:** J-2.2 (demo E2E con Hinara), J-3.3 (cambio a servicios reales) dependen de Backend/otra persona; pruebas
  de componentes de página (hay pruebas de dominio, mocks, SLA, borrador, bloqueo, habilitación y componentes compartidos).

### 2026-11-11 — Reporte de caso: contrato v2 completo, evidencias y catálogos del servidor
Rama `fix/06/019/casilda/ajustes-reportar-caso`. Backend ya expone en `main` y en QA el contrato v2 de
`POST /reportes` (bloques `tipoReportante`, `victima`, `contacto`, `presuntoAgresor` y `multipart/form-data`
con parte `evidencias`); el front solo enviaba documento, fecha de nacimiento, lugar, relato y ruta (pendiente 15).

- **`ReporteCasoService`:** DTO v2, `crear(dto, evidencias)` (JSON sin archivos, multipart con ellos),
  `validarEvidencias()` con los límites del servidor (5 archivos, 10 MB c/u, 25 MB, PDF/JPG/PNG/MP4/MOV/3GP),
  y las reglas compartidas con el servidor `esOpcionOtro()` («¿Cuál?» solo si el vínculo se llama «Otro») y
  `esVinculoComunidadUdea()` (la UAD solo se pregunta a miembros de la comunidad). Los vacíos siempre van en
  `null` porque el servidor valida `@Pattern` sobre cadenas presentes.
- **Formulario:** género, cargo y vínculos del agresor consumen `identidades-genero`, `cargos`,
  `vinculos-udea` y `vinculos-agresor-victima` y guardan el `id`; «¿Cuál?» es obligatorio solo con «Otro»;
  el paso «Evidencias» tiene el `<input type="file">` enlazado, acumula archivos, valida y permite quitarlos
  con botón accesible; los `validationErrors` anidados (`victima.cargoId`, `presuntoAgresor.*`, `contacto`)
  vuelven a su control y paso.
- **Hallazgos para Backend** (detalle en el §0.5 del contrato): `vinculos-udea` y `vinculos-agresor-victima`
  responden `403` sin sesión en QA, así que el canal anónimo ve esos selectores vacíos (P-REP-01);
  `victima.cargoId` apunta a la tabla `cargo` (Psicóloga, Abogada…), no al vínculo con la Universidad
  (P-REP-02); «Otro» no existe en `vinculos-udea`, de modo que `otroVinculoUniversidad` nunca es válido
  (P-REP-03); no hay consulta por código para «Seguimiento de trámite» (P-REP-04, contrato propuesto en
  `docs/contratos/contrato-consultar-reporte.md`).

### 2026-11-14 — Módulo UAD Equipos 3 y 4, Entrega 1 (contract-first, adaptador mock)
Rama `feature/06/20/casilda/modulo-uad`. Contratos y auditoría en `docs/contratos/uad/`. Backend auditado en solo lectura
(`feature/06/20/casilda/modulo-uad-back`): **no hay nada UAD** (ni rutas, ni entidades, ni roles).

- **Contrato primero:** `openapi-uad.yaml` con las convenciones reales del backend (`/api/v1`, `ErrorResponse`, 400 para
  validación, `Page` de Spring, `MaestroDTO`) y `version` + 409 para concurrencia. Entrega 1 detallada; E2/E3 como propuesta.
- **Código** en `src/app/uad/`: tipos espejo del OpenAPI, puerto, adaptadores HTTP y mock (escenarios sintéticos de la bitácora),
  `UadFacade`, bandejas NDI/NDA (`/uad/noticias`), evaluación preliminar con las cuatro decisiones y casos asociados
  (`/uad/noticias/:id`) y bandeja de casos de solo lectura (`/uad/casos`). Menú: sección «UAD Equipos 3 y 4».
- **`AuthService`:** roles UAD. `normalizarCodigoRol('UAD_COORDINACION')` devolvía `COORDINADOR` (contiene «COORD») y el
  nombre «Profesional Equipo 3» daba `PROFESIONAL`: corregido con pruebas.
- **No se tocó** el formulario de reporte: su pregunta `remitirUad` (sí/no, solo para comunidad UdeA) no es la de
  UAD-FOR-10/11 (D-UAD-05); queda para la Entrega 3.

### 2026-11-15 — Configuración de demostración para Vercel
`environment.demo.ts` hereda de `environment.prod.ts` y solo simula los módulos sin backend: UAD (`uad.adaptador = 'mock'`)
y todos los grupos de `lineaAlma.mocks` (generados desde las claves de producción). Se compila con
`npm run build:demo` (`--configuration production,demo`) y se publica como vista previa con `npm run deploy:vercel:demo`.
`npm run build`, `deploy:vercel:preview` y `deploy:vercel` no cambian. `environments.spec.ts` impide que producción simule.
Se entra con un usuario ADMIN real de QA; las cuentas de prueba siguen apagadas (`datosDemostracion: false`).

### 2026-11-15 — Módulo UAD, Entrega 2 (casos, adaptador mock)
Contrato `openapi-uad.yaml` v0.2.0 con las 9 operaciones de casos (`x-entrega: 2`); decisiones nuevas D-UAD-20…25.

- **`/uad/casos`**: bandeja activa por equipo y fase con «Gestionar caso». **`/uad/casos/:casoUadId`**: cabecera con
  identificadores y expediente UAD editable con auditoría; actuaciones ordinarias por fase/equipo (bitácora §7) con
  confirmación y observaciones opcionales; acciones permanentes siempre visibles (§8), con inhibitorio, terminación,
  remisión a la Ruta y mediación deshabilitadas por validación jurídica; «Finalizar etapa de instrucción» con casilla y
  diálogo (el caso sale de la bandeja del instructor y llega a la del decisor con su historial); remisión por competencia
  que finaliza la gestión UAD sin cerrar el caso CASILDA; historial del caso y pruebas con descarga (carga deshabilitada).
- **Regla de incompatibilidad (D-UAD-20):** ordinarias y permanentes van en operaciones distintas.
- `dominio/catalogo-actuaciones.ts` concentra el catálogo; el mock y la documentación lo comparten.

### 2026-11-15 — Módulo UAD, Entrega 3 (parte transversal que no depende de decisiones)
Contrato `openapi-uad.yaml` v0.3.0; decisiones nuevas D-UAD-26…30.

- **Queja anónima NDA** (`/uad/queja-anonima`, pública, carga diferida, flag `uadQuejaAnonima`: `false` en producción porque
  el backend no tiene el endpoint, `true` en desarrollo y en la demo). No pide identidad ni contacto, no precarga la sesión,
  `autocomplete="off"`, no guarda nada en el navegador y no promete anonimato técnico absoluto. Muestra solo el consecutivo
  NDA del servidor. En mock aparece en la pestaña NDA de ambos equipos: `UadMockStore` pasó a `providedIn: 'root'`.
- **`SIN_CREDENCIALES`** en `authInterceptor` para que la NDA no viaje con el token de quien tenga sesión abierta.
- **Formulario general:** enlace visible a la queja anónima junto a la selección de ruta (UAD-FOR-12), detrás del mismo flag.
  La pregunta de vinculación de 10 opciones **no** se cambió (bloqueada por D-UAD-05).
- **«Mis reportes»** y la respuesta a la subsanación: solo contrato en borrador, bloqueados por D-UAD-16.

### 2026-11-19 — Módulo UAD: documentación al día con el backend y calendario en los campos de fecha
Rama `feature/06/20/casilda/ajustes-modulo-uad`.

- **Documentación:** `docs/contratos/uad/` decía que el backend no tenía nada UAD. Ya no es cierto: las Entregas 1 y 2 y la NDA
  pública están en `main` del backend (PR #21 y #23). Se actualizaron README,
  matriz, decisiones (nueva D-UAD-31 y sección «D-UAD-16 en detalle»), los `x-estado` del OpenAPI y una nota en la auditoría.
  **El paso a HTTP queda aplazado** hasta que Backend despliegue sus cambios pendientes; los entornos no cambiaron.
- **Campos de fecha:** los cuatro `type="date"` del módulo (filtros de la bandeja de noticias, fecha límite de la
  subsanación y fecha de remisión en evaluación y en Gestionar caso) pasan a `matDatepicker`, que se abre al hacer clic.
  El valor sigue viajando como `YYYY-MM-DD` (`fechaContrato()`). El módulo UAD no tiene campos de hora.
- **Backend, Entrega 3 (rama `feature/06/20/casilda/modulo-uad-back`, sin integrar):** «Mis reportes», respuesta a la
  subsanación solo con texto y corrección de `/solicitudes` (D-UAD-16). En el frontend solo se agregó la respuesta del
  reportante a la tarjeta de la solicitud en la evaluación (`SolicitudInformacionVigente.respuesta`). La pantalla
  «Mis reportes» llegó el 2026-11-20.
- **Sin tocar:** los campos de fecha y hora nativos de otros módulos (`modal-asignar-cita`, `modal-gestion-contacto`,
  `modal-reprogramar-cita`, Línea Alma, Seguridad a personas y bienes).

### 2026-11-20 — Módulo UAD: pantalla «Mis reportes» (adaptador mock)
Rama `feature/06/20/casilda/ajustes-modulo-uad`. Contrato: operaciones `listarMisReportes`, `obtenerMiReporte` y
`responderSolicitudInformacion` de `openapi-uad.yaml` (ya implementadas en la rama del backend, sin integrar a `main`).

- **`/mis-reportes`** (rol USUARIO, flag `uadMisReportes`: apagado en producción, encendido en desarrollo y demo): tarjetas
  con código del reporte, consecutivo NDI, estado y aviso cuando la UAD pidió información. **`/mis-reportes/:codigo`**:
  estado, solicitud y formulario de respuesta solo con texto, con confirmación porque no se puede editar después. Se puede
  responder aunque el plazo haya vencido (UAD-EVA-05). Un reporte ajeno o inexistente se ve igual: no encontrado.
- **Puerto propio** `UadMisReportesPort` con adaptadores HTTP y mock. El mock comparte `UadMockStore`: lo que la UAD
  solicita en la evaluación aparece en «Mis reportes» y la respuesta vuelve a la evaluación. La franja de demostración de
  la evaluación enlaza al mismo reporte visto por el reportante.
- **Menú:** «Mis reportes» en la sección del rol USUARIO de `sidebar` y `horizontal-nav`, y en `CATALOGO_MODULOS`.
- **Textos provisionales** (D-UAD-32): pendientes de validar con UAD jurídica.

### 2026-11-23 — Línea Alma: revisión de flujos (unificación APH + primer respondiente)
Rama `feature/11/021/casilda/unificar-linea-alma-primer-respondiente`, desde `origin/main`. Fuentes: «Revisión de Flujos Línea Alma y
revisión para ajustes» y el formulario de referencia «Violeta Te Orienta». Contrato propuesto: `docs/contratos/linea-alma/contrato-revision-flujos-2026-11.md`.

- **«Registrar nueva atención»** (antes «Nueva atención») en dos pasos: *Registrar atención* y *Triaje y derivación*. Solicitud directa o
  indirecta (quien solicita con relación de 16 opciones, «¿Cuál?», teléfono y correo opcionales), canal solo WhatsApp/Telefónico, persona
  (con fecha de nacimiento, identidad de género y vínculo con la universidad), **información de los hechos** (lugar de ocurrencia +
  «Motivo de consulta»), **evidencias opcionales** (`EvidenciasAdjuntasComponent`, mismos límites que el reporte de caso) y APH/fecha
  asignados por el sistema. Sin presunto agresor.
- **Triaje y derivación:** triaje → nota de valoración APH → remisión a Psicología → panel de remisiones.
- **`PanelDerivaciones`** recibe `perfil` (`APH` | `PSICOLOGIA`): APH ofrece 3 internas y 6 externas; Psicología, el listado completo
  («Instancia interna» en lugar de «Dependencia»). Botón «+» por tipo, «No acepta»/«No aplica» como constancia sin consentimiento, aviso de
  qué módulo recibe la remisión y **novedades con fecha y hora** por remisión (internas y externas).
- **Psicología:** «Bandeja de Psicología» → «Pendientes atención por psicología»; nuevo bloque **Datos de la persona** en la novedad
  (`DatosPersonaComponent`), editable salvo nombres y documento.
- **Catálogos:** `DESTINOS_PELIGRO_INMINENTE` pasa de `LINEA_123` a las dos líneas 123; `ICBF`, `CAIVAS` y `POLICIA_NACIONAL` salen.
- **Pendiente:** catálogo oficial de identidades de género (placeholder), correos/teléfonos múltiples, primer/segundo nombre por separado
  (hay trabajo previo en la rama de SPyB que toca los mismos archivos de caracterización), «anexo de seguimiento» de Psicología y las
  variables clínicas del formulario Violeta Te Orienta (tipología de violencias, componentes de atención, diagnóstico).

### 2026-11-24 — Línea Alma: unificación APH + primer respondiente, estilo SPyB y capa de contrato real
Rama `feature/11/021/casilda/ajustes-linea-alma`. Detalle de contrato en `docs/contratos/linea-alma/contrato-revision-flujos-2026-11.md`
y contraste con el backend en `revision-backend-vs-front-2026-11-20.md` (§0.4 qué quedó conectado, §0.5 qué debe cambiar Backend).

- **Registrar nueva atención en 4 pasos** (Solicitud, Persona y hechos, Triaje, Remisiones), cada uno bloqueado hasta completar el anterior;
  solicitud directa/indirecta, nombres en primero y segundo, celular obligatorio (7–12 dígitos), evidencias, lugar de ocurrencia, novedades y
  cierre de remisiones, «Datos de la persona» en Psicología. Se retiró «Primer respondiente» del menú (la ruta `atencion-pr` sigue en `app.routes.ts`).
- **Estilo:** todo sobre tarjetas (`.alma-tarjeta`), etiquetas arriba con `EtiquetaCampoComponent` (asterisco, «?» solo en campos confusos, ejemplos y
  «Seleccione una opción»), igual que Seguridad a personas y bienes. Modal «Salir sin guardar» rediseñado (`tono`, `icono`, `accionPrincipal`).
- **Capa de contrato real:** `almaContratoInterceptor` (después de los mocks) convierte `nombres`/`apellidos` ↔ cuatro campos y retira lo que el backend
  rechaza; `environment.lineaAlma.extensiones` (`true` en desarrollo/demo, `false` en producción) oculta esos campos en la interfaz.
- **Manual y capturas:** `docs/manual-usuario-linea-alma-aph.md` reescrito con el formato del de SPyB; capturas con marcadores numerados en
  `docs/manual-linea-alma/img/`, generadas con `node tools/capturar-pantallas-alma.mjs` (servidor en `:4200` y Chrome).
- **Pendiente:** los formularios de Psicología (intentos, seguimientos, cierre) y el panel de remisiones aún usan etiqueta flotante, no el estilo SPyB.

### 2026-11-24 — Emblema de Casilda en vector (reemplaza el distintivo anterior)
Rama `fix/casilda-distintivo-completo`. Fuente: paquete de marca del equipo de producto (emblema, horizontal e isotipo en
morado `#452C7B`, blanco y negro).

- **`assets/casilda-emblema-blanco.svg`** es el ícono `logo-custom` (encabezado y panel del login, sobre el verde UdeA) y
  **`assets/casilda-emblema-morado.svg`** es `IMAGEN_RESPALDO` de las tarjetas del home. Son los archivos oficiales, sin
  modificar. Reemplazan a `distintivo_casilda.svg` y `distintivo_casilda_morado.svg`, que eran un PNG incrustado en un SVG.
- **Tamaño mínimo:** el emblema lleva el nombre en arco y por debajo de 40 px no se lee. Encabezado 40–48 px (el alto del
  encabezado no cambia), login 72 px, tarjeta 64 px.
- **Favicon:** isotipo blanco sobre recuadro morado, con el trazo reforzado solo ahí. El anterior era blanco sin fondo y no
  se veía en pestañas claras; el morado solo no se ve en pestañas oscuras.
- **No se agregaron** las variantes horizontal, isotipo suelto ni negro: no tienen uso hoy.

### 2026-11-24 — Home: reseña de Casilda Cundumí Dembelé, correo de contacto y nota legal
Rama `fix/07/20/casilda/ajustes-home-quien-era-casilda`.

- **Botón «¿Quién era Casilda Cundumí Dembelé?»** en el hero de la portada. Abre `QuienEraCasildaDialogComponent`
  (`src/app/components/quien-era-casilda-dialog/`) sobre `MatDialog`, con el texto entregado por producto.
- **`environment.correoContacto`** (`notificacasilda.dbu@udea.edu.co`) reemplaza a `proyectocasilda@udea.edu.co`, que
  estaba quemado en el pie público y en la recuperación de contraseña del login.
- **Nota legal de la portada:** «Los reportes se tratan con confidencialidad…» (antes «Las denuncias»).
- **Por confirmar con producto:** la reseña nombra el sistema «Sistema de Información y Vigilancia en Salud Pública…»;
  el encabezado y el login dicen «Sistema de vigilancia en salud pública…».

### 2026-11-24 — Registro de solicitud en Seguridad a personas y bienes
`/seguridad/registro-solicitud` (`RegistroSolicitudSpybComponent`) es para `SPB_ANALISTA`, `SPB_CENTRAL`,
`SPB_COORDINACION` y ADMIN. Es una **copia deliberada** de `FormularioAcompanamientoComponent`, que no se modifica: un arreglo en
uno no llega al otro. En SPyB el medio virtual pide canal (correo o WhatsApp, obligatorio) y contacto del
remitente (correo y teléfono, opcionales), y tras enviar se vuelve a la consola del rol. La radicación está **simulada** (`SpybSolicitudService`, `seguridadPyB.mocks.solicitudes`) en desarrollo y demo, y
`environment.demo.ts` ahora simula todo SPyB (antes no). **Backend aún no guarda esos tres campos:** ver
`docs/contratos/seguridad-personas-bienes/contrato-registro-solicitud-canal-virtual.md`.

### 2026-11-30 — Línea Alma Psicología: estado front/back y ajustes que no dependen de decisiones
Rama `fix/07/20/casilda/ajustes-LA-psicologia`. Fuentes: `docs/contratos/linea-alma/estado-actual-front-back-2026-11-30.md`
(**foto técnica vigente**; reemplaza a `revision-backend-vs-front-2026-11-20.md`, que queda como historial) y
`linea-alma-brecha-pedido-vs-construido-2026-11-30.md` (cruce con la revisión de flujos y el formulario Violeta Te Orienta; su
sección F define este lote).

- **Corrige lo que decían las entradas del 9 y del 24 de noviembre:** el backend **ya tiene en `main`** (PR #25, #27 y #28) la
  bandeja, tomar y liberar, la novedad, los intentos, las notificaciones, el primer contacto y **recontactos**. Siguen sin
  existir agenda, `/alma/casos/*` (expediente, seguimientos, cierre, PDF), `motivos-cierre-psicologia` y
  `PATCH .../novedades/{id}/persona`. Nada se probó contra QA.
- **Recontactos al contrato real:** la pantalla lee `casosDisponibles[]` (puede traer casos cerrados) en vez de `casoActivo`,
  muestra quién tomó la novedad (`tomadaPorMi`, `tomadaPor`) y deshabilita «Confirmar decisión» si no la tiene quien resuelve.
  Con varios casos, vincular y contención quedan deshabilitadas. Mensajes propios para `NOVEDAD_NO_TOMADA`, `NOVEDAD_CERRADA`,
  `NOVEDAD_NO_ENCONTRADA` y para los `400` de `estadoAtencion` y `reabrirCaso`.
- **Decisión ya tomada:** la novedad muestra el bloque «Decisión del recontacto» con decisión, caso, autor, fecha y nota.
- **Primer contacto:** valoración y acuerdos bajan a 2000 caracteres (tope del servidor); `422 RECONTACTO_PENDIENTE` guarda el
  borrador y ofrece ir a Recontactos; si el expediente responde `404` al llegar desde el primer contacto, se muestra el número
  del caso y «expediente no disponible todavía» (`ESTADO_EXPEDIENTE_RECIEN_CREADO`).
- **Mi agenda:** «Desde» y «Hasta» con `matDatepicker` y etiquetas con `EtiquetaCampoComponent`. De paso se corrige que el
  rango y la marca «Hoy» se calculaban en UTC (`aFechaDia()` y `diaLocal()` en `dominio/seguimientos.ts`).
- **Mocks:** `psicologia.handlers.ts` replica las reglas del servidor en recontactos (casos cerrados elegibles, toma
  obligatoria, lista cerrada de campos, `estadoAtencion`, `reabrirCaso`, `GET .../resolucion`) y `RECONTACTO_PENDIENTE` en el
  primer contacto; `vinculos-agresor` pasa a los 15 códigos de `hotfix_catalogos_linea_alma.sql`.
- **Consecuencia conocida:** la **contención puntual** responde `400` (falta `estadoAtencion`) y **vincular a un caso cerrado**
  también (falta `reabrirCaso`), con el servidor y con el mock. El front no envía esos campos hasta que el equipo decida.
- **Ya estaba hecho** (se verificó, sin cambios): el menú «Pendientes atención por psicología», la etiqueta «Instancia
  interna», «Motivo de consulta» y el mínimo de 10 caracteres en la justificación del intento.

### 2026-11-30 — Fechas y horas por selección en Línea Alma y UAD
Rama `fix/07/20/casilda/ajustes-LA-psicologia`. Pedido del equipo: que nadie tenga que digitar una fecha ni una hora.

- **Línea Alma:** `SelectorFechaComponent` reemplaza los cinco campos nativos (`type="date"` y `type="datetime-local"`):
  fecha y hora del intento de contacto, próximo control del primer contacto y de los seguimientos, fecha de activación de
  la ruta externa y fecha y hora de la novedad de una remisión. El día se elige en el calendario y la hora en una lista
  cada 5 minutos. «Ahora» se propone redondeado hacia abajo (10:37 queda 10:35) para que no caiga en el futuro. Una hora ya
  guardada que no cae en el paso se conserva y se muestra tal cual.
- **Sin cambios de contrato:** el valor de cada control es el mismo texto de antes; al backend sigue viajando ISO.
- **Mi agenda y UAD:** los siete calendarios que ya existían quedan de solo selección (`readonly`, se abren con clic o
  Enter). Antes también dejaban escribir `dd/mm/aaaa`.
- **No se usó `mat-timepicker`:** `CustomDateAdapter` no maneja horas y cambiarlo afecta a toda la aplicación.
- **Sin tocar:** el módulo antiguo `atencion-pr` y los campos de fecha de otros módulos (Equipo de Atención, SPyB).

### 2026-11-30 — Línea Alma: solicitud de ajustes de APH
Rama `fix/11/021/casilda/solicitud-ajustes-linea-alma`. Respuesta punto por punto en
`docs/contratos/linea-alma/contrato-revision-flujos-2026-11.md` §7; pedidos a Backend (BE-24…27) en
`revision-backend-vs-front-2026-11-20.md` §0.7.

- Título «Solicitud de Atención», «¿Cuál es la relación?», «Fecha de remisión», tipos de documento completos (mock; en producción
  salen del maestro compartido) y aviso de datos precargados al tomar una remisión.
- «Peligro inminente» pasa a **«No realización de triaje»**; el peligro se marca aparte y es lo único que habilita activar rutas sin
  consentimiento (`omisionTriaje.peligroInminente` ya no es siempre `true`). Con `extensiones: false` la casilla es obligatoria.
- APH usa el listado externo completo (`rutas-externas-aph` retirado) y puede registrar novedades desde el detalle también después de
  derivar a Psicología. El PDF del manual APH no se regeneró.

### 2026-12-04 — Línea Alma Psicología: Formulario Violeta en el primer contacto (front con mocks)
Rama `fix/07/21/casilda/ajustes-form-psicologia`. Plan: `docs/contratos/linea-alma/plan-formulario-violeta-pendientes-psicologia-2026-12-04.md`.
Contrato implementado, diferencias frente al plan y pedidos a Backend: `contrato-formulario-violeta-2026-12.md`.

- **Cuatro banderas** en `environment.lineaAlma.bloques` (`caracterizacionAmpliada`, `violencias`, `evaluacion`,
  `remisionEspecialistas`): encendidas en desarrollo y demo, **apagadas en producción**. El backend valida con lista cerrada, así
  que ninguna se enciende antes de que el servidor admita sus campos. `almaContratoInterceptor` retira los campos de un bloque apagado.
- **Primer contacto de 6 a 9 pasos:** caracterización ampliada (16 campos, secciones plegables, edad calculada que no se envía),
  «Componentes de atención» (18, reemplazan «Dimensión 1…15»), violencias (pregunta de entrada y tipología con subtipos), contexto de
  los hechos y presunto ofensor (solo si hay relación con violencias), evaluación (diagnóstico por búsqueda en CIE-10) y «Plan,
  acuerdos y control». Los pasos se ubican por nombre, no por posición.
- **`CaracterizacionFormComponent` recibe `perfil`** (por defecto `APH`): los campos nuevos, varios sensibles, solo los ve Psicología.
- **Remisiones:** sección «Especialistas por convenio con Bienestar» (una remisión interna por opción, destinos con
  `grupo = CONVENIO_BIENESTAR`) y «¿cuál?» obligatorio cuando la entidad externa es «Otra». El aviso de bandeja ya no promete entrega.
- **Expediente:** sección «Registro del primer contacto», de solo lectura y con `alma.notasClinicas.consultar`.
- **Mock con lista cerrada** (`mocks/violeta.validacion.ts`) y `GET /diagnosticos`. `DESTINOS_SIN_DERIVACION` pasa a
  `NO_ACEPTA_NO_DECIDE`, el código del backend.
- **Sin hacer:** campos de gestión por remisión, subtipos de los otros cinco tipos de violencia, catálogos oficiales (15 son
  provisionales) y recorrido manual en el navegador. El `.docx` del formulario no entró al repositorio.

### 2026-12-06 — Línea Alma Psicología: ajustes post-revisión de producto (front con mocks)
Rama `fix/07/22/casilda/ajustes-observaciones-linea-alma`. Fuente: `ajustes_post_revision.md` (9 observaciones). Contrato, pedidos a
Backend (BE-PR-01…09) y preguntas abiertas: `docs/contratos/linea-alma/contrato-ajustes-post-revision-2026-12.md`.

- **Cuatro banderas nuevas** en `environment.lineaAlma.bloques` (`contactoEfectivo`, `reservaCaso`, `controlesVioleta`,
  `seguimientosEnBandeja`): encendidas en desarrollo y demo, **apagadas en producción**. `almaContratoInterceptor` retira sus campos.
  `BLOQUES_FORMULARIO_VIOLETA` deja probar los cuatro bloques originales sin estas reglas.
- **Bandeja:** primero lo que está en plazo (vence antes, primero), después lo vencido, al final lo cerrado. Incluye los **controles
  programados** (filtro «Tipo»); cualquiera puede tomar uno y pasa a su agenda (`POST /casos/{n}/control/tomar`).
- **Contacto efectivo:** «La persona contestó» registra un intento `CONTACTO_EFECTIVO` con «inicia ahora» o «se concierta». Hasta que
  la atención inicia no hay primer contacto, ni «Datos de la persona» (se abre con el contacto), ni remisiones de Psicología.
- **Código del caso:** se reserva al salir del paso «Violencias» con «Sí» y se muestra en la cabecera; el caso nace con ese número.
- **Remisiones:** paso «Remisiones» antes de agendar, en el primer contacto y en cada control. Cada remisión muestra quién la abrió.
  Un destino con remisión abierta no se repite (`409 REMISION_YA_ABIERTA`); el expediente ve también las de la novedad.
- **Controles:** `ControlSeguimientoComponent` abre el Formulario Violeta precargado con lo último registrado; el seguimiento guarda
  su `registro` y la lista lo deja desplegar. `PresuntoOfensorComponent` se extrajo del primer contacto. El formulario de cuatro
  campos queda con la bandera apagada.
- **Alineación:** `.spyb-campo` alinea las cajas por la base cuando una etiqueta ocupa dos líneas (cambio global: APH y SPyB).
- **Sin hacer:** recorrido manual en el navegador, pruebas de componente del control y manual de usuario.

### 2026-12-07 — Manual de usuario del módulo Equipo de Atención
`docs/manual-equipo-atencion/` (markdown, HTML, PDF y 40 capturas). Cubre Nueva solicitud, Bandeja de reparto, Bandeja de
contacto, Citas y agendamiento, primera atención, seguimiento y Casos. Solo documentación: no se tocó `src/`.

- **Capturas sin tocar QA:** `tools/capturar-pantallas-atencion.mjs` responde él mismo toda petición a `/api-casilda/*`
  con datos ficticios (`tools/capturas-atencion/`). El módulo no tiene mock propio y `npm start` apunta a QA.
- **`tools/compilar-manual-pdf.py atencion`:** módulo nuevo con `carpeta`, que deja md, html, pdf e `img/` en una sola carpeta.
- **Lo que el manual corrige frente a esta bitácora:** el aislamiento por especialidad y la alerta de última profesional
  activa (`SeccionSeguimientosComponent`, §4 y entrada del 2026-10-05) **no están montados en ninguna plantilla**: la pestaña
  Seguimientos solo agenda la próxima cita. Y la eliminación de solicitudes se retiró de Casos, pero **sigue en la Bandeja de
  reparto** (`/consulta`). El detalle y los demás hallazgos están en la sección 22 del manual.

### 2026-12-11 — Línea Alma Psicología: cinco observaciones de producto (front con mocks)
Rama `fix/08/25/casilda/mod-postrevisiones-psicologia`. Pedidos a Backend, escritos para ejecutarse sin leer el front:
`docs/contratos/linea-alma/pedidos-backend-postrevision-2026-12-11.md` (BE-PP-01…03).

- **Correo institucional (corrección).** El primer contacto no se podía guardar en desarrollo ni en demo: el servidor simulado
  respondía `400` «Campo no permitido» en «Correo institucional UdeA», sin importar el valor. `construirPersona()` envía la clave
  siempre y la lista cerrada del mock no la tenía (el campo llegó el 6 de diciembre solo al formulario y al interceptor). Ahora el
  mock la admite, valida el dominio y la guarda, también en `PATCH .../persona` y al crear la atención de APH. Hay una prueba que
  pasa lo que arma `construirPersona()` por el mock: era la que faltaba. **El backend real aún no admite el campo** (BE-PP-02).
- **Discapacidad de selección múltiple.** `persona.discapacidades: string[]` reemplaza a `persona.discapacidad`. Casillas en un
  `fieldset`; «No tiene discapacidad» no convive con las demás y «¿Cuál?» se pide si está marcada «Otra». La lectura acepta el
  formato anterior (`discapacidadesDe()`). Cierra la pregunta P-6 del plan del Formulario Violeta. Cambia el contrato (BE-PP-01).
- **Orden por columna en la bandeja.** Bandera nueva `ordenBandeja` (encendida en desarrollo y demo, apagada en producción). Los
  encabezados son botones con `aria-sort`: ascendente, descendente y vuelta al orden por defecto. El orden viaja como
  `sort=columna,direccion` porque la bandeja pagina en el servidor; el refresco de 30 s lo conserva (BE-PP-03).
- **Remisiones antes del contacto efectivo.** Mientras solo hay intentos, la novedad muestra únicamente las remisiones de APH, con
  el título «Remisiones registradas por APH», y no muestra el panel si no hay ninguna. No cambia el contrato.
- **Dirección de residencia.** Psicología la captura con `ModalDireccionComponent`, el mismo de Equipo de Atención, y queda en un
  campo de solo lectura con «Cambiar» y «Quitar». El barrio sigue en su campo y el modal no deja pasar de 150 caracteres. El modal
  sin datos se comporta como antes. No cambia el contrato.
- **`construirDireccion()` en Equipo de Atención.** `registro-caso`, `registro-atencion` y `atencion-pr` dejan su copia del armado
  de la dirección y usan la función compartida. El texto es el mismo; una prueba lo compara con el armado anterior. Única
  diferencia: ya no quedan espacios sueltos junto a `#` y `-` ni un «, Barrio» vacío si alguien escribe solo espacios.
- **Sin hacer:** recorrido manual en el navegador y pruebas de componente de la bandeja, de la novedad y del panel de remisiones.
- **Hallazgos sin tocar:** «Datos de la persona» monta la caracterización con perfil APH (Psicología no ve allí dirección ni
  discapacidad) y «Ciudad de residencia» en texto libre duplica departamento y municipio.

### 2026-12-12 — Línea Alma APH: sin consentimiento informado
APH ya no captura el consentimiento informado: ni en «Derivar a Psicología» (`PasoDerivacionComponent`, `derivarAPsicologia` sin
`consentimiento`) ni en las remisiones (`PanelDerivaciones` con `perfil = 'APH'`, que no pide ni exige el consentimiento). Psicología lo sigue
pidiendo en el primer contacto y en sus remisiones; la novedad solo muestra «Consentimiento para derivar» si la atención lo trae. El mock replica
la regla del servidor (`faltaConsentimiento()`): APH no lo exige, pero si viene lo valida. **Backend:** rama `fix/12/022/casilda/aph-sin-consentimiento`
del backend; mientras no se despliegue, el servidor real responde `422 CONSENTIMIENTO_REQUERIDO` a esas derivaciones. `BandejaAphService` (remisiones
de EA, SPyB y UAD hacia APH) **sigue exigiéndolo**. El manual de APH se actualizó en texto y capturas 10, 11 y 13; falta regenerar su PDF, porque
`tools/compilar-manual-pdf.py alma` aún busca el manual en `docs/` y no en `docs/manual-linea-alma/`.

### 2026-12-13 — Línea Alma Psicología: cierre por «No contacto» en el quinto intento (front con mocks)
Pedido a Backend: `docs/contratos/linea-alma/pedidos-backend-postrevision-2026-12-13.md` (BE-PI-01 y BE-PI-02).

- **Observación de producto:** el protocolo se construyó con 9 intentos, pero el equipo cierra en el quinto. Producto lo validó
  con el personal operativo de Línea Alma: **el protocolo real es de 5 intentos** (`RN-ALMA-03`, `RF-ALMA-PSI-002`).
- **Documentos alineados a 5:** levantamiento de requerimientos, plan de implementación y manual de Línea Alma, cada uno con la nota
  del ajuste. El PDF del manual y sus capturas no se regeneraron: todavía muestran «n/9».
- **Bandera nueva `cierreQuintoIntento`** (encendida en desarrollo y demo, apagada en producción). `maximoIntentosContacto()`
  devuelve 5 con ella y 9 sin ella; la usan la pantalla de intentos, la bandeja y el servidor simulado. Va detrás de bandera
  porque el backend real cierra en 9 (`MAX_INTENTOS` de `NovedadPsicologiaService`): si el front cortara antes, la novedad
  quedaría pendiente y sin forma de registrar más intentos.
- **Sin cambios:** justificación desde el cuarto intento, advertencias de día y horario, y que un contacto efectivo nunca cierra.
- **Textos sin el número fijo:** contador, botón, aviso del último intento, error `INTENTOS_AGOTADOS` y motivo de cierre.
- **Datos de prueba:** `CC 1000000007` queda a un intento del cierre (4 con máximo 5, 8 con máximo 9).
- **Sin hacer:** recorrido manual en el navegador y prueba de componente de `IntentosContactoComponent`.

### 2026-12-14. Línea Alma: integración con el backend (roles, recontactos, evidencias, ciclo del caso)
Rama `feat/12/023/casilda/alma-integracion-backend`, en paralelo con `feat/linea-alma-integracion-frontend` del backend. Lo que rige
hoy está en `docs/contratos/linea-alma/README.md`, sección 0. **Nada se probó contra QA**: el backend de esa rama estaba compilado y
sin desplegar.

- **Corrige entradas anteriores de esta bitácora.** El backend ya tiene `PATCH .../novedades/{id}/persona`; expediente, seguimientos,
  cierre, PDF y agenda están en su rama de integración. El máximo de intentos es 5 sin bandera (`cierreQuintoIntento` se retiró). El
  código de «no acepta» volvió a `SIN_DECISION`. La contención puntual y vincular a un caso cerrado ya no responden `400`.
- **Roles del catálogo.** `ALMA_APH` (reemplaza a `TECNICO_APH`), `ALMA_PSICOLOGIA` y `ALMA_COORDINACION`. `COORDINADOR` y
  `PROFESIONAL` salen de Línea Alma. `ALMA_COORDINACION` y `REVISOR` leen todo el módulo; la auditoría solo la ven `ADMIN` y
  `ALMA_COORDINACION`. Psicología se abre a los cuatro roles que la leen. Tres cuentas de prueba nuevas (`alma.aph@`,
  `alma.psicologia@`, `alma.coordinacion@udea.edu.co`).
- **Recontactos.** La contención puntual pide cómo queda la atención nueva y vincular a un caso cerrado pide confirmar la reapertura.
  Con varios casos elegibles, vincular y contención siguen deshabilitadas.
- **Evidencias.** Límites propios de Línea Alma y mensajes para cada rechazo del servidor.
- **Capa HTTP.** Las descargas pasan sin transformarse, el error que llega como `Blob` conserva su `codigo` y el `429` tiene mensaje
  propio (tipo `limite`).
- **Ciclo del caso.** El PDF solo está disponible con el caso cerrado; la agenda valida 92 días; el recordatorio del próximo control
  queda «pendiente» porque el servidor todavía no envía correo.
- **`extensiones` en `true` en producción** (F1-13). Las banderas de `bloques` siguen apagadas.
- **Ruta `linea-alma/atencion-pr` retirada.** El componente y `LineaAlmaService` siguen en el repositorio, sin ruta.
- **Pruebas.** Un spec de contrato HTTP por servicio de `linea-alma/aph/services` y `linea-alma/psicologia/services` (método, ruta,
  consulta y cuerpo con `HttpTestingController`).
- **Sin hacer:** recorrido manual en el navegador, prueba contra QA con una cuenta de cada rol, y el selector de caso en Recontactos.

### 2026-12-14. Línea Alma, iteración 2: fase 3 (banderas) y decisiones del Tech Lead
Rama `feat/08/023/casilda/alma-integracion-backend` (la misma de la iteración 1; el Tech Lead la renombró). Contrato por bandera
acordado con Backend en `COORDINACION_FRONT_BACK_LINEA_ALMA.md`, sección 5. Estado de cada bandera:
`docs/contratos/linea-alma/README.md`, sección 0.4. **Nada se probó contra QA.**

- **`REVISOR` ve la auditoría** de Línea Alma (rol auditor), en solo lectura. Lee lo mismo que `ALMA_COORDINACION`.
- **Asignación de roles.** El diálogo de usuarios carga los roles de `GET /maestros/roles` y muestra su `nombre`: los roles de
  Línea Alma aparecen sin tocar el frontend. Limitación sin resolver: el diálogo envía un solo `idRol` y el servidor reemplaza
  los demás roles de la persona.
- **Capa de contrato.** `registro` de un control pasa por las mismas reglas del primer contacto (`registro.persona` en cuatro
  campos de nombre y cada bloque con su bandera). Con `violencias`, el presunto agresor viaja en `primerNombre`, `segundoNombre`,
  `primerApellido` y `segundoApellido`; con la bandera apagada sigue en `nombres` y `apellidos`.
- **Pruebas.** Specs `*.fase3.spec.ts` (novedades, casos, bandeja y remisiones) que fijan método, ruta, cuerpo y errores
  (`REMISION_YA_ABIERTA`, `ATENCION_NO_INICIADA`, `CONTACTO_EFECTIVO_REQUERIDO`, `CONTROL_NO_PROGRAMADO`) con las banderas encendidas
  y la capa de contrato real. Total: 1150 pruebas.
- **Historial de intentos.** El servidor no publica `CONTACTO_EFECTIVO` en `resultados-intento`; la pantalla muestra
  «Contacto efectivo» en vez del código.
- **Banderas en producción.** Encendidas: `ordenBandeja`, `remisionEspecialistas`, `caracterizacionAmpliada`, `violencias`, `evaluacion`, `contactoEfectivo`, `controlesVioleta`, `reservaCaso`, `seguimientosEnBandeja`. Apagadas: ninguna. Backend confirmó cada una por escrito con su suite en
  verde (519 pruebas, 0 fallos). **Este frontend ya no se puede desplegar sin ese backend**, con
  `update_fase3_formulario_violeta.sql` aplicado y las tres propiedades `APP_ALMA_FASE3_*` en `true` (README de contratos, 0.4).
- **Sin hacer:** recorrido manual en el navegador, prueba contra QA, y el envío de varios roles desde el diálogo de usuarios.

### 2026-12-14 — SPyB conectado al backend (registros, bandeja del analista y solicitudes)
Rama `feat/12/023/casilda/spyb-integracion-backend`. Detalle y pendientes en `docs/contratos/seguridad-personas-bienes/integracion-backend-2026-12-14.md`.

- `environment.seguridadPyB.mocks`: `registros`, `bandejaAnalista` y `solicitudes` pasan a `false` en desarrollo (QA ya publica `/seguridad/**`); `medidas`, `ordenes`,
  `camaras`, `remisiones` e `indicadores` siguen simulados porque el backend no los tiene.
- `crear-caso` ahora deja el registro en `CASO_SOLICITADO` con `idSolicitud`; el reporte de vigilancia sube sus archivos (`POST .../evidencias`) y usa `POST /registros`;
  la lista y la asignación de solicitudes (`SpybSolicitudesAcompanamientoStore`) salen del servidor cuando no se simulan.
- **Sin recorrido manual contra QA** (solo build, lint y 26 pruebas). `SPB_VIGILANTE` no existe en el backend.

### 2026-12-14 — Usuario no funcionario: «Seguimiento de trámite» real y últimos reportes
Rama `feat/12/023/casilda/usuario-mis-reportes`. Cruce con «Planificación completa Fase 2» (HU-01…09); contrato en
`docs/contratos/contrato-consultar-reporte.md` (nota inicial).

- **`/seguimiento`** deja de simular: lista y detalle de los reportes propios (`GET /reportes/mis-reportes`), solo rol USUARIO, tras
  `features.consultaReportes` (**`true` en desarrollo, `false` en producción y demo** hasta que Backend despliegue y ejecute
  `update_consulta_reportes_notificaciones.sql`). `publicTrackingPrototype` ya no gobierna nada visible; se retiró «Ruta Violeta» del menú
  de funcionarios, que solo enlazaba al prototipo.
- **Inicio del usuario:** `UltimosReportesComponent` (código, estado y fecha; nunca el relato). Sin aviso si falla.
- **Backend (misma entrega):** correo al crear un reporte y recordatorio de cita 24 h antes (apagados por defecto,
  `CASILDA_NOTIFICACIONES_*`), IP y versión del texto en la aceptación de habeas data.
- **Sin hacer:** botón «Volver al inicio» uniforme (HU-03), revisión de reflujo 320 px (HU-05), prueba contra QA (el backend nuevo no está desplegado).

### 2026-12-15. Módulo UAD: integración de la Entrega 4
Rama `feat/12/023/casilda/uad-integracion`, en paralelo con la misma rama del backend. Decisiones P1 a P6 y T1 a T9 del 2026-12-15;
contrato del backend v1.3. **Nada se probó contra un servidor desplegado.**

- **Un adaptador por puerto** (`uad.adaptadores.{bandejas,radicacion,misReportes}`) y flag `uadBandejas` para `/uad` y el menú (T8).
  Producción conserva lo que ya se veía: todo en `'http'`, bandejas visibles, NDA y «Mis reportes» apagados. La demo sigue en mock.
- **Menú:** «Mis reportes disciplinarios» después de «Seguimiento de trámite» (P1); el menú móvil ahora también enlaza las bandejas UAD
  y la sección UAD no se pinta vacía.
- **Roles (P2):** ADMIN actúa con ambos equipos; la coordinación ve noticias y casos (activos y finalizados, filtro `estadoGestion`) sin
  formularios ni botones de escritura. El mock se comporta igual que el backend (403 `SIN_PERMISO`); en la demo, «Actuar como» limita a ADMIN a un equipo.
- **Decisiones registradas (P3):** tarjetas de solo lectura con la decisión de la evaluación y la remisión por competencia del caso.
- **Remisión a la Ruta (P5):** acción permanente con actor, motivo de 10 a 2000 caracteres y confirmación. La gestión sigue activa;
  la remisión queda «Pendiente de recepción».
- **NDA:** el 429 muestra cuánto esperar (`Retry-After`) en un aviso que se queda en pantalla y conserva lo escrito.
- **Contrato:** `openapi-uad.yaml` 0.4.0 con `x-estado` reales, ids opacos, `nombreCompleto`, `Pagina` única, 401/403 completos,
  justificación del inhibitorio obligatoria y ADMIN en `x-roles`. La auditoría del 2026-11-14 queda marcada como histórica.
- **Verificación:** 1203 pruebas en verde, build de producción y lint sin errores en el código versionado.

### 2026-12-18 — ADMIN puede hacer todo y correcciones de Seguridad a personas y bienes
Rama `fix/12/038/casilda/admin-acceso-total-spyb` (front) y `fix/12/038/casilda/admin-acceso-total` (backend). Causa de las fallas en la
demostración: con ADMIN el servidor respondía `403` al asignar, observar, vincular, crear caso, cerrar y pedir subsanación.

- **Regla de negocio:** ADMIN puede hacer todo. El backend lo aplica en `DynamicEndpointAuthorizationManager` (no depende de
  `endpointrole`) y en los servicios de Seguridad; en Psicología puede liberar una novedad ajena para retomarla.
- **Front:** se muestra el motivo real del rechazo; Línea Alma y Equipo de Atención solo se ofrecen si la persona autorizó la Ruta Violeta;
  sin reportante de relleno; `environment.seguridadPyB.pantallas` oculta en producción medidas, órdenes, cámaras e indicadores
  (sin servicio en el backend). La radicación envía `radicadaDesdeSeguridad` para que la de ADMIN salga en la bandeja.

### Pendiente
0. **Fase 3 de Línea Alma (2026-12-14, iteración 2):** banderas encendidas en producción: `ordenBandeja`, `remisionEspecialistas`, `caracterizacionAmpliada`, `violencias`, `evaluacion`, `contactoEfectivo`, `controlesVioleta`, `reservaCaso`, `seguimientosEnBandeja`; apagadas: ninguna. Antes de
   desplegar: backend de la misma iteración, `update_fase3_formulario_violeta.sql`, las tres propiedades `APP_ALMA_FASE3_*`
   en `true` y un recorrido en QA con una cuenta de cada rol (nada se probó contra QA). Falta cargar el CIE-10 oficial. El
   Tech Lead debe decidir si el diálogo de usuarios pasa a enviar varios roles (`idsRoles`): hoy asignar `ALMA_PSICOLOGIA`
   desde la pantalla le quita a la persona sus otros roles. Producto debe responder P-06 a P-09 (atención concertada y
   semáforo, alcance de «Tomar control», reservas sin usar, catálogos).
0. **Integración de Línea Alma (2026-12-14):** este frontend solo puede desplegarse junto con la rama `feat/linea-alma-integracion-frontend`
   del backend (roles nuevos, 5 intentos, `extensiones`). Antes de producción: recorrer el módulo en QA con una cuenta de cada rol y
   registrar una atención completa con evidencias. El Tech Lead debe decidir si `ALMA_COORDINACION` y `REVISOR` descargan el PDF, si
   `REVISOR` (rol general) debe leer notas clínicas de Línea Alma y si se retiran `atencion-pr` y `LineaAlmaService`. Producto debe
   responder qué pasa si el quinto intento es un contacto efectivo concertado y la persona no llega, y si el sistema enviará el
   recordatorio del próximo control por correo.
0. **Observaciones del 2026-12-11:** Backend debe implementar BE-PP-01…03 antes de encender `caracterizacionAmpliada` u `ordenBandeja`
   en producción; con `caracterizacionAmpliada` encendida y sin BE-PP-02, el servidor rechazará el primer contacto por el correo
   institucional. Producto debe validar los textos nuevos («Remisiones registradas por APH», ayudas de discapacidad y dirección) y
   decidir si «Datos de la persona» debe mostrar a Psicología los campos ampliados.
0. **Ajustes post-revisión (2026-12-06):** Backend debe revisar BE-PR-01…09 antes de encender cualquiera de las cuatro banderas en
   producción. Producto debe responder las preguntas del §4 del contrato (semáforo de la atención concertada, notificaciones de
   controles vencidos, alcance de «Tomar control») y validar los textos nuevos. Falta el recorrido manual, incluidas las pantallas de
   APH y SPyB que usan `.spyb-grid`.
0. **Formulario Violeta (2026-12-04):** Backend debe revisar `contrato-formulario-violeta-2026-12.md` §5 y la Parte C del plan antes de
   encender cualquier bandera en producción. Producto debe entregar los catálogos provisionales, decidir si `PROCURADURIA` sigue en
   las rutas externas y validar los textos con el equipo de atención.
0. **Línea Alma Psicología, decisiones abiertas (2026-11-30, actualizado el 2026-12-14):** `reabrirCaso` y `estadoAtencion` ya se
   envían. Sigue abierto cómo elegir entre varios casos en Recontactos y si la toma se hace desde esa pantalla. Backend debe cargar el
   texto de consentimiento aprobado (sin él no llega ninguna novedad real) y confirmar qué hay desplegado en QA. Producto debe
   responder E-1 a E-11 del documento de brecha.
18. **Registro de solicitud SPyB (2026-11-24):** Backend debe dar permisos a `SPB_ANALISTA`/`SPB_CENTRAL`/`SPB_COORDINACION`, guardar canal y
    contacto virtual, y crear `POST /solicitudes/acompanamiento/{id}/evidencias`, **que hoy tampoco existe para el Equipo de
    Atención** (revisado en `origin/main` del backend). Al resolverlo, actualizar el aviso «Estado actual» del manual de SPyB.
0. **Línea Alma, textos y catálogos:** validar con Laura Murillo los textos, los catálogos provisionales (Q6, Q9, motivos de cierre
   de Psicología) y los umbrales del semáforo (Q3). Los roles ya no están pendientes: rige el catálogo del 2026-12-14.
1. Accesibilidad — tareas abiertas priorizadas en
   `docs/evidencias/accesibilidad/plan_accesibilidad.md` §6: fases 0.1/0.2/0.4 (axe,
   Lighthouse, recorrido con teclado), 2.4 (conectar `ResumenErroresComponent` a
   `registro-caso` y `registro-atencion`), 4.2 (136 colores literales sin token), 4.4/4.5
   (reflujo 320 px y texto 200 %), 5.3 (`jasmine-axe`) y Fase 6 (NVDA/VoiceOver, personas
   usuarias, declaración de accesibilidad).
2. ~~Sustituir el mock de `ContenidoHomeService`~~ **Resuelto el 2026-10-20**; desde el 2026-10-27 el
   contenido se administra en `/gestion-contenidos`. Quedan en QA tres registros de prueba («Asesoría»,
   «Linea», «test_put», este con un `enlace` basura) que conviene depurar desde el módulo antes de
   mostrar la portada.
3. Confirmar con Comunicaciones UdeA: dependencia exacta del logosímbolo y uso del
   distintivo de Casilda como favicon.
4. Datos reales de contacto: `environment.telefonoOrientacion` y `environment.telefonoContactoPublico`.
   Ambos quedan **vacíos a propósito**: mientras no haya dato confirmado, la línea no se
   muestra (`esTelefonoPublicable()` en `src/app/core/security/telefono-crisis.ts`). Nunca
   reponer un número de relleno: hay pruebas que fallan si vuelve a aparecer.
5. Validar con el equipo de atención el tono de los mensajes de error y notificaciones.
6. ~~Condicionar a un flag las cuentas de prueba~~ **Resuelto el 2026-10-20** con
   `environment.datosDemostracion` (hallazgo ADD-01). Queda: `MOCK_USERS` y sus contraseñas
   siguen en el bundle aunque no sirvan para entrar; retirarlos del código si se quiere que
   no se publiquen. **Nunca desplegar con `datosDemostracion: true`.**
7. **Panel de inicio — decisiones del equipo que bloquean el cierre de la fase**
   (detalle en `docs/evidencias/dashboards/00-diagnostico-y-plan.md` §7):
   - **Validar con el equipo de atención cada texto de la vista del rol Usuario** antes de
     desplegarla. Es requisito del skill `casilda-ux` y del §5 del contrato.
   - ~~**P-01**~~ **Resuelto el 2026-10-05:** el documento se incorporó al repositorio en
     `.agents/supports/casilda-diseno-v1.md` (ruta que ya citaba
     `docs/evidencias/accesibilidad/plan_accesibilidad.md` §791). **No define tarjeta de
     indicador, zonas de panel ni paleta de gráficos**, de modo que DSH-11-05 y P-03 siguen
     abiertos por mérito propio, pero ya no bloqueados por un archivo ausente.
   - **P-03** Paleta `--color-data-*` para series de datos (propuesta con contrastes
     calculados en el §5 del diagnóstico). El documento v1 **no la cubre**.
   - **P-05** Categorías oficiales de identidad de género.
   - **P-06** Umbral de supresión de celdas pequeñas; hoy **5**, el valor que propone el
     propio contrato (`UMBRAL_SUPRESION` en `core/vigilancia/supresion-celdas.ts`).
   - **P-07** Nombres oficiales de módulo para `core/navegacion/catalogo-navegacion.ts`.
   - **P-02** Catálogo de roles. **P-12 (especialidades) ya se resolvió** en M4: se
     agregaron a las cuentas de prueba `PROFESIONAL` y `SeccionSeguimientosComponent` ya
     aísla por especialidad (DSH-08-01); sigue pendiente el catálogo oficial de roles.
   - **P-13 / P-14 / P-15 / P-16** Tiempos de respuesta comunicables, nombre identitario,
     política de lenguaje inclusivo y título/favicon neutros para el rol Usuario.
8. **Validar `docs/contratos/DECISIONES_PROVISIONALES_VBG.md`** con el equipo clínico/legal:
   19 decisiones de contenido que hoy permiten demostrar el módulo Equipo de Atención
   mientras se confirma la versión oficial (entregable de M1).
9. **Pendiente 17 de la matriz** (tabla de decisión del Grupo de Atención 1–6) sigue sin
   definirse: VBG-09-01/02 (M5) solo entregan el campo de solo lectura, no el cálculo.
10. **Confirmar con Backend** si `VinculoUdeAEnum` (14 códigos) se homologa al árbol de 10
    valores de `VINCULO_UNIVERSIDAD` en la matriz, o si el frontend debe mapearlos
    (hallazgo de M1, mismo tipo de pregunta que P-VBG-06 pero para vínculos).
11. **Documentos de contexto que siguen fuera del repositorio** (hallazgo del 2026-10-05, al
    incorporar `casilda-diseno-v1.md`):
    - `ANALISIS_ARQUITECTURA_Y_MIGRACION.md` es fuente de referencia nº 2 en §1 y la fuente de
      verdad que exige `AGENTS.md`, pero **no está en el repositorio ni en el historial de
      Git**. Recuperarlo del respaldo de quien condujo la migración o retirar la referencia.
    - La regla `skills/` de `.gitignore:30` excluye **cualquier** carpeta llamada `skills` en
      cualquier nivel, así que `.agents/skills/**` y `.claude/skills/casilda-ux/SKILL.md`
      nunca se versionan, pese a ser normativos en §1.
      `.agents/skills/angular_frontend_guidelines/SKILL.md` solo sobrevive porque se
      commiteó antes de la regla. Decidir si los skills propios del equipo
      (`casilda-ux`, `accessibility`, `angular_frontend_guidelines`) se exceptúan —por
      ejemplo con `!.agents/skills/` y `!.claude/skills/`— mientras los skills de terceros
      (con su `LICENSE.txt`) siguen ignorados. **No se tocó `.gitignore` en este cambio**
      porque versionar ~70 archivos de skills de terceros es una decisión del equipo.
12. **Navegación:** decidir si `sidebar`/`horizontal-nav` deben terminar consumiendo
    `CATALOGO_MODULOS` (hallazgo de M5). Esta fase solo corrigió la entrada duplicada de
    «Auditoría de Casos» y dos títulos de ruta; no tocó la arquitectura de fondo porque
    ambos componentes tienen reglas de visibilidad por rol distintas entre sí y secciones
    institucionales («UAD Equipos 3 y 4», «Ruta Violeta») no modeladas en el catálogo.
13. **Backend QA — huecos detectados contra su OpenAPI (2026-10-20):**
    - El login no devuelve **especialidad**: con usuarios reales, `SeccionSeguimientosComponent`
      deja las cuatro especialidades en solo lectura (nadie puede agregar seguimientos). Pedir el
      campo a Backend o decidir otra regla para VBG-08-10.
    - No existen `/maestros/ambito-ocurrencia`, `rutas-internas`, `rutas-externas`,
      `especialidades-seguimiento` ni `acciones-seguimiento`: el módulo cae al respaldo de la
      matriz y avisa por `NotificacionService`. Confirmar si los códigos del respaldo coinciden
      con los que espera el backend al guardar.
    - Sin endpoints para el panel (`/dashboard/*`, `/vigilancia/*`) ni para «mi proceso».
14. **Gestor de contenidos — pendientes (2026-10-27):**
    - **CORS de QA:** el 2026-10-27 el preflight `OPTIONS` respondía `403` desde `http://localhost:4200`
      (también para `/auth/login`), y `GET /contenidos/home` no devolvía `Access-Control-Allow-Origin`.
      Confirmar con Backend `app.cors.allowed-origins` del despliegue QA: sin eso no se puede probar el
      módulo, ni la portada, desde el servidor local.
    - **Prueba de punta a punta con un usuario `GESTOR_CONTENIDO` real** de QA (crear con imagen, editar,
      quitar imagen, eliminar). Las pruebas unitarias cubren el contrato, pero no el servidor.
    - **Modo de demostración:** el módulo no tiene datos simulados (consume siempre el backend) ni cuenta de
      prueba del rol. Con `datosDemostracion: true` y una cuenta de prueba ADMIN, el backend responde `401`.
    - **Validar con Comunicaciones/equipo** los textos de ayuda del módulo y la lista de destinos de enlace
      (`DESTINOS_ENLACE`); hoy solo ofrece rutas públicas.
    - **Deuda:** `PagedResponseDto<T>` está declarado tres veces (`listas.service.ts`,
      `solicitud.service.ts`, `usuario.service.ts`); el módulo reutiliza el de `listas.service.ts`. Unificarlo
      en un solo archivo de tipos compartidos.
15. ~~**Reporte de caso — D5 sin resolver**~~ **Resuelto el 2026-11-11** con el contrato v2 (ver bitácora).
    Quedan en manos de Backend P-REP-01…05 (`docs/contratos/contrato-reportar-caso.md` §0.5), y del equipo:
    - decidir el catálogo correcto para «Vínculo con la universidad» de la víctima (P-REP-02);
    - validar con el equipo de atención los textos de ayuda del paso «Evidencias» y del selector vacío;
    - probar de punta a punta en QA con una cuenta `USUARIO` real desde `/reportar-caso` y sin sesión desde
      el home, incluido un envío con evidencias (las pruebas unitarias cubren el contrato, no el servidor).
16. **Seguimiento de trámite sin endpoint:** `/seguimiento` sigue simulando resultados y los diálogos de
    éxito prometen una consulta que no existe. Contrato propuesto en
    `docs/contratos/contrato-consultar-reporte.md`; hasta que exista, mantener el flag `publicTrackingPrototype`.
17. **UAD (actualizado el 2026-12-15):** Entregas 1 a 3 en `main` del backend; Entrega 4 en la rama `feat/12/023/casilda/uad-integracion` de los dos
    repositorios. Antes de producción: desplegar el backend, ejecutar `uad_modulo_entrega{1,2,3,4}.sql`, asignar `UAD_EQUIPO_3/4` y `UAD_COORDINACION`
    a usuarios reales y recorrer en QA, flujo por flujo, bandejas, casos, «Mis reportes disciplinarios» y la NDA (en ese orden). El acceso de ADMIN y de
    la coordinación (P2) contradice el catálogo de roles hasta que jurídica lo ratifique (D-UAD-03). Pendiente: recepción de las remisiones a la Ruta en
    los módulos destino y aprobación definitiva de los textos de «Mis reportes disciplinarios» (D-UAD-32).

### 2026-11-30 — Ajustes de revisión de Equipo de Atención

- Primera atención: el caso se crea al guardar Documentación del caso, con consentimiento y datos previos; la documentación se persiste en la misma operación del backend.
- La pestaña Seguimientos reutiliza el agendamiento de citas de Casos y no reemplaza registros históricos.
- Se retira la eliminación física de solicitudes desde la bandeja de Casos para proteger los expedientes con citas y atenciones.
- Las acciones de gestión de solicitudes en Casos usan el permiso de reparto de ADMIN y COORDINADOR; se conserva el seguimiento para PROFESIONAL.
- Los avisos de reparto usan mensajes neutrales y diferencian el resultado del correo del guardado del reparto.
- El contrato y las dependencias del backend se documentan en `docs/contratos/CONTRATO_SOLICITUDES_Y_REPARTO.md`. Su integración y despliegue con los scripts SQL siguen siendo necesarios para QA.

## 6. Reglas que no se deben romper

1. Nada de listas, URLs, colores ni textos de negocio quemados en componentes:
   backend, `environment` o tokens.
2. Todo `subscribe()` maneja `next` **y** `error`.
3. Componentes standalone; se importa solo el módulo Material que se usa.
4. Área táctil mínima 44 px, contraste mínimo 4.5:1 en texto y foco siempre visible.
5. El color nunca es el único portador de significado: acompáñalo de ícono y texto.
6. La Salida rápida es funcionalidad crítica de seguridad: no se degrada ni se oculta.
7. Todo `<button mat-icon-button>` lleva `aria-label` (o `[attr.aria-label]` contextual) y su
   `<mat-icon>` `aria-hidden="true"`; `matTooltip` no es nombre accesible. El lint lo exige.
8. Toda ruta nueva declara `title`; toda vista tiene un único `h1`; los filtros de tabla usan
   `appFiltroColumna`; los errores de red pasan por `NotificacionService`, los modales por
   `MatDialog` (`DialogoService`), nunca por `alert`/`confirm`/SweetAlert2.
9. `autocomplete`: semántico solo para datos de la persona usuaria; `off` en formularios sobre
   terceras personas y en los datos de contacto del reporte anónimo (ver comentario en la plantilla).
