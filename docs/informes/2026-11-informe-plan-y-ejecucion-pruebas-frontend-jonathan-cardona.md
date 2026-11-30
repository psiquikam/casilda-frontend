# INFORME DE PLAN Y EJECUCIÓN DE PRUEBAS FRONT-END

**Proyecto:** Sistema CASILDA  
**Responsable de las actividades reportadas:** **Jonathan Cardona Calderón** (`jcardonamde`)  
**Período:** **1 al 30 de noviembre de 2026**  
**Fecha de ejecución consolidada:** 30 de noviembre de 2026  
**Entorno:** Angular 21.2.25, Karma 6.4.4, Jasmine 5.1.2, ChromeHeadless 158 y Node.js 20.19.1  
**Entorno de integración:** `https://browser-rho-two.vercel.app` (Vercel, configuración de demostración) contra el backend QA `https://casildaqa.duckdns.org/api-casilda`  

---

## 1. Objetivo y alcance

Este informe registra las pruebas que Jonathan creó o modificó en los PR #33, #34, #35, #37, #38, #40, #43, #44, #46, #47 y #49, la ejecución de los controles técnicos al cierre del período y las verificaciones hechas sobre el sitio publicado en Vercel.

La cifra de 880 pruebas corresponde a la suite completa del proyecto. Se usa como evidencia de regresión de los cambios de Jonathan, pero no implica que haya escrito la totalidad de la suite.

---

## 2. Plan de pruebas

| Nivel | Objetivo | Herramienta | Momento |
|---|---|---|---|
| Unitarias de reglas | Protocolo de intentos, seguimientos, SLA, fechas y horas, competencia UAD, decisiones de evaluación, catálogo de actuaciones y validación de evidencias, sin depender de Angular. | Jasmine | Cada commit. |
| Unitarias de servicios y adaptadores | Forma exacta de las peticiones HTTP (JSON o multipart, parámetros, cabeceras) y traducción de errores. | `HttpTestingController` | Cada commit. |
| Servidores simulados | Que el simulador de Psicología y el adaptador simulado de UAD apliquen las mismas reglas que el contrato. | Jasmine | Cada commit. |
| Unitarias de componentes y páginas | Renderizado por estado, formularios, confirmaciones y accesibilidad. | `TestBed` | Cada commit. |
| Entornos | Que producción no simule y que la demostración solo simule los módulos sin backend. | `environments.spec.ts` | Cada commit. |
| Controles del repositorio | Lint, accesibilidad estática, build y dependencias. | Scripts de `package.json` | Antes de cada grupo de commits y al cierre. |
| Verificación del despliegue | Qué configuración sirve el sitio y con qué encabezados. | Comparación de bundle y petición HTTP | Al cierre. |

Criterio transversal: como UAD y parte de Línea Alma no tienen backend desplegado, el simulador se prueba contra el contrato. Así, cuando llegue el servidor real, las diferencias aparecen en la capa de adaptadores y no en las pantallas.

---

## 3. Cambios de pruebas realizados por Jonathan

Durante noviembre, Jonathan intervino **43 archivos de pruebas**: creó 34 y modificó 9, con **323 casos de prueba nuevos**. En el mismo período reescribió o retiró 7 casos existentes. El conteo sale de las líneas `it(` agregadas y retiradas en sus commits.

### Reporte de caso (PR #33 y #35): 36 casos

| Archivo | Tipo | Casos nuevos |
|---|---|---:|
| `reporte-caso.service.spec.ts` | Nuevo | 24 |
| `formulario-anonimo.component.spec.ts` | Modificado | 12 |

### Línea Alma Psicología (PR #34 y #49): 119 casos

