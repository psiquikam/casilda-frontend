# INFORME DE DOCUMENTACIÓN TÉCNICA FRONT-END

**Proyecto:** Sistema CASILDA  
**Responsable de las actividades documentadas:** **Jonathan Cardona Calderón** (`jcardonamde`)  
**Período:** **1 al 30 de noviembre de 2026**  
**Repositorio:** `psiquikam/casilda-frontend`  
**Stack verificado:** Angular 21.2.25, Angular Material 21.2.14, TypeScript 5.9.3, RxJS 7.8.2 y Node.js 20.19.1  

---

## 1. Objetivo y alcance

Este informe documenta los cambios técnicos realizados por Jonathan durante noviembre de 2026 en los PR #33, #34, #35, #37, #38, #40, #43, #44, #46, #47 y #49. Incluye componentes, servicios, reglas, contratos, configuración de entornos, pruebas y procedimientos de verificación.

También documenta la configuración de demostración que se publica en Vercel. Las funcionalidades de otros integrantes que Jonathan revisó o integró (APH de Línea Alma, Seguridad a Personas y Bienes y equipo de atención) no se presentan como autoría suya.

---

## 2. Arquitectura intervenida

Los cambios conservaron la arquitectura del proyecto: componentes standalone, señales, formularios reactivos tipados, rutas con carga diferida y tokens de diseño. Las reglas de negocio quedaron como funciones puras, separadas de las vistas, para probarlas sin Angular.

Los dos módulos nuevos del mes resuelven el mismo problema, trabajar sin backend, de dos maneras:

| Módulo | Cómo se simula | Cómo se cambia a real |
|---|---|---|
| Línea Alma | Un interceptor HTTP responde las rutas `{apiBaseUrl}/alma/...` con un servidor simulado en memoria. | Interruptor por grupo de endpoints en `environment.lineaAlma.mocks`. |
| UAD | Las páginas dependen de un puerto; hay un adaptador HTTP y uno simulado. | `environment.uad.adaptador` (`'mock'` o `'http'`). |

```text
src/app/
├── linea-alma/
│   ├── psicologia/                    (nuevo) Submódulo Psicología
│   │   ├── pages/                     bandeja-psicologia · novedad · caso · agenda · recontactos
│   │   ├── components/                intentos-contacto · primer-contacto · seguimientos · cierre-caso-dialog
│   │   ├── dominio/                   protocolo-intentos.ts · seguimientos.ts (reglas puras)
│   │   ├── services/                  bandeja · novedades · casos · recontactos · notificaciones
│   │   └── psicologia-habilitacion.ts Despliegue controlado (hoy solo ADMIN)
│   ├── shared/
│   │   ├── types/                     alma.types.ts · alma-psicologia-dto.ts
│   │   ├── catalogos/                 CatalogosAlmaService
│   │   ├── sla/                       sla.ts · RelojServidorService
│   │   ├── borrador/                  (nuevo) BorradorLocal
│   │   ├── concurrencia/              (nuevo) BloqueoOptimista
│   │   └── components/                sla-badge · alerta-gestion-simultanea · selector-fecha (nuevos)
│   └── mocks/                         psicologia.handlers.ts · psicologia-mock-seed.ts (nuevos)
├── uad/                               (nuevo) Módulo UAD Equipos 3 y 4
│   ├── contratos/                     Puertos y tipos espejo del OpenAPI
│   ├── dominio/                       competencia · decision-evaluacion · catalogo-actuaciones · etiquetas
│   │                                  radicacion-nda · mis-reportes
│   ├── infraestructura/               Adaptadores HTTP, adaptadores simulados y uad-error.ts
│   ├── servicios/uad.facade.ts        Lo único que inyectan las páginas
│   ├── paginas/                       bandeja-noticias · evaluacion-noticia · bandeja-casos · gestionar-caso
│   │                                  queja-anonima · mis-reportes · mi-reporte
│   └── uad.providers.ts               provideUadApi · provideUadRadicacion · provideUadMisReportes
├── components/
│   ├── formulario-anonimo/            Reporte de caso conectado al backend
│   ├── quien-era-casilda-dialog/      (nuevo) Reseña en la portada
│   └── casilda-home/ · public-header/ · layout/   Portada, navegación y marca
├── services/
│   ├── reporte-caso.service.ts        (nuevo) POST /reportes, contrato v2
│   ├── auth.service.ts                Roles UAD
│   └── auth.interceptor.ts            SIN_CREDENCIALES
└── environments/environment.demo.ts   (nuevo) Configuración de demostración
```

