# INFORME MENSUAL DE AVANCE DE DESARROLLO FRONT-END

**Proyecto:** Sistema CASILDA — Capa Web de Vigilancia en Salud Pública para el Abordaje de las Discriminaciones y Violencias Basadas en Género (VBG)  
**Entidad:** Universidad de Antioquia (UdeA) — Facultad Nacional de Salud Pública (FNSP)  
**Responsable del informe y de las actividades reportadas:** **Hinara Pastora Sánchez Mata**  
**Período:** **1 al 29 de noviembre de 2026**  
**Repositorio:** `psiquikam/casilda-frontend`  
**Rama de cierre:** `feature/07/020/casilda/seguridad-personas-y-bienes`  

---

## 1. Objeto del informe

Este documento consolida exclusivamente las actividades realizadas por **Hinara Pastora Sánchez Mata** entre el 1 y el 29 de noviembre de 2026. La fuente de trazabilidad es el historial Git atribuido a su usuario, los archivos modificados y las verificaciones técnicas ejecutadas sobre la rama de cierre.

No se atribuyen a Hinara funcionalidades desarrolladas exclusivamente por otros integrantes. Las integraciones de ramas se identifican como actividades de merge y no como autoría del desarrollo integrado.

---

## 2. Resumen ejecutivo

Durante noviembre, el trabajo se concentró en cinco frentes:

1. Ajustes de identidad y del flujo de reporte de casos.
2. Evaluación de avance de la Fase 2 y contratos para backend.
3. Submódulo APH de Línea Alma y su unificación con el flujo de primer respondiente.
4. Módulo de Seguridad a Personas y Bienes (SPyB).
5. Manuales de usuario de Línea Alma y SPyB.

La trazabilidad directa comprende **9 commits de desarrollo** y **4 integraciones de ramas**. Los commits de desarrollo suman **29.198 inserciones**, **1.367 eliminaciones** y **407 intervenciones de archivo** sobre 304 archivos distintos. De ese total, **21.409 inserciones y 1.051 eliminaciones** corresponden a código TypeScript, HTML y SCSS; el resto es documentación y otros archivos.

---

## 3. Actividades realizadas

### 3.1. Identidad y flujo de reporte de casos

- longitudes máximas según el tipo de documento;
- restricción para impedir tarjeta de identidad en personas mayores de edad;
- incorporación de fecha de nacimiento y ruta de activación en el reporte;
- homologación del paso «El caso» con la solicitud de acompañamiento;
- normalización de los textos visibles a mayúscula solo inicial;
- creación de las reglas compartidas de documento de identidad, con sus pruebas.

**Evidencia:** commit `d2740c3`, PR #30; 56 archivos, 936 inserciones y 351 eliminaciones.

### 3.2. Evaluación de avance y contrato del reporte de casos

- evaluación de avance de backend y front-end frente a la Fase 2, con plan de dos semanas (Markdown y PDF de 11 páginas);
- contrato de API para la creación de reportes de caso;
- incorporación al repositorio del documento de requisitos funcionales de Seguridad a Personas y Bienes;
- actualización del archivo de contexto del proyecto.

**Evidencia:** commit `ad968de`, PR #31; 5 archivos.

### 3.3. Línea Alma: submódulo APH

- rol `TECNICO_APH`, matriz de permisos y rutas protegidas;
- consulta por documento con alerta de seguimiento activo;
- registro de atención por pasos, triaje, consentimiento y derivación a Psicología;
- panel de rutas internas y externas;
- bandeja de remisiones con toma de caso y manejo de conflictos;
- cierre, contención posterior al cierre, detalle y trazabilidad de auditoría;
- cliente HTTP, manejo de errores y servidor simulado con interruptor por grupo de servicios;
- contratos para backend, plan de implementación y levantamiento de requerimientos.

**Evidencia:** commit `56c9a2f`, PR #32; 74 archivos, 8.055 inserciones.

### 3.4. Manual y contratos de Línea Alma

Primera versión del manual de usuario de APH, con capturas y PDF, y registro de los pendientes de backend.

**Evidencia:** commit `f75679e`, integrado mediante PR #39.

### 3.5. Seguridad a Personas y Bienes: diseño y contratos

- diseño técnico con modelo de datos, roles, endpoints y criterios de aceptación;
- plan de implementación del front-end por fases.

**Evidencia:** commit `e632547`, PR #39; 956 líneas de documentación.

### 3.6. Seguridad a Personas y Bienes: módulo

- bandeja del analista, ficha de actuación e indicadores;
- Central de monitoreo, con consulta de medidas de protección y registro de recepción;
- reporte de vigilancia y ejecución de órdenes mediante enlace seguro;
- ventanas de orden de acompañamiento, solicitud de cámaras, remisión, subsanación y vinculación a caso;
- roles `SPB_*`, rutas y menú lateral;
- validaciones compartidas (teléfono, documento, nombres, correo, fechas y campos condicionales);
- servidor simulado por interruptores;
- manual de usuario en Markdown, HTML y PDF, y herramientas para capturas y compilación.