| Archivo | Tipo | Casos nuevos |
|---|---|---:|
| `psicologia.handlers.spec.ts` | Nuevo | 45 |
| `sla.spec.ts` | Nuevo | 8 |
| `protocolo-intentos.spec.ts` | Nuevo | 7 |
| `seguimientos.spec.ts` | Nuevo | 7 |
| `bloqueo-optimista.spec.ts` | Nuevo | 7 |
| `alma.types.spec.ts` | Nuevo | 7 |
| `fecha-hora.spec.ts` | Nuevo | 7 |
| `borrador-local.spec.ts` | Nuevo | 6 |
| `selector-fecha.component.spec.ts` | Nuevo | 6 |
| `catalogos-alma.service.spec.ts` | Nuevo | 4 |
| `sla-badge.component.spec.ts` | Nuevo | 4 |
| `recontactos-psicologia.service.spec.ts` | Nuevo | 4 |
| `reloj-servidor.service.spec.ts` | Nuevo | 3 |
| `psicologia-habilitacion.spec.ts` | Nuevo | 2 |
| `alerta-gestion-simultanea.component.spec.ts` | Nuevo | 2 |
| `alma-mock.interceptor.spec.ts` | Modificado | Ajuste a los nuevos grupos, sin casos nuevos. |

### Módulo UAD (PR #37 y #40): 145 casos

| Archivo | Tipo | Casos nuevos |
|---|---|---:|
| `uad-mock.adapter.spec.ts` | Nuevo | 40 |
| `uad-mis-reportes.adapters.spec.ts` | Nuevo | 13 |
| `catalogo-actuaciones.spec.ts` | Nuevo | 12 |
| `decision-evaluacion.spec.ts` | Nuevo | 11 |
| `gestionar-caso.page.spec.ts` | Nuevo | 11 |
| `uad-http.adapter.spec.ts` | Nuevo | 7 |
| `mi-reporte.page.spec.ts` | Nuevo | 7 |
| `evaluacion-noticia.page.spec.ts` | Nuevo | 6 |
| `queja-anonima.page.spec.ts` | Nuevo | 6 |
| `uad.providers.spec.ts` | Nuevo | 6 |
| `competencia.spec.ts` | Nuevo | 5 |
| `mis-reportes.page.spec.ts` | Nuevo | 5 |
| `bandeja-noticias.page.spec.ts` | Nuevo | 4 |
| `uad-radicacion.adapters.spec.ts` | Nuevo | 4 |
| `mis-reportes.spec.ts` | Nuevo | 3 |
| `radicacion-nda.spec.ts` | Nuevo | 3 |
| `bandeja-casos.page.spec.ts` | Nuevo | 2 |

### Autenticación, navegación, portada y entornos (PR #37, #38, #43, #44, #46 y #47): 23 casos

| Archivo | Tipo | Casos nuevos |
|---|---|---:|
| `environments.spec.ts` | Nuevo | 5 |
| `horizontal-nav.component.spec.ts` | Modificado | 5 |
| `auth.service.spec.ts` | Modificado | 4 |
| `auth.interceptor.spec.ts` | Modificado | 4 |
| `casilda-home.component.spec.ts` | Modificado | 4 |
| `public-header.component.spec.ts` | Modificado | 1 |
| `casilda-card.component.spec.ts` | Modificado | Ajuste a la nueva imagen de respaldo. |
| `contenido-home.service.spec.ts` | Modificado | Ajuste a la nueva imagen de respaldo. |

---

## 4. Casos y comportamientos verificados