---

## 3. Reporte de caso (PR #33 y #35)

Contrato: `docs/contratos/contrato-reportar-caso.md` (§0, contrato v2).

### `ReporteCasoService`

| Pieza | Responsabilidad |
|---|---|
| `crear(dto, evidencias)` | Envía JSON cuando no hay archivos y `multipart/form-data` (parte `evidencias`) cuando los hay. |
| `construirReporteCasoRequest()` | Mapeo puro del formulario al DTO: víctima solo si se eligió darla, campos del lugar contrario en `null` y fecha en `YYYY-MM-DD`. Los vacíos van en `null` porque el servidor valida patrones sobre cadenas presentes. |
| `validarEvidencias()` | Límites del servidor en el cliente: 5 archivos, 10 MB cada uno, 25 MB en total; PDF, JPG, PNG, MP4, MOV y 3GP. |
| `esOpcionOtro()` · `esVinculoComunidadUdea()` | Reglas compartidas con el servidor: «¿Cuál?» solo si el vínculo se llama «Otro»; la pregunta de UAD solo para la comunidad universitaria. |
| `interpretarErrorReporte()` | Traduce 400 con `validationErrors`, 401, 429 y fallo de red a un mensaje general y a mensajes por campo. |

### Comportamiento del formulario

- El diálogo de éxito solo se abre con `201` y muestra el código CAS del servidor. Antes, el código se generaba con `Math.random()` y no se hacía ninguna petición.
- El botón de envío queda deshabilitado mientras se espera. Tras el envío, los formularios se deshabilitan, los pasos dejan de ser editables y se borra el borrador local.
- Los `validationErrors`, también los anidados (`victima.cargoId`, `presuntoAgresor.*`, `contacto`), se marcan en su control y llevan al paso afectado.
- Género, cargo y vínculos consumen los catálogos `identidades-genero`, `cargos`, `vinculos-udea` y `vinculos-agresor-victima`, y guardan el `id`.

### Hallazgos para Backend

| Código | Hallazgo |
|---|---|
| P-REP-01 | `vinculos-udea` y `vinculos-agresor-victima` responden `403` sin sesión en QA; el canal anónimo ve esos selectores vacíos. |
| P-REP-02 | `victima.cargoId` apunta a la tabla de cargos profesionales, no al vínculo con la Universidad. |
| P-REP-03 | «Otro» no existe en `vinculos-udea`, así que `otroVinculoUniversidad` nunca es válido. |
| P-REP-04 | No hay consulta por código para «Seguimiento de trámite». Contrato propuesto: `docs/contratos/contrato-consultar-reporte.md`. |

El detalle, incluido P-REP-05, está en el §0.5 del contrato.

---

## 4. Línea Alma: submódulo Psicología (PR #34 y #49)

Contratos: `docs/contratos/linea-alma/contrato-psicologia-bandeja-novedades.md` y `contrato-psicologia-casos-seguimientos-recontactos.md` (decisiones D-PSI-01 a 19). Foto técnica vigente: `estado-actual-front-back-2026-11-30.md`.

### Piezas compartidas

| Pieza | Ubicación | Comportamiento |
|---|---|---|
| Tipos y DTO | `shared/types/` | Único lugar de estados de atención y de caso, prioridad, protocolo de intentos, seguimientos, decisiones de recontacto y formateadores `ALMA-` y `CAS-`. |
| `CatalogosAlmaService` | `shared/catalogos/` | `GET /catalogos/{nombre}` con caché por sesión. |
| `SlaBadgeComponent` · `sla.ts` · `RelojServidorService` | `shared/sla/` | Semáforo con ícono y texto. El reloj se ancla a la hora del servidor y avanza con el tiempo transcurrido local, para no depender del reloj del equipo. Umbrales por defecto de 50 % y 20 %. |
| `BorradorLocal` | `shared/borrador/` | «Guardar progreso» en `sessionStorage` con prefijo `casilda_`, que la Salida rápida borra. |
| `BloqueoOptimista` | `shared/concurrencia/` | Envía `version` en cada acción. Ante un `409` avisa, recarga y deja relanzar; nunca reintenta solo. |
| `SelectorFechaComponent` · `fecha-hora.ts` | `shared/components/selector-fecha/` | Control de formulario para fecha, o fecha y hora, por selección. Detalle en la sección 7. |