**Evidencia:** commit `adf64d2`, PR #39; 83 archivos, 9.599 inserciones.

### 3.7. Línea Alma: unificación de APH y primer respondiente

- registro de nueva atención en cuatro pasos (solicitud, persona y hechos, triaje y remisiones), cada uno bloqueado hasta completar el anterior;
- solicitud directa e indirecta, nombres separados, celular obligatorio, evidencias y lugar de ocurrencia;
- novedades y cierre de remisiones;
- bloque «Datos de la persona» y ajustes de estilo en las pantallas de Psicología;
- rediseño de la ventana «Salir sin guardar» y retiro de «Primer respondiente» del menú;
- capa de compatibilidad con el contrato real del backend y bandera de extensiones por ambiente;
- manual reescrito con capturas numeradas y documentos de contraste con backend.

El submódulo de Psicología fue desarrollado inicialmente por otro integrante; aquí se reportan únicamente los ajustes de este commit.

**Evidencia:** commits `3c32f5c` (124 archivos, 4.026 inserciones y 914 eliminaciones) y `0ab424e` (PDF del manual), PR #42.

### 3.8. SPyB: registro de solicitud de acompañamiento

- pantalla `/seguridad/registro-solicitud` para analista, Central y Coordinación;
- canal virtual (correo o WhatsApp) y contacto opcional del remitente;
- radicación simulada en desarrollo y demostración;
- aviso de datos de demostración en las pantallas de SPyB;
- contrato para backend, manual y capturas actualizados.

**Evidencia:** commit `70f0e4c`, PR #45 (abierto al corte); 36 archivos, 3.323 inserciones.

---

## 4. Procedimientos CRUD y flujos intervenidos

| Módulo | Operaciones en el front-end | Estado de integración con backend |
|---|---|---|
| Reporte de casos | Create (captura y validación) | Ajustes sobre el formulario. |
| Línea Alma — atenciones APH | Create / Read / Update (cierre) | Servidor simulado en desarrollo; capa de compatibilidad con el contrato real, sin prueba de extremo a extremo. |
| Línea Alma — derivaciones y rutas | Create / Read / Update (novedades y cierre) | Novedades y cierre pendientes en backend. |
| Línea Alma — evidencias | Create / Delete | Pendiente en backend. |
| SPyB — actuaciones | Create / Read / Update | Servidor simulado. |
| SPyB — órdenes de acompañamiento | Create / Read / Update | Servidor simulado. |
| SPyB — solicitudes de cámaras | Create / Read | Servidor simulado. |
| SPyB — remisiones | Create / Read / Update | Servidor simulado. |
| SPyB — medidas e indicadores | Read | Servidor simulado. |
| SPyB — solicitud de acompañamiento | Create | Radicación simulada. |

Durante el período, las actividades propias fueron de front-end y documentación; no se reporta desarrollo de back-end.

---

## 5. Documentación, manuales y APIs

### 5.1. Manuales de usuario