| Área | Verificaciones relacionadas con el trabajo de Jonathan |
|---|---|
| Reporte de caso | Mapeo del formulario al contrato v2; víctima solo si se eligió darla; vacíos en `null`; JSON sin archivos y multipart con ellos; límites de evidencias por cantidad, peso y tipo; «¿Cuál?» solo con «Otro»; traducción de 400, 401, 429 y fallo de red. |
| Formulario anónimo | El diálogo de éxito solo se abre con `201`; el código es el del servidor; el formulario queda bloqueado tras el envío; los errores vuelven a su campo y paso. |
| Protocolo de intentos | Máximo de 9, justificación desde el cuarto, advertencias de día y horario, y cierre automático por «No contacto». |
| Seguimientos y agenda | Contador que avisa sin bloquear, fecha futura, conversión local a ISO y rangos calculados en hora local. |
| Semáforo SLA | Umbrales, reloj anclado al servidor e insignia con ícono y texto. |
| Borrador y concurrencia | El borrador vive en `sessionStorage` con prefijo `casilda_`; ante un `409` se avisa y se recarga, sin reintento automático. |
| Simulador de Psicología | Bandeja, tomar y liberar, intentos, primer contacto, expediente, seguimientos, cierre, agenda y recontactos con las reglas del servidor (toma obligatoria, casos cerrados elegibles, `RECONTACTO_PENDIENTE`). |
| Habilitación de Psicología | Solo los roles de `ROLES_HABILITADOS_PSICOLOGIA` ven y entran. |
| Selector de fecha y hora | Opciones cada 5 minutos, «ahora» redondeado hacia abajo, hora fuera de paso conservada y valor idéntico al de los campos nativos. |
| UAD, dominio | Reparto entre Equipo 3 y Equipo 4, las cuatro decisiones de evaluación, fechas del contrato y catálogo de actuaciones por fase y equipo. |
| UAD, adaptadores | Rutas y parámetros del adaptador HTTP; el adaptador simulado aplica las mismas reglas; errores con el mismo formato en ambos. |
| UAD, páginas | Bandejas, evaluación, «Gestionar caso» con confirmaciones y traslado a decisión, queja anónima sin datos de identidad y «Mis reportes» con respuesta y reporte ajeno como no encontrado. |
| Proveedores UAD | El adaptador se elige por configuración y los puertos se proveen en sus rutas. |
| Roles UAD | `UAD_COORDINACION` no se confunde con `COORDINADOR` ni «Profesional Equipo 3» con `PROFESIONAL`. |
| `SIN_CREDENCIALES` | La petición marcada sale sin `Authorization` y un `401` no cierra la sesión. |
| Entornos | Producción no simula; la demostración simula UAD y todos los grupos de Línea Alma. |
| Portada y navegación | Accesos al reporte anónimo ocultos con la bandera, reseña de Casilda, y Línea Alma como desplegable. |

---

## 5. Ejecución de pruebas unitarias

Comando, ejecutado sobre `main` (`9d49dea`):

```powershell
npm run test:ci
```

Resultado:

| Indicador del repositorio completo | Valor |
|---|---:|
| Pruebas ejecutadas | 880 |
| Pruebas aprobadas | 880 |
| Pruebas fallidas | 0 |
| Tasa de aprobación | 100 % |
| Cobertura de declaraciones | 67,01 % (6.646/9.917) |
| Cobertura de ramas | 56,51 % (3.102/5.489) |
| Cobertura de funciones | 60,25 % (1.610/2.672) |
| Cobertura de líneas | 68,15 % (6.041/8.863) |

Frente al cierre de octubre (370 pruebas y 51,69 % de líneas), la suite del repositorio creció en 510 pruebas y 16 puntos de cobertura de líneas. Ese crecimiento es del equipo completo; el aporte de Jonathan son los 323 casos de la sección 3.

### Cobertura de los módulos creados por Jonathan

| Módulo | Declaraciones | Ramas | Funciones | Líneas |
|---|---:|---:|---:|---:|
| `reporte-caso.service.ts` | 97,14 % | 89,65 % | 100 % | 98,91 % |
| `linea-alma/psicologia/dominio/` | 96,61 % | 84,84 % | 94,73 % | 97,82 % |
| `linea-alma/psicologia/services/` | 92,85 % | 100 % | 88,88 % | 90,9 % |
| `linea-alma/psicologia/` (habilitación) | 100 % | 100 % | 100 % | 100 % |
| `linea-alma/mocks/psicologia.handlers.ts` | 92,41 % | 79,13 % | 93,75 % | 96,22 % |
| `linea-alma/shared/sla/` | 98 % | 96 % | 100 % | 100 % |
| `linea-alma/shared/types/` | 100 % | 94,44 % | 100 % | 100 % |
| `linea-alma/shared/borrador/` | 96,66 % | 73,33 % | 100 % | 96,15 % |
| `linea-alma/shared/concurrencia/` | 90,24 % | 91,66 % | 78,94 % | 91,42 % |
| `linea-alma/shared/catalogos/` | 96 % | 70 % | 100 % | 93,75 % |
| `shared/components/selector-fecha/` | 97,05 % | 94,28 % | 91,3 % | 100 % |
| `shared/components/sla-badge/` | 100 % | 50 % | 100 % | 100 % |
| `shared/components/alerta-gestion-simultanea/` | 100 % | 100 % | 100 % | 100 % |
| `uad/dominio/` | 89,2 % | 81,98 % | 100 % | 90,42 % |
| `uad/infraestructura/` | 92,3 % | 82,92 % | 94,73 % | 94,36 % |
| `uad/infraestructura/mock/` | 96,75 % | 80,41 % | 100 % | 98,62 % |
| `uad/servicios/` | 86,2 % | 50 % | 82,6 % | 84,61 % |
| `uad/paginas/mi-reporte/` | 92,3 % | 82,14 % | 90,47 % | 92,98 % |
| `uad/paginas/mis-reportes/` | 90,47 % | 100 % | 83,33 % | 90 % |
| `uad/paginas/gestionar-caso/` | 70,68 % | 48,95 % | 66,66 % | 76,02 % |
| `uad/paginas/bandeja-casos/` | 74,28 % | 33,33 % | 57,14 % | 78,12 % |
| `uad/paginas/queja-anonima/` | 69,23 % | 33,33 % | 53,84 % | 71,18 % |
| `uad/paginas/bandeja-noticias/` | 64,7 % | 39,13 % | 57,89 % | 67,1 % |
| `uad/paginas/evaluacion-noticia/` | 62,01 % | 35,95 % | 47,27 % | 64,64 % |
| `uad/componentes/casos-asociados/` | 54,54 % | 0 % | 20 % | 60 % |
| `uad/` (proveedores y rutas) | 50 % | 77,77 % | 35,71 % | 58,33 % |
| `quien-era-casilda-dialog/` | 100 % | 100 % | 100 % | 100 % |