### Rutas

| Ruta | Protección |
|---|---|
| `/linea-alma/psicologia/bandeja`, `novedades/:idAtencion`, `casos/:numeroCaso`, `agenda` y `recontactos` | `roleGuard` y `psicologiaHabilitadaGuard`. |

`ROLES_HABILITADOS_PSICOLOGIA` contiene hoy solo `ADMIN`. El menú, el catálogo de navegación y el guard leen la misma lista: para abrir el submódulo a otro rol basta añadirlo ahí.

### Reglas puras

| Regla | Archivo | Comportamiento |
|---|---|---|
| Protocolo de intentos | `dominio/protocolo-intentos.ts` | Hasta 9 intentos; justificación obligatoria desde el cuarto; advertencias de día y horario; cierre automático por «No contacto». |
| Seguimientos | `dominio/seguimientos.ts` | Contador de controles que avisa pero no bloquea; fecha futura; conversión entre fecha local e ISO; `aFechaDia()` y `diaLocal()` para no calcular rangos en UTC. |

### Servidor simulado

`psicologia.handlers.ts` trabaja sobre el mismo almacén que APH: lo que APH deriva aparece en la bandeja de Psicología, y el primer contacto y el cierre cambian el estado que APH consulta por documento. Los grupos `bandejaPsicologia`, `novedades`, `casos`, `agenda` y `recontactos` se encienden por separado.

Desde el PR #49 el simulador replica las reglas del servidor real en recontactos: casos cerrados elegibles, toma obligatoria, lista cerrada de campos, `estadoAtencion`, `reabrirCaso` y `GET .../resolucion`.

### Ajuste al contrato real (PR #49)

| Antes | Ahora |
|---|---|
| Recontactos leía `casoActivo`. | Lee `casosDisponibles[]`, que puede traer casos cerrados. Con varios casos, vincular y contención quedan deshabilitadas. |
| Cualquiera podía confirmar la decisión. | Se muestra quién tomó la novedad (`tomadaPorMi`, `tomadaPor`) y solo confirma quien la tiene. |
| Los errores del servidor salían con un mensaje genérico. | Mensajes propios para `NOVEDAD_NO_TOMADA`, `NOVEDAD_CERRADA`, `NOVEDAD_NO_ENCONTRADA` y los `400` de `estadoAtencion` y `reabrirCaso`. |
| La novedad no mostraba la decisión ya tomada. | Bloque «Decisión del recontacto». `resolucionDe()` recuerda la respuesta por sesión, también cuando no existe, para preguntar una sola vez. |
| Valoración y acuerdos sin tope. | 2000 caracteres, el tope del servidor. |
| `422 RECONTACTO_PENDIENTE` perdía lo escrito. | Guarda el borrador y ofrece ir a Recontactos. |

Consecuencia conocida: la contención puntual y vincular a un caso cerrado responden `400` porque el front no envía `estadoAtencion` ni `reabrirCaso` hasta que el equipo decida.

---

## 5. Módulo UAD Equipos 3 y 4 (PR #37 y #40)

Fuente de verdad: `docs/contratos/uad/openapi-uad.yaml`. Cada operación lleva su `x-estado`.

### Puertos y adaptadores

| Puerto | Proveedor | Dónde se provee | Uso |
|---|---|---|---|
| `UadApiPort` | `provideUadApi()` | Rutas `/uad` | Bandejas, evaluación y casos. |
| `UadRadicacionPort` | `provideUadRadicacion()` | `/uad/queja-anonima` | Radicación pública, separada del puerto principal. |
| `UadMisReportesPort` | `provideUadMisReportes()` | `/mis-reportes` | Reportes de quien radicó. El dueño lo filtra el servidor. |