| Manual | Extensión | Dirigido a | Contenido |
|---|---|---|---|
| [Línea Alma (APH y Psicología)](https://github.com/psiquikam/casilda-frontend/blob/main/docs/manual-usuario-linea-alma-aph.pdf) | 37 páginas, 28 capturas | Técnicos APH, profesionales de Psicología, Coordinación y Revisión | Roles, acceso, mapa del proceso, estados, registro de atención en cuatro pasos, remisiones, detalle y cierre, Psicología (intentos, primer contacto, expediente, agenda, recontactos), mensajes frecuentes, buenas prácticas y glosario. |
| [Seguridad a Personas y Bienes](https://github.com/psiquikam/casilda-frontend/blob/70f0e4c/docs/manual-usuario-seguridad-personas-y-bienes.pdf) | 25 páginas, 21 capturas | Vigilantes y supervisores, Central de monitoreo, analistas de riesgos, Coordinación y Equipo CASILDA | Roles, acceso, mapa del proceso, estados, bandeja del analista, Central de monitoreo, registro de solicitud, reporte de vigilancia, indicadores y ejecución de órdenes. |

Las capturas tienen marcadores numerados que indican dónde actuar y muestran datos ficticios de demostración. La versión del manual de SPyB enlazada incluye el registro de solicitud y corresponde al PR #45. El acta de validación de los manuales está pendiente.

### 5.2. Contratos y APIs

- contrato de creación de reportes de caso;
- contratos de Línea Alma APH, revisión de flujos y contraste con backend (pendientes BE-1 a BE-23);
- diseño técnico y contratos de SPyB, y contrato del registro de solicitud con canal virtual;
- levantamiento de requerimientos y planes de implementación.

---

## 6. Trazabilidad de commits propios

| Fecha | Commit | Actividad | Integración |
|---|---|---|---|
| 03/11/2026 | `d2740c3` | Identidad y flujo de reporte de casos. | PR #30 |
| 04/11/2026 | `ad968de` | Evaluación Fase 2, contrato de reporte y requisitos SPyB. | PR #31 |
| 06/11/2026 | `56c9a2f` | Submódulo APH de Línea Alma. | PR #32 |
| 13/11/2026 | `f75679e` | Manual APH y contratos. | PR #39 |
| 13/11/2026 | `e632547` | Diseño técnico, contratos y plan de SPyB. | PR #39 |
| 19/11/2026 | `adf64d2` | Módulo SPyB y manual. | PR #39 |
| 23/11/2026 | `3c32f5c` | Unificación APH y primer respondiente. | PR #42 |
| 23/11/2026 | `0ab424e` | PDF del manual y compilador por módulo. | PR #42 |
| 24/11/2026 | `70f0e4c` | Registro de solicitud SPyB con canal virtual. | PR #45 (abierto) |

### Integraciones ejecutadas

| Fecha | Commit | Actividad |
|---|---|---|
| 03/11/2026 | `2e46d39` | Integración de `main` en la rama de correcciones del equipo de atención. |
| 06/11/2026 | `c31e873` | Integración de `main` en la rama de Línea Alma APH. |
| 19/11/2026 | `740be03` | Integración de `main` en la rama de SPyB. |
| 24/11/2026 | `bc7d4dc` | Integración de `main` en el registro de solicitud de SPyB. |

---

## 7. Corrección de errores e incidencias

| Incidencia atendida | Solución aplicada | Evidencia |
|---|---|---|
| Documento sin longitud según su tipo y tarjeta de identidad admitida en mayores de edad. | Reglas compartidas de documento de identidad. | `d2740c3` |
| Reporte sin fecha de nacimiento ni ruta de activación. | Incorporación de ambos campos. | `d2740c3` |
| Flujos de APH y primer respondiente duplicados. | Registro único en cuatro pasos. | `3c32f5c` |
| Datos enviados por el front-end que el backend rechazaba (nombres y campos nuevos). | Interceptor de compatibilidad y bandera de extensiones. | `3c32f5c` |
| Registro de solicitud sin forma de indicar el canal virtual en SPyB. | Pantalla propia con canal y contacto del remitente. | `70f0e4c` |

---

## 8. Validación técnica al cierre

Las siguientes cifras corresponden a la **suite completa del repositorio ejecutada el 29 de noviembre sobre la rama de cierre** (`main` más el registro de solicitud de SPyB). No significan que todas las pruebas del proyecto hayan sido escritas por Hinara.

| Control | Resultado |
|---|---|
| Pruebas unitarias | 796/796 aprobadas. |
| Cobertura | 64,86 % líneas; 63,92 % declaraciones; 57,12 % funciones; 49,63 % ramas. |
| Build productivo | Exitoso; 1,16 MB bruto y 264,57 kB estimados de transferencia inicial. |
| ESLint | 0 errores y 277 advertencias. |
| Accesibilidad estática | Control aprobado; pendientes descritos en el informe de pruebas. |
| Dependencias productivas | 0 vulnerabilidades reportadas. |

---

## 9. Evidencia visual (tomada de los manuales)

Pantallas con datos ficticios de demostración.

![Línea Alma: registro de atención, paso 1, solicitud directa](../manual-linea-alma/img/02-solicitud-directa.png)

*Línea Alma: registro de atención, paso 1, solicitud directa.*

![Línea Alma: registro de atención, paso 4, remisiones](../manual-linea-alma/img/09-remisiones.png)

*Línea Alma: registro de atención, paso 4, remisiones.*

![Línea Alma: pendientes de atención por psicología](../manual-linea-alma/img/14-bandeja-psicologia.png)

*Línea Alma: pendientes de atención por psicología.*

![SPyB: bandeja del analista](../manual-seguridad-personas-bienes/img/09-bandeja.png)

*SPyB: bandeja del analista.*

![SPyB: recepción de una situación en la Central de monitoreo](../manual-seguridad-personas-bienes/img/04-central-recepcion.png)

*SPyB: recepción de una situación en la Central de monitoreo.*

![SPyB: tablero de indicadores](../manual-seguridad-personas-bienes/img/23-indicadores.png)

*SPyB: tablero de indicadores.*

---

## 10. Estado y pendientes

- Ocho de los nueve commits estaban integrados en `main`; el registro de solicitud de SPyB permanecía en el PR #45.
- SPyB no tiene servicios de backend; funciona con datos simulados.
- Línea Alma requiere los cambios de backend BE-1 a BE-23 y pruebas de extremo a extremo.
- El registro de solicitud de SPyB requiere permisos de rol, campos de canal virtual y un endpoint de evidencias.
- Textos y catálogos provisionales pendientes de validación con el equipo.
- Las actas de reuniones, demostraciones, despliegues y validaciones con usuarios no se incluyen como ejecutadas sin su soporte documental.

---

## 11. Conclusión

Durante noviembre de 2026, Hinara implementó el módulo de Seguridad a Personas y Bienes y el submódulo APH de Línea Alma, unificó este último con el flujo de primer respondiente, ajustó el reporte de casos y produjo contratos técnicos y manuales de usuario. El trabajo quedó respaldado por commits identificables, pruebas y la ejecución de los controles técnicos del repositorio, con la integración con backend como principal pendiente.