Las **páginas y componentes de Psicología** (`psicologia/pages/` y `psicologia/components/`) no aparecen en el reporte de cobertura porque ninguna prueba los carga. Sus reglas sí están cubiertas en `dominio/`, `services/` y el simulador, pero las pantallas no tienen pruebas propias.

### Cobertura de módulos existentes que Jonathan modificó

| Módulo | Declaraciones | Ramas | Funciones | Líneas |
|---|---:|---:|---:|---:|
| `formulario-anonimo/` | 84,72 % | 71,51 % | 89,47 % | 90,48 % |
| `casilda-home/` | 100 % | 100 % | 100 % | 100 % |
| `public-header/` | 100 % | 100 % | 100 % | 100 % |
| `layout/horizontal-nav/` | 71,42 % | 100 % | 54,54 % | 73,68 % |
| `auth.interceptor.ts` | 100 % | 87,5 % | 100 % | 100 % |
| `auth.service.ts` | 78,65 % | 64,65 % | 80,85 % | 77,77 % |

Las reglas puras y los servicios nuevos tienen cobertura de líneas de 90 % a 100 %. Las coberturas bajas, que se concentran en las páginas de UAD, se recogen como hallazgos en la sección 9.

---

## 6. Controles técnicos ejecutados

| Control | Comando | Resultado |
|---|---|---|
| Linteo | `npm run lint` | 0 errores y 280 advertencias (tope: 299). |
| Accesibilidad estática | `npm run a11y:audit` | Aprobado en modo estricto; 0 deuda P0. |
| Build productivo | `npm run build` | Exitoso; 1,16 MB bruto y 264,99 kB estimados. |
| Build de demostración | `npm run build:demo` | Exitoso. |
| Dependencias productivas | `npm run audit:prod` | 0 vulnerabilidades. |

Los controles se ejecutaron con Node.js 20.19.1. `package.json` declara Node 24.18.0 en `engines`: conviene repetirlos con esa versión o ajustar el campo.

---

## 7. Auditoría de accesibilidad

| Regla | Resultado del repositorio |
|---|---:|
| Botones de ícono sin nombre | 0 de 107 |
| Filtros sin etiqueta | 0 |
| `outline: none` sin reemplazo | 0 |
| Rutas sin título | 0 de 25 |
| Usos de la paleta heredada | 0 |
| `<mat-icon>` sin `aria-hidden` | 43, pendiente no P0 |
| `console.error` / `console.warn` | 1, pendiente no P0 |
| Fuentes menores a 14 px | 18, pendiente no P0 |
| Archivos SCSS con colores literales | 32 de 102, pendiente no P0 |