Los proveedores se registran en las rutas, no en la raíz. Las páginas solo inyectan `UadFacade`. `interpretarErrorUad()` traduce el `ErrorResponse` del backend a un `ErrorUad` con el mismo formato en el adaptador simulado y en el HTTP.

### Rutas

| Ruta | Protección |
|---|---|
| `/uad/noticias`, `/uad/noticias/:noticiaId`, `/uad/casos`, `/uad/casos/:casoUadId` | `roleGuard` con `ROLES_UAD`. |
| `/uad/queja-anonima` | Pública, fuera de `roleGuard`; bandera `uadQuejaAnonima`. |
| `/mis-reportes`, `/mis-reportes/:codigo` | `roleGuard` (USUARIO); bandera `uadMisReportes`. |

### Reglas de dominio

| Archivo | Regla |
|---|---|
| `competencia.ts` | Reparto entre Equipo 3 y Equipo 4. |
| `decision-evaluacion.ts` | Las cuatro decisiones de la evaluación preliminar; `fechaContrato()` e `inicioDelDia()` como puente entre el calendario (`Date`) y las fechas `YYYY-MM-DD` del contrato. |
| `catalogo-actuaciones.ts` | Catálogo de actuaciones por fase y equipo. Ordinarias y permanentes van en operaciones distintas (D-UAD-20). |
| `radicacion-nda.ts` | Validación de la queja anónima. |
| `mis-reportes.ts` | Textos y reglas para la persona usuaria. Los de `uad-error.ts` hablan de «bandeja» y «equipo» y no se usan con ella. |
| `etiquetas.ts` | Único lugar de etiquetas de los enums UAD. |

### Autenticación

| Cambio | Motivo |
|---|---|
| Roles `UAD_COORDINACION`, `UAD_EQUIPO_3` y `UAD_EQUIPO_4` (`ROLES_UAD`) y `puedeVerUad()` | `UAD_COORDINACION` devolvía `COORDINADOR` porque contiene «COORD», y «Profesional Equipo 3» devolvía `PROFESIONAL`. |
| `SIN_CREDENCIALES` (`HttpContextToken`) en `authInterceptor` | La petición marcada sale sin `Authorization` y un `401` no cierra la sesión. Lo usa la queja anónima. El servidor igual debe ignorar tokens en esa ruta. |

### Queja anónima

No pide identidad ni contacto, no precarga la sesión, usa `autocomplete="off"`, no guarda nada en el navegador y no promete anonimato técnico absoluto. Muestra solo el consecutivo NDA que entrega el servidor.

### «Mis reportes»

Un reporte ajeno y uno inexistente se ven igual: no encontrado. Se puede responder a la solicitud de información aunque el plazo haya vencido. La respuesta es solo texto y pide confirmación, porque no se puede editar después. En el adaptador simulado, lo que la UAD solicita en la evaluación aparece en «Mis reportes» y la respuesta vuelve a la evaluación, porque ambos comparten `UadMockStore`.

---

## 6. Entornos y configuración de demostración

| Clave | Desarrollo | Producción | Demostración |
|---|---|---|---|
| `apiBaseUrl` | `/api-casilda` (proxy local) | Backend QA | Backend QA |
| `datosDemostracion` | `false` | `false` | `false` |
| `uad.adaptador` | `'mock'` | `'http'` | `'mock'` |
| `lineaAlma.mocks.*` | Encendidos | Apagados | Encendidos |
| `lineaAlma.extensiones` | `true` | `false` | `true` |
| `features.uadQuejaAnonima` | `true` | `false` | `true` |
| `features.uadMisReportes` | `true` | `false` | `true` |
| `features.reporteAnonimoPublico` | `false` | `false` | `false` |

`environment.demo.ts` hereda de `environment.prod.ts` y solo cambia los módulos sin backend. Los grupos simulados se generan desde las claves de producción, así que un grupo nuevo no puede quedar fuera. Se compila con `npm run build:demo` (`--configuration production,demo`). `environments.spec.ts` impide que producción simule.

