# INFORME MENSUAL DE AVANCE DE DESARROLLO FRONT-END

**Proyecto:** Sistema CASILDA, capa web de vigilancia en salud pública para el abordaje de las discriminaciones y violencias basadas en género (VBG)  
**Entidad:** Universidad de Antioquia (UdeA), Facultad Nacional de Salud Pública (FNSP)  
**Responsable del informe y de las actividades reportadas:** **Jonathan Cardona Calderón** (`jcardonamde`)  
**Período:** **1 al 30 de noviembre de 2026**  
**Repositorio:** `psiquikam/casilda-frontend`  
**Ramas reportadas:** `feature/06/017/casilda/post-formulario-anonimo` (PR #33), `feature/06/018/casilda/submodulo-psicologia` (PR #34), `fix/06/019/casilda/ajustes-reportar-caso` (PR #35), `feature/06/20/casilda/modulo-uad` (PR #37 y #38), `feature/06/20/casilda/ajustes-modulo-uad` (PR #40), `fix/07/20/casilda/ocultar-reporte-vbg-home` (PR #43 y #44), `fix/casilda-distintivo-completo` (PR #46), `fix/07/20/casilda/ajustes-home-quien-era-casilda` (PR #47) y `fix/07/20/casilda/ajustes-LA-psicologia` (PR #49)  

---

## 1. Objeto del informe

Este documento consolida las actividades realizadas por **Jonathan Cardona Calderón** entre el 1 y el 30 de noviembre de 2026. La fuente de trazabilidad es el historial Git atribuido a su usuario, los PR integrados en `main`, el registro de despliegues del proyecto de Vercel y los controles técnicos ejecutados el 30 de noviembre sobre `main` (`9d49dea`).

No se atribuyen a Jonathan funcionalidades desarrolladas por otros integrantes. Los merges de PR ajenos se identifican como actividad de revisión e integración, no como autoría del desarrollo.

---

## 2. Resumen ejecutivo

Durante noviembre, Jonathan concentró su trabajo en siete frentes:

1. Conexión del reporte de caso al backend: primero el reporte anónimo, que no guardaba nada, y después el contrato v2 completo con evidencias.
2. Submódulo Psicología de Línea Alma, de la bandeja al cierre del caso, y su ajuste posterior al contrato real del backend.
3. Módulo UAD Equipos 3 y 4, con el contrato escrito primero (OpenAPI) y tres entregas sobre un adaptador simulado.
4. Configuración de demostración para Vercel, que simula solo los módulos sin backend.
5. Ajustes de la portada pública y de la marca: accesos al reporte anónimo ocultos, emblema vectorial de Casilda, reseña de Casilda Cundumí Dembelé y correo de contacto.
6. Fechas y horas por selección en Línea Alma y UAD.
7. Revisión e integración de los PR del equipo y publicación de `main` en Vercel.

La trazabilidad directa comprende **48 commits de desarrollo** en 11 PR, con **24.440 inserciones**, **864 eliminaciones** y **352 intervenciones de archivo** sobre 205 archivos distintos. De ese total, 20.597 inserciones y 584 eliminaciones corresponden a código TypeScript, HTML y SCSS; el resto es documentación y configuración. En pruebas, Jonathan creó 34 archivos, modificó otros 9 y agregó **323 casos de prueba**. Además, revisó e integró 8 PR de otros integrantes y se registraron 13 publicaciones en el proyecto de Vercel durante el mes.

---

## 3. Actividades realizadas

### 3.1. Reporte anónimo conectado a `POST /reportes` (PR #33)

Hallazgo de pruebas: «Finalizar y enviar reporte anónimo» no hacía ninguna petición. El formulario inventaba el código con `Math.random()` y abría el diálogo de éxito, de modo que **el reporte no se guardaba**. El backend ya tenía el endpoint público desplegado en QA.

- Nuevo `ReporteCasoService`, con el mapeo del formulario al contrato y la traducción de errores (400 por campo, 401, 429 y sin conexión).
- El código CAS lo entrega el servidor. El diálogo de éxito solo se abre con `201` y el botón queda deshabilitado mientras se espera la respuesta.
- Tras el envío, los formularios se deshabilitan, los pasos dejan de ser editables y se borra el borrador local. Al cerrar el diálogo se vuelve al inicio.
- Corrección colateral: el selector de campus guardaba el nombre y el backend espera el `id`.

**Evidencia:** 3 commits del 06/11/2026; merge `a24afd3`.

### 3.2. Línea Alma: submódulo Psicología (PR #34)

Plan: `docs/plan-implementacion-front-linea-alma.md`. Contratos: `docs/contratos/linea-alma/contrato-psicologia-*.md`.

- **Cimientos compartidos:** tipos de dominio y DTO del módulo, catálogos, semáforo SLA anclado al reloj del servidor, borrador local en `sessionStorage` (lo borra la Salida rápida) y bloqueo optimista ante ediciones simultáneas.
- **Bandeja compartida** con semáforo, filtros, paginación, refresco cada 30 segundos y «Tomar» con manejo de conflicto.
- **Novedad:** notas de APH de solo lectura, triaje no editable, tomar y liberar, y protocolo de hasta 9 intentos de contacto, con justificación desde el cuarto y cierre automático por «No contacto».
- **Primer contacto por pasos:** consentimiento verbal, caracterización, valoración, 15 dimensiones, presunto agresor y acuerdos, con borrador local.
- **Expediente** consolidado, seguimientos con recordatorio por correo, cierre por motivo con PDF, «Mi agenda» y resolución de recontactos (vincular, caso nuevo o contención puntual).
- **Servidor simulado** sobre el almacén que ya usaba APH: lo que APH deriva aparece en la bandeja de Psicología.
- **Despliegue controlado:** solo el rol ADMIN ve y entra al submódulo hasta que el equipo defina a quién más habilitar.
- **Contratos para Backend** con 19 decisiones pendientes (D-PSI-01 a 19).

**Evidencia:** 8 commits del 09/11/2026, 7.763 inserciones; merge `9b81cdb`.

### 3.3. Reporte de caso: contrato v2 completo (PR #35)

El backend ya exponía el contrato v2 de `POST /reportes` y el front solo enviaba documento, fecha de nacimiento, lugar, relato y ruta.

- `ReporteCasoService` envía víctima, contacto, presunto agresor y evidencias (`multipart/form-data` cuando hay archivos).
- Validación de evidencias en el cliente con los límites del servidor: 5 archivos, 10 MB cada uno, 25 MB en total y formatos PDF, JPG, PNG, MP4, MOV y 3GP.
- Género, cargo y vínculos consumen los catálogos del servidor y guardan el `id`. «¿Cuál?» solo es obligatorio cuando el vínculo es «Otro».
- Los errores de validación anidados vuelven a su campo y a su paso.
- Cinco hallazgos para Backend (P-REP-01 a 05) y una propuesta de contrato para consultar el reporte por código, que hoy no existe.

**Evidencia:** 3 commits del 11/11/2026; merge `26e2b27`.

### 3.4. Módulo UAD Equipos 3 y 4, Entregas 1 a 3 (PR #37)

Contratos y auditoría: `docs/contratos/uad/`. Al iniciar, el backend no tenía nada del módulo, así que se trabajó con el contrato primero.

- **Contrato:** `openapi-uad.yaml` con las convenciones reales del backend, auditoría de ambos repositorios, matriz requisito a contrato y decisiones pendientes (D-UAD-01 a 30).
- **Arquitectura:** un puerto con dos adaptadores (HTTP y simulado) que se eligen por entorno, y una fachada que es lo único que conocen las páginas.
- **Entrega 1:** bandejas NDI y NDA, evaluación preliminar con las cuatro decisiones y casos asociados.
- **Entrega 2:** bandeja de casos por equipo y fase, «Gestionar caso» con actuaciones ordinarias y permanentes, traslado de instrucción a decisión, remisión por competencia, historial y pruebas.
- **Entrega 3:** queja anónima pública (`/uad/queja-anonima`), que no pide identidad, no guarda nada en el navegador y no viaja con el token de quien tenga sesión abierta.
- **Roles UAD en `AuthService`:** `UAD_COORDINACION` se confundía con `COORDINADOR` y «Profesional Equipo 3» con `PROFESIONAL`. Corregido con pruebas.
- **Configuración de demostración** para Vercel (`npm run build:demo`): parte de producción y solo simula UAD y Línea Alma.

**Evidencia:** 15 commits del 15/11/2026, 10.567 inserciones; merge `c749cdd`.

### 3.5. Ajustes de navegación tras la entrega de UAD (PR #38)

- Línea Alma pasa a ser un desplegable en la barra horizontal.
- `puedeVerUad()` cerraba la sesión mientras se pintaba el menú; corregido.
- Espaciado del menú de perfil.

**Evidencia:** 3 commits del 15/11/2026; merge `11c4a26`.

### 3.6. UAD: documentación al día, calendario y «Mis reportes» (PR #40)

- La documentación decía que el backend no tenía nada UAD. Ya no era cierto: las Entregas 1 y 2 y la queja anónima estaban en `main` del backend. Se actualizaron README, matriz, decisiones y los estados del OpenAPI.
- Los cuatro campos de fecha del módulo pasan a calendario.
- La respuesta de quien reportó se ve en la evaluación de la noticia.
- **«Mis reportes»** (`/mis-reportes`, rol USUARIO): tarjetas con código, consecutivo, estado y aviso cuando la UAD pidió información; detalle con formulario de respuesta solo con texto y confirmación previa. Funciona con datos simulados y queda apagado en producción.

**Evidencia:** 5 commits del 19/11 y 20/11/2026; merge `f249d28`.

### 3.7. Portada: accesos al reporte anónimo ocultos (PR #43 y #44)

Por decisión del equipo se ocultaron «Reportar VBG de forma anónima» de la navegación pública y «Iniciar reporte seguro» de la portada, y se retiró la mención al reporte anónimo del aviso de privacidad. Se hizo con la bandera `features.reporteAnonimoPublico`, en `false` en ambos entornos; la ruta `/formulario-anonimo` sigue activa.

**Evidencia:** 3 commits del 24/11/2026; merges `be2d809` y `9bfaeed`.

### 3.8. Emblema vectorial de Casilda (PR #46)

El distintivo anterior era un PNG incrustado en un SVG. Se reemplazó por los archivos oficiales del paquete de marca: emblema blanco en el encabezado y el login, y emblema morado como imagen de respaldo de las tarjetas. Se fijó un tamaño mínimo de 40 px porque el emblema lleva el nombre en arco y por debajo no se lee. El favicon pasó a isotipo blanco sobre recuadro morado, visible en pestañas claras y oscuras.

El PR incluye además dos commits de Davidvgcode, que no se reportan como trabajo de Jonathan.

**Evidencia:** commit `0993b01` del 24/11/2026; merge `b5a8ab0`.

### 3.9. Portada: reseña, correo de contacto y nota legal (PR #47)

- Botón «¿Quién era Casilda Cundumí Dembelé?» en la portada, que abre un diálogo con el texto entregado por producto.
- `environment.correoContacto` reemplaza un correo que estaba quemado en el pie público y en la recuperación de contraseña.
- La nota legal habla de «reportes» en lugar de «denuncias».

**Evidencia:** commit `7a4fb47` del 24/11/2026; merge `d76b5af`.

### 3.10. Línea Alma Psicología: ajuste al contrato real y fechas por selección (PR #49)

- **Estado front/back al 30 de noviembre:** el backend ya tenía en `main` la bandeja, tomar y liberar, la novedad, los intentos, las notificaciones, el primer contacto y los recontactos. Siguen sin existir la agenda y `/alma/casos/*`. Se documentó en `estado-actual-front-back-2026-11-30.md` y en un cruce entre lo pedido y lo construido.
- **Recontactos al contrato real:** la pantalla lee los casos disponibles (pueden venir cerrados), muestra quién tomó la novedad y solo deja confirmar a quien la tiene. La novedad muestra la decisión ya tomada.
- **Primer contacto:** tope de 2000 caracteres igual al del servidor, tratamiento de `RECONTACTO_PENDIENTE` sin perder el borrador y aviso cuando el expediente todavía no está disponible.
- **Mi agenda:** calendario y estilo de tarjetas. De paso se corrigió que el rango y la marca «Hoy» se calculaban en UTC.
- **Fechas y horas por selección:** `SelectorFechaComponent` reemplaza los cinco campos nativos de Línea Alma (calendario y lista de horas cada 5 minutos) y los siete calendarios de Mi agenda y UAD quedan de solo selección. El valor que viaja al backend no cambia.

**Evidencia:** 6 commits del 30/11/2026, 2.089 inserciones; merge `9d49dea`.

### 3.11. Despliegue en Vercel

En noviembre se registraron 13 publicaciones en el proyecto `casilda-preview` (`https://browser-rho-two.vercel.app`), todas con destino de producción. El registro de Vercel no guarda el commit de cada publicación; la columna «Contenido» se deduce de la hora del merge inmediatamente anterior en `main`.

| Fecha (hora Colombia) | Contenido probable |
|---|---|
| 06/11/2026 14:59 | `main` tras el PR #31 (documentación de otra integrante). |
| 06/11/2026 23:39 | Reporte anónimo conectado al backend (PR #33). |
| 09/11/2026 06:35 | Línea Alma APH (PR #32, de otra integrante) y Psicología (PR #34). |
| 11/11/2026 10:11 | Reporte de caso con contrato v2 (PR #35). |
| 15/11/2026 17:03 | Módulo UAD, Entregas 1 a 3 (PR #37). |
| 15/11/2026 18:03 | Ajustes de navegación (PR #38). |
| 20/11/2026 00:26 | SPyB (PR #39, de otra integrante) y «Mis reportes» (PR #40). |
| 24/11/2026 12:13 | Unificación de Línea Alma (PR #42, de otra integrante) y acceso anónimo oculto (PR #43). |
| 24/11/2026 12:48 | Botón de reporte seguro oculto (PR #44). |
| 24/11/2026 21:59 | Emblema de Casilda (PR #46). |
| 24/11/2026 22:33 | Reseña y correo de contacto (PR #47). |
| 30/11/2026 03:20 | Registro de solicitud SPyB (PR #45) y equipo de atención (PR #41), ambos de otros integrantes. |
| 30/11/2026 14:19 | Ajustes de Línea Alma Psicología (PR #49). |

El 30/11/2026 se comprobó que el archivo principal del sitio publicado es idéntico al que genera `npm run build:demo` sobre `9d49dea`. Es decir, el sitio sirve la **configuración de demostración**: los datos reales salen del backend QA y UAD, Línea Alma y SPyB funcionan con datos simulados y la franja «Datos de demostración». También se comprobó que responde con los cuatro encabezados de seguridad de `vercel.json`.

### 3.12. Revisión e integración de PR del equipo

Jonathan revisó e integró en `main` los siguientes PR. La autoría funcional corresponde a sus desarrolladores:

| Fecha | Merge | PR | Rama | Autoría |
|---|---|---|---|---|
| 04/11/2026 | `2ad9d5d` | #30 | `feature/05/014/casilda/correcciones-equipo-atencion` | Hinara Pastora Sánchez Mata |
| 06/11/2026 | `78d9154` | #31 | `feature/05/014/casilda/correcciones-equipo-atencion` | Hinara Pastora Sánchez Mata |
| 09/11/2026 | `896d068` | #32 | `feature/alma-aph/H-aph-linea-alma` | Hinara Pastora Sánchez Mata |
| 14/11/2026 | `fb1070d` | #36 | `feature/05/014/casilda/equipo-atencion` | Davidvgcode |
| 19/11/2026 | `d6f2387` | #39 | `feature/07/020/casilda/seguridad-personas-y-bienes` | Hinara Pastora Sánchez Mata |
| 24/11/2026 | `dd67e2b` | #42 | `feature/11/021/casilda/ajustes-linea-alma` | Hinara Pastora Sánchez Mata |
| 30/11/2026 | `6f7b62a` | #45 | `feature/07/020/casilda/seguridad-personas-y-bienes` | Hinara Pastora Sánchez Mata |
| 30/11/2026 | `867950d` | #41 | `feature/05/014/casilda/equipo-atencion` | Davidvgcode |

La revisión del PR #41 quedó escrita en el propio merge. Señala la dependencia con una rama del backend que no está en su `main`, el riesgo de «Eliminar caso» (borra físicamente la solicitud), las acciones de gestión visibles para PROFESIONAL, los textos de prueba en la ventana de reparto y una lista de detalles menores para un PR de ajuste.

---

## 4. Procedimientos CRUD y flujos intervenidos

| Módulo intervenido por Jonathan | Operaciones | Estado de integración con backend |
|---|---|---|
| Reporte de caso (anónimo y autenticado) | Create | Conectado a `POST /reportes` (contrato v2 con evidencias). Falta la prueba de punta a punta con evidencias en QA. |
| Línea Alma Psicología: bandeja, novedad e intentos | Read / Update / Create | Backend disponible en `main`; el front no se ha probado contra QA. Simulado en desarrollo y demostración. |
| Línea Alma Psicología: primer contacto y recontactos | Create / Update | Igual que el anterior. La contención puntual y vincular a un caso cerrado responden `400` hasta que el equipo decida dos campos. |
| Línea Alma Psicología: expediente, seguimientos, cierre y agenda | Create / Read / Update | Sin backend. Servidor simulado. |
| UAD: noticias NDI y NDA, evaluación preliminar | Read / Update | Backend implementado; el front sigue con el adaptador simulado hasta el despliegue. |
| UAD: casos y actuaciones | Read / Create / Update | Igual que el anterior. |
| UAD: queja anónima | Create | Endpoint en el backend; pantalla apagada en producción hasta probarla. |
| UAD: «Mis reportes» y respuesta a la solicitud | Read / Create | Backend en rama sin integrar. Adaptador simulado; apagado en producción. |
| Portada pública | Read | Banderas y textos; sin cambio de servicios. |

No se reportan como trabajo propio el submódulo APH de Línea Alma, el módulo de Seguridad a Personas y Bienes ni los flujos del equipo de atención, desarrollados por otros integrantes durante el mismo mes.

---

## 5. Componentes, servicios y documentación intervenidos

### Componentes y páginas nuevos

- Línea Alma Psicología: páginas `bandeja-psicologia`, `novedad`, `caso`, `agenda` y `recontactos`; componentes `intentos-contacto`, `primer-contacto`, `seguimientos` y `cierre-caso-dialog`.
- Línea Alma, compartidos: `SlaBadgeComponent`, `AlertaGestionSimultaneaComponent` y `SelectorFechaComponent`.
- UAD: páginas `bandeja-noticias`, `evaluacion-noticia`, `bandeja-casos`, `gestionar-caso`, `queja-anonima`, `mis-reportes` y `mi-reporte`; componentes `casos-asociados`, `estado-noticia` y `panel-simulacion`.
- Portada: `QuienEraCasildaDialogComponent`.

### Componentes modificados

- `FormularioAnonimoComponent`, `CasildaHomeComponent`, `CasildaCardComponent` y `PublicHeaderComponent`.
- `HeaderComponent`, `SidebarComponent`, `HorizontalNavComponent` y `LoginComponent`.

### Servicios, reglas y configuración

- Reporte de caso: `ReporteCasoService`.
- Línea Alma: servicios de bandeja, novedades, casos, recontactos y notificaciones; `CatalogosAlmaService`, `RelojServidorService`, `BorradorLocal` y `BloqueoOptimista`; reglas puras `protocolo-intentos.ts`, `seguimientos.ts`, `sla.ts` y `fecha-hora.ts`; `psicologia.handlers.ts` y su seed.
- UAD: `UadApiPort`, `UadRadicacionPort` y `UadMisReportesPort` con sus adaptadores HTTP y simulado; `UadFacade`; reglas puras `competencia.ts`, `decision-evaluacion.ts`, `catalogo-actuaciones.ts`, `radicacion-nda.ts` y `mis-reportes.ts`.
- `AuthService` (roles UAD) y `authInterceptor` (`SIN_CREDENCIALES`).
- `environment.ts`, `environment.prod.ts`, `environment.demo.ts`, `angular.json`, `package.json`, `tools/deploy-vercel.mjs` y `app.routes.ts`.

### Documentación

- Contratos nuevos: `contrato-consultar-reporte.md`, los dos contratos de Psicología de Línea Alma, `estado-actual-front-back-2026-11-30.md`, `linea-alma-brecha-pedido-vs-construido-2026-11-30.md` y la carpeta `docs/contratos/uad/` (OpenAPI, auditoría, matriz, decisiones y README).
- Contratos actualizados: `contrato-reportar-caso.md` y el README de Línea Alma.
- `CLAUDE.md`: bitácora, tabla de componentes transversales y pendientes de cada entrega.

---

## 6. Trazabilidad de commits propios

| Fecha | Commit | Actividad | Integración |
|---|---|---|---|
| 06/11/2026 | `0e072e3` | `ReporteCasoService` para `POST /reportes`. | PR #33 |
| 06/11/2026 | `62ccc2e` | Reporte anónimo enviado al backend y formulario bloqueado tras el envío. | PR #33 |
| 06/11/2026 | `c775e08` | Registro de la conexión del reporte anónimo. | PR #33 |
| 09/11/2026 | `482c973` | Tipos de dominio, DTO y catálogos de Psicología. | PR #34 |
| 09/11/2026 | `6038c51` | Semáforo SLA y reloj del servidor. | PR #34 |
| 09/11/2026 | `dae971f` | Borrador local y bloqueo optimista. | PR #34 |
| 09/11/2026 | `4bc94df` | Alerta de gestión simultánea compartida con APH. | PR #34 |
| 09/11/2026 | `8595d2a` | Servidor simulado de Psicología e interruptores por grupo. | PR #34 |
| 09/11/2026 | `13a3a85` | Bandeja, novedad, intentos y primer contacto. | PR #34 |
| 09/11/2026 | `bd72ad8` | Expediente, seguimientos, cierre, agenda, recontactos y acceso solo ADMIN. | PR #34 |
| 09/11/2026 | `5d21d71` | Contratos de Psicología para Backend y bitácora. | PR #34 |
| 11/11/2026 | `870da75` | Contrato v2 en `ReporteCasoService` con evidencias multipart. | PR #35 |
| 11/11/2026 | `cd82f81` | Formulario con víctima, contacto, presunto agresor y evidencias. | PR #35 |
| 11/11/2026 | `581a8b1` | Estado del contrato v2, P-REP-01 a 05 y propuesta de consulta por código. | PR #35 |
| 15/11/2026 | `ac08fc5` | Contrato OpenAPI, auditoría y decisiones del módulo UAD. | PR #37 |
| 15/11/2026 | `9eb8e69` | Roles UAD sin confundirlos con COORDINADOR ni PROFESIONAL. | PR #37 |
| 15/11/2026 | `5d042b6` | Bandejas NDI y NDA y evaluación preliminar. | PR #37 |
| 15/11/2026 | `4d95521` | Bitácora de la Entrega 1. | PR #37 |
| 15/11/2026 | `c3ee25e` | Configuración de demostración con UAD simulada. | PR #37 |
| 15/11/2026 | `d9c5b43` | Línea Alma simulada en la configuración de demostración. | PR #37 |
| 15/11/2026 | `006e27a` | Contrato y documentación de la Entrega 2. | PR #37 |
| 15/11/2026 | `ca6e6e3` | Puerto, adaptadores y reglas de casos UAD. | PR #37 |
| 15/11/2026 | `930581c` | Bandeja de casos y «Gestionar caso». | PR #37 |
| 15/11/2026 | `b7e1202` | Bitácora de la Entrega 2. | PR #37 |
| 15/11/2026 | `c079ba7` | Contrato de la Entrega 3. | PR #37 |
| 15/11/2026 | `53e45ac` | Peticiones sin credenciales (`SIN_CREDENCIALES`). | PR #37 |
| 15/11/2026 | `abb35b7` | Puerto y adaptadores de la radicación pública NDA. | PR #37 |
| 15/11/2026 | `f21ee3a` | Queja anónima pública y acceso desde el formulario general. | PR #37 |
| 15/11/2026 | `13d4ab7` | Bitácora de la Entrega 3. | PR #37 |
| 15/11/2026 | `e43b423` | Línea Alma como desplegable en la barra horizontal. | PR #38 |
| 15/11/2026 | `ec32ea7` | `puedeVerUad()` sin cerrar la sesión al pintar el menú. | PR #38 |
| 15/11/2026 | `c956461` | Espaciado del menú de perfil. | PR #38 |
| 19/11/2026 | `ff6c49e` | Calendario en los campos de fecha de UAD. | PR #40 |
| 19/11/2026 | `6fd8903` | Respuesta del reportante visible en la evaluación. | PR #40 |
| 19/11/2026 | `e7bcca5` | Estado real del backend UAD y decisiones D-UAD-16, 31 y 32. | PR #40 |
| 20/11/2026 | `1972a10` | Pantalla «Mis reportes» con respuesta a la solicitud. | PR #40 |
| 20/11/2026 | `e536478` | Documentación de «Mis reportes». | PR #40 |
| 24/11/2026 | `cee8afa` | Acceso «Reportar VBG de forma anónima» oculto. | PR #43 |
| 24/11/2026 | `ea2c94a` | Botón «Iniciar reporte seguro» oculto. | PR #44 |
| 24/11/2026 | `47b9b59` | Aviso de privacidad sin mención al reporte anónimo. | PR #44 |
| 24/11/2026 | `0993b01` | Emblema vectorial de Casilda. | PR #46 |
| 24/11/2026 | `7a4fb47` | Reseña de Casilda Cundumí Dembelé, correo y nota legal. | PR #47 |
| 30/11/2026 | `ee84364` | Recontactos ajustados al contrato real del backend. | PR #49 |
| 30/11/2026 | `5b1ecb5` | `RECONTACTO_PENDIENTE`, expediente sin backend y tope de 2000. | PR #49 |
| 30/11/2026 | `1318483` | Catálogo simulado de vínculos con los 15 códigos del backend. | PR #49 |
| 30/11/2026 | `38515f1` | Calendario en Mi agenda y fechas en hora local. | PR #49 |
| 30/11/2026 | `7a07031` | Estado front/back al 30 de noviembre. | PR #49 |
| 30/11/2026 | `e0e3195` | Fechas y horas por selección en Línea Alma y UAD. | PR #49 |

### Merges de sus propios PR

| Fecha | Commit | Actividad |
|---|---|---|
| 06/11/2026 | `a24afd3` | Merge del PR #33. |
| 09/11/2026 | `9b81cdb` | Merge del PR #34. |
| 11/11/2026 | `26e2b27` | Merge del PR #35. |
| 15/11/2026 | `c749cdd` | Merge del PR #37. |
| 15/11/2026 | `11c4a26` | Merge del PR #38. |
| 20/11/2026 | `f249d28` | Merge del PR #40. |
| 24/11/2026 | `be2d809` | Merge del PR #43. |
| 24/11/2026 | `9bfaeed` | Merge del PR #44. |
| 24/11/2026 | `b5a8ab0` | Merge del PR #46 (incluye commits de otro integrante). |
| 24/11/2026 | `d76b5af` | Merge del PR #47. |
| 30/11/2026 | `9d49dea` | Merge del PR #49. |

---

## 7. Corrección de errores e incidencias

| Incidencia atendida | Solución aplicada | Evidencia |
|---|---|---|
| El reporte anónimo no se guardaba: el código se inventaba en el navegador. | Envío real a `POST /reportes`; el código lo da el servidor. | `0e072e3`, `62ccc2e` |
| El selector de campus guardaba el nombre y el backend espera el `id`. | Se guarda el `id`. | `62ccc2e` |
| El front solo enviaba una parte del contrato v2 del reporte. | Víctima, contacto, presunto agresor y evidencias. | `870da75`, `cd82f81` |
| Los roles UAD se confundían con COORDINADOR y PROFESIONAL. | Normalización del rol corregida, con pruebas. | `9eb8e69` |
| La queja anónima podía viajar con el token de quien tuviera sesión abierta. | `SIN_CREDENCIALES` en el interceptor. | `53e45ac` |
| `puedeVerUad()` cerraba la sesión mientras se pintaba el menú. | Consulta del rol sin efectos sobre la sesión. | `ec32ea7` |
| La documentación de UAD decía que el backend no tenía nada del módulo. | Documentación y estados del OpenAPI actualizados. | `e7bcca5` |
| El distintivo de Casilda era un PNG incrustado y el favicon no se veía en pestañas claras. | Emblema vectorial oficial y favicon con fondo. | `0993b01` |
| Un correo de contacto estaba quemado en dos componentes. | `environment.correoContacto`. | `7a4fb47` |
| Recontactos leía un campo que el backend no envía (`casoActivo`). | Lectura de `casosDisponibles[]` y de quién tomó la novedad. | `ee84364` |
| El primer contacto aceptaba más texto del que guarda el servidor. | Tope de 2000 caracteres. | `5b1ecb5` |
| El rango y la marca «Hoy» de Mi agenda se calculaban en UTC. | Fechas en hora local. | `38515f1` |
| Las fechas y horas se podían digitar, con riesgo de formato inválido. | Selección por calendario y lista de horas. | `ff6c49e`, `e0e3195` |

---

## 8. Validación técnica al cierre

Las siguientes cifras corresponden a la **suite completa del repositorio**, ejecutada el 30/11/2026 sobre `main` (`9d49dea`). No significan que todas las pruebas del proyecto hayan sido escritas por Jonathan.

| Control | Resultado del 30/11/2026 |
|---|---|
| Pruebas unitarias | 880/880 aprobadas. |
| Cobertura | 68,15 % líneas; 67,01 % declaraciones; 60,25 % funciones; 56,51 % ramas. |
| Build productivo | Exitoso; 1,16 MB bruto y 264,99 kB estimados de transferencia inicial. |
| ESLint | 0 errores y 280 advertencias (tope del proyecto: 299). |
| Accesibilidad estática | Control aprobado, sin deuda P0; pendientes no bloqueantes en el informe de pruebas. |
| Dependencias productivas | 0 vulnerabilidades reportadas. |

Jonathan creó **34 archivos de prueba** y modificó **9**, con **323 casos de prueba nuevos** en reporte de caso, Línea Alma Psicología, UAD, autenticación, navegación y entornos.

---

## 9. Estado y pendientes

- Los 11 PR reportados quedaron integrados en `main` y publicados en Vercel.
- **Línea Alma Psicología:** nada se ha probado contra QA. El equipo debe resolver las tres preguntas de recontactos (caso cerrado, estado final de la contención puntual y toma desde Recontactos). Backend debe crear la agenda y `/alma/casos/*`, y cargar el texto de consentimiento.
- **Roles de Psicología:** hoy solo ADMIN; falta decidir a quién más se habilita.
- **UAD:** falta que Backend despliegue y asigne los roles `UAD_EQUIPO_3` y `UAD_EQUIPO_4` a usuarios reales. Después se prueba el front con el adaptador HTTP. El equipo jurídico debe validar las decisiones D-UAD.
- **Reporte de caso:** P-REP-01 a 05 en manos de Backend, y prueba de punta a punta con evidencias en QA.
- **Seguimiento de trámite:** no existe el endpoint de consulta por código; hay contrato propuesto.
- **Pruebas:** las páginas y componentes de Psicología no tienen pruebas de componente; el detalle está en el informe de pruebas.
- **Dos inconsistencias por resolver:** `package.json` exige Node 24.18.0 y los controles se ejecutaron con Node 20.19.1; y la documentación describe la configuración de demostración como vista previa, pero es la que sirve el dominio de producción de Vercel.
- Los textos para la persona usuaria en «Mis reportes» y los catálogos provisionales de Psicología están pendientes de validación.
- Las actas de reuniones, demostraciones y validaciones con usuarios no se incluyen como ejecutadas sin su soporte documental.

---

## 10. Conclusión

Durante noviembre de 2026, Jonathan conectó el reporte de caso al backend con su contrato completo, construyó el submódulo Psicología de Línea Alma y el módulo UAD en tres entregas con el contrato escrito primero, y dejó una configuración de demostración que permite mostrar los módulos sin backend sin mezclar datos simulados con los reales. Además, ajustó la portada y la marca, llevó las fechas y horas a selección, revisó e integró los PR del equipo y publicó `main` en Vercel. El trabajo quedó respaldado por 48 commits identificables, 323 casos de prueba nuevos y la ejecución satisfactoria de los controles técnicos del repositorio. El principal pendiente es probar Psicología y UAD contra el backend real.