Estas cifras son del repositorio completo y este informe no las desglosa por autor. Frente a octubre subieron los pendientes no bloqueantes (fuentes menores a 14 px de 12 a 18 y un `console.error` que antes no existía), en un mes en que el repositorio pasó de 72 a 102 archivos SCSS.

---

## 8. Verificación del despliegue en Vercel

En noviembre se registraron 13 publicaciones de producción en el proyecto `casilda-preview`, entre el 06/11 y el 30/11. La lista con fechas está en el informe mensual de avance.

### Verificaciones del 30/11/2026 sobre la publicación de las 14:19

| Verificación | Resultado |
|---|---|
| El archivo principal publicado (`main-YVCWSNQL.js`) coincide con el de `npm run build:demo` sobre `9d49dea`. | Sí. El sitio sirve la versión de `main` con la configuración de demostración. |
| Encabezados `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options` y `Permissions-Policy`. | Presentes, con los valores de `vercel.json`. |
| Respuesta de la raíz del sitio. | `200`. |

### Lo que no se probó

| Caso | Estado |
|---|---|
| Línea Alma Psicología contra el backend QA. | Pendiente. En el sitio publicado funciona con datos simulados. |
| UAD con el adaptador HTTP. | Pendiente del despliegue del backend y de usuarios con roles UAD. |
| Reporte de caso con evidencias, anónimo y con cuenta `USUARIO`, de punta a punta en QA. | Pendiente. |
| Queja anónima y «Mis reportes» contra el backend. | Pendiente; ambas pantallas están apagadas en producción. |

Para las publicaciones anteriores del mes no hay registros de verificación versionados. Las validaciones funcionales manuales que se hayan hecho sobre el sitio no se presentan como ejecutadas sin su soporte.

---

## 9. Hallazgos y pendientes

1. **Las pantallas de Psicología no tienen pruebas de componente** (bandeja, novedad, caso, agenda, recontactos, intentos, primer contacto, seguimientos y cierre). Es la prioridad de cobertura del mes siguiente, empezando por recontactos y primer contacto, que acaban de cambiar al contrato real.
2. **Páginas de UAD con ramas poco cubiertas:** `evaluacion-noticia` (35,95 %), `bandeja-casos` y `queja-anonima` (33,33 %), `bandeja-noticias` (39,13 %) y `gestionar-caso` (48,95 %). `casos-asociados` no tiene prueba propia (0 % de ramas).
3. **Cuatro pruebas sin expectativas** que Jasmine pueda reconocer. Dos son de `alma-mock.interceptor.spec.ts` («los interruptores son independientes por grupo» y «una ruta que ningún manejador conoce sale a red»). Las otras dos vienen de octubre: `ContenidoAdminService › obtenerPorId() y eliminar()` y `VigilanciaWidget › supresión de celdas pequeñas`. Conviene agregar una aserción explícita en las cuatro.
4. **Nada de Psicología ni de UAD se ha probado contra el servidor real.** Las pruebas cubren el contrato y el simulador, no el backend.
5. **Dos respuestas `400` conocidas en recontactos** (contención puntual y vincular a un caso cerrado), tanto con el servidor como con el simulador, hasta que el equipo decida `estadoAtencion` y `reabrirCaso`.
6. No hay pruebas automatizadas de punta a punta.
7. Permanecen 280 advertencias de ESLint no bloqueantes en el repositorio.
8. Los textos de «Mis reportes» y los catálogos provisionales de Psicología requieren validación con el equipo. Las validaciones de usabilidad y aceptación con usuarios requieren actas y no se presentan como ejecutadas en este informe.

---

## 10. Conclusión

Los cambios realizados por Jonathan durante noviembre quedaron cubiertos por 323 casos de prueba nuevos en 43 archivos. Las reglas de negocio y los servicios nuevos (reporte de caso, protocolo de intentos, SLA, fechas, dominio y adaptadores de UAD) tienen cobertura de líneas de 90 % a 100 %. Los cambios se validaron con la suite completa del proyecto: 880/880 pruebas, build exitoso, 0 errores de lint, 0 deuda P0 de accesibilidad y 0 vulnerabilidades productivas. Quedan dos brechas claras: las pantallas de Psicología no tienen pruebas de componente y ningún módulo nuevo se ha probado todavía contra el backend real.