El 30/11/2026 se comprobó que el archivo principal publicado en `https://browser-rho-two.vercel.app` (`main-YVCWSNQL.js`) coincide con el de `npm run build:demo` sobre `9d49dea`. El build de producción genera otro (`main-J5M3GCFH.js`). El dominio de producción de Vercel sirve, entonces, la configuración de demostración. `CLAUDE.md` la describe como vista previa: conviene alinear el texto o el procedimiento.

`features.reporteAnonimoPublico` oculta «Reportar VBG de forma anónima» y «Iniciar reporte seguro». La ruta `/formulario-anonimo` sigue activa.

---

## 7. Fechas y horas por selección (PR #40 y #49)

| Módulo | Antes | Ahora |
|---|---|---|
| UAD (4 campos) | `type="date"` | `matDatepicker` de solo selección. |
| Línea Alma (5 campos) | `type="date"` y `type="datetime-local"` | `SelectorFechaComponent`: calendario y lista de horas cada 5 minutos. |
| Mi agenda (2 campos) | `type="date"` | `matDatepicker` de solo selección. |

- El valor de cada control es el mismo texto de antes (`YYYY-MM-DD` o `YYYY-MM-DDTHH:mm`). No hay cambio de contrato.
- «Ahora» se propone redondeado hacia abajo (10:37 queda 10:35) para que no caiga en el futuro.
- Una hora ya guardada que no cae en el paso de 5 minutos se conserva y se muestra tal cual.
- No se usó `mat-timepicker`: `CustomDateAdapter` no maneja horas y cambiarlo afecta a toda la aplicación.

---

## 8. Portada, navegación y marca (PR #38, #43, #44, #46 y #47)

| Cambio | Detalle técnico |
|---|---|
| Emblema de Casilda | `assets/casilda-emblema-blanco.svg` es el ícono `logo-custom`; `casilda-emblema-morado.svg` es `IMAGEN_RESPALDO` de las tarjetas. Tamaños: encabezado 40 a 48 px, login 72 px y tarjeta 64 px. |
| Favicon | Isotipo blanco sobre recuadro morado, con el trazo reforzado solo ahí. |
| Reseña | `QuienEraCasildaDialogComponent` sobre `MatDialog`. |
| Correo de contacto | `environment.correoContacto`, usado en el pie público y en la recuperación de contraseña. |
| Barra horizontal | Línea Alma como desplegable. |
| `puedeVerUad()` | Ya no cierra la sesión durante el render del menú. |

Por confirmar con producto: la reseña nombra el sistema «Sistema de Información y Vigilancia en Salud Pública…» y el encabezado y el login dicen «Sistema de vigilancia en salud pública…».

---

## 9. Trazabilidad técnica

| Commit | Alcance técnico |
|---|---|
| `0e072e3` · `62ccc2e` · `c775e08` | `ReporteCasoService`, envío del reporte anónimo y registro en `CLAUDE.md`. |
| `482c973` | Tipos, DTO y `CatalogosAlmaService`. |
| `6038c51` | `sla.ts`, `RelojServidorService` y `SlaBadgeComponent`. |
| `dae971f` | `BorradorLocal` y `BloqueoOptimista`. |
| `4bc94df` | `AlertaGestionSimultaneaComponent`. |
| `8595d2a` | `psicologia.handlers.ts`, seed e interruptores por grupo. |
| `13a3a85` | Bandeja, novedad, intentos y primer contacto; reglas de `dominio/`. |
| `bd72ad8` | Expediente, seguimientos, cierre, agenda, recontactos y `psicologia-habilitacion.ts`. |
| `5d21d71` | Contratos de Psicología (D-PSI-01 a 19). |
| `870da75` · `cd82f81` · `581a8b1` | Contrato v2, evidencias multipart, catálogos del servidor y P-REP-01 a 05. |
| `ac08fc5` | `openapi-uad.yaml`, auditoría, matriz y decisiones. |
| `9eb8e69` | Roles UAD en `AuthService`. |
| `5d042b6` | Puerto, adaptadores, fachada, bandejas y evaluación (Entrega 1). |
| `c3ee25e` · `d9c5b43` | `environment.demo.ts`, `build:demo` y `environments.spec.ts`. |
| `006e27a` · `ca6e6e3` · `930581c` | Contrato, reglas y páginas de casos (Entrega 2). |
| `c079ba7` · `53e45ac` · `abb35b7` · `f21ee3a` | Contrato de la Entrega 3, `SIN_CREDENCIALES`, `UadRadicacionPort` y queja anónima. |
| `4d95521` · `b7e1202` · `13d4ab7` | Bitácora de las tres entregas en `CLAUDE.md`. |
| `e43b423` · `ec32ea7` · `c956461` | Barra horizontal, `puedeVerUad()` y menú de perfil. |
| `ff6c49e` · `6fd8903` | Calendario en UAD y respuesta del reportante en la evaluación. |
| `e7bcca5` · `e536478` | Estado real del backend UAD y documentación de «Mis reportes». |
| `1972a10` | `UadMisReportesPort`, adaptadores y páginas de «Mis reportes». |
| `cee8afa` · `ea2c94a` · `47b9b59` | Bandera `reporteAnonimoPublico` en navegación, portada y aviso de privacidad. |
| `0993b01` | Emblema vectorial y favicon. |
| `7a4fb47` | Reseña, `correoContacto` y nota legal. |
| `ee84364` · `5b1ecb5` · `1318483` | Recontactos y primer contacto al contrato real; catálogo simulado de vínculos. |
| `38515f1` | Mi agenda con calendario y fechas en hora local. |
| `7a07031` | Estado front/back y documento de brecha. |
| `e0e3195` | `SelectorFechaComponent` y calendarios de solo selección. |

---

## 10. Resultado de verificación

Resultados de `main` (`9d49dea`) al 30 de noviembre:

| Control | Resultado |
|---|---|
| Suite completa | 880/880 pruebas aprobadas. |
| Build | Exitoso; 1,16 MB bruto y 264,99 kB estimados. |
| ESLint | 0 errores y 280 advertencias. |
| Accesibilidad P0 | 0 hallazgos bloqueantes. |
| Auditoría de producción | 0 vulnerabilidades. |

Estas cifras validan el estado del repositorio completo; no se atribuye a Jonathan la autoría de la totalidad de la suite.

---

## 11. Pendientes

1. Probar Línea Alma Psicología contra QA. Hoy nada se ha probado contra el servidor.
2. Resolver con el equipo las tres preguntas de recontactos; de ellas dependen `reabrirCaso`, `estadoAtencion` y elegir entre varios casos.
3. Backend: agenda, `/alma/casos/*`, `motivos-cierre-psicologia`, `PATCH .../novedades/{id}/persona` y texto de consentimiento.
4. Decidir qué roles se habilitan en Psicología además de ADMIN.
5. UAD: despliegue del backend, asignación de roles a usuarios reales y prueba con `uad.adaptador: 'http'`. Con el servidor real, ADMIN no ve bandejas (D-UAD-03).
6. Validar con el equipo jurídico las decisiones D-UAD y los textos de «Mis reportes» (D-UAD-32).
7. Reporte de caso: P-REP-01 a 05 y prueba de punta a punta con evidencias.
8. Alinear la versión de Node: `package.json` exige 24.18.0 y los controles corrieron con 20.19.1.
9. Aclarar en `CLAUDE.md` que el dominio de producción de Vercel sirve la configuración de demostración.
10. Llevar los formularios de Psicología (intentos, seguimientos y cierre) al estilo de etiqueta arriba que ya usa el resto de Línea Alma.

---

## 12. Conclusión

La documentación técnica de noviembre acredita el trabajo directo de Jonathan en el reporte de caso, el submódulo Psicología de Línea Alma, el módulo UAD, la configuración de demostración, los ajustes de portada y marca, y las fechas por selección. Los dos módulos nuevos se construyeron con el contrato escrito primero y con una frontera clara entre lo simulado y lo real, de modo que pasar al backend es un cambio de configuración y no de código. Las reglas de negocio quedaron en funciones puras con pruebas y los contratos, versionados en `docs/contratos/`.
