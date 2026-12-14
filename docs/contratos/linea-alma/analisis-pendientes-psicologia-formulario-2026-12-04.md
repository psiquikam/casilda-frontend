# Línea Alma: estado del módulo y del formulario de «Pendientes atención por psicología»

> **Vigencia (2026-12-14):** histórico. Fue la foto técnica del 4 de diciembre; la reemplaza el diagnóstico de brechas del 13 de diciembre de 2026 (documento de trabajo del equipo, fuera de este repositorio) y lo acordado con Backend el 14 de diciembre. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Para:** equipo de desarrollo de CASILDA (Frontend y Backend), como insumo de la sesión de planeación.
> **Fecha de corte:** 4 de diciembre de 2026.
> **Qué se revisó:** `casilda-frontend` `main` en `9ddfd77` (3 dic.) y `casilda-backend` `main` en `b9a4cd4` (2 dic.). Ambos iguales a `origin/main` tras `git fetch`.
> **Cómo:** lectura estática de código y SQL. **No se ejecutó nada contra QA** ni se confirmó qué scripts están aplicados allí.
> **Objetivo:** saber qué registra hoy la psicóloga, qué soporta el sistema para la articulación institucional (remisiones internas y rutas externas) y dónde se puede ampliar el formulario.
> **Relación con documentos previos:** actualiza `estado-actual-front-back-2026-11-30.md` (foto técnica) y se apoya en `linea-alma-brecha-pedido-vs-construido-2026-11-30.md` (cruce con el formulario Violeta Te Orienta). No los reemplaza.

Convención: **Hecho** es algo leído en el código. **Supuesto** es una inferencia. Lo no verificado está en el §9.

---

## 1. Conclusión

1. **El flujo operativo de Psicología está construido en los dos lados** (bandeja, tomar y liberar, novedad, intentos, primer contacto, recontactos). Desde el 30 de noviembre **el backend no cambió nada de Línea Alma**; el front integró los PR #49 y #50 (recontactos al contrato real, fechas por selección, ajustes de APH).
2. **La articulación institucional es el punto más débil con el backend real.** La pantalla de Psicología muestra el panel de remisiones completo, pero el servidor solo deja registrar remisiones a `TECNICO_APH` (dueño de la atención) y `ADMIN`. Una psicóloga con rol `PROFESIONAL` recibe `403`. Además, la remisión no llega a ninguna bandeja de destino, y las novedades y el cierre de una remisión interna no tienen endpoint. Hoy todo eso funciona solo contra el mock.
3. **Lo que la psicóloga registra en el primer contacto se guarda, pero no se puede volver a leer.** El backend lo persiste en `primercontactopsicologia.datos` (JSONB) y no expone ningún `GET` que lo devuelva. El expediente (`/alma/casos/*`), los seguimientos, el cierre y el PDF siguen sin existir en el backend.
4. **Ampliar el formulario es barato en base de datos y caro en contrato.** El contenido clínico va en JSONB, así que no hay que migrar columnas. Pero el backend valida con lista cerrada de campos y responde `400` ante cualquier campo nuevo: front y back tienen que salir juntos.
5. **Recomendación:** antes de sumar campos, cerrar tres cosas en este orden: (a) que Psicología pueda registrar y dar seguimiento a remisiones en el backend, (b) el contrato del expediente, que es donde se lee lo registrado, y (c) la lista de campos que producto aprueba del formulario de referencia. Detalle en el §8.

---

## 2. Mapa del módulo Línea Alma

| Submódulo | Ruta del front | Front | Backend (`main`) | Estado conjunto |
|---|---|---|---|---|
| APH: registrar atención, triaje, derivar, cierre | `/linea-alma/aph/*` | Completo | Implementado | Alineado, con campos ocultos por `extensiones: false` |
| APH: bandeja de remisiones, contención, auditoría | `/linea-alma/aph/*` | Completo | Implementado | Alineado |
| **Pendientes atención por psicología** (bandeja) | `/linea-alma/psicologia/bandeja` | Completo | Implementado | Alineado en contrato |
| Novedad: intentos de contacto (1 a 9) | `/linea-alma/psicologia/novedades/:id` | Completo | Implementado | Alineado |
| Novedad: primer contacto | misma ruta | Completo | Implementado | Alineado; sin lectura posterior (§4.3) |
| Novedad: datos de la persona | misma ruta | Hecho, oculto en producción | **No existe** (`PATCH .../persona`) | Bloqueado por Backend |
| **Remisiones y rutas desde Psicología** | panel en novedad y expediente | Completo contra mock | **Solo APH y ADMIN** | **Desfasado** (§5) |
| Recontactos | `/linea-alma/psicologia/recontactos` | Ajustado al contrato real | Implementado | Faltan 3 decisiones de producto |
| Expediente, seguimientos, cierre, PDF | `/linea-alma/psicologia/casos/:numeroCaso` | Completo contra mock | **No existe** | Bloqueado por Backend |
| Mi agenda | `/linea-alma/psicologia/agenda` | Completo contra mock | **No existe** | Bloqueado por Backend |
| Primer respondiente (antiguo) | `/linea-alma/atencion-pr` | Sin entrada de menú | `LineaAlmaController` (`/linea-alma/registros`) | Fuera del flujo nuevo |

**Hechos transversales.**

- En producción (`environment.prod.ts`) todos los mocks de Línea Alma están apagados y `extensiones` es `false`: el front llama al backend real. En desarrollo y demo todo Psicología corre contra el mock.
- En el front **solo ADMIN** entra a Psicología (`ROLES_HABILITADOS_PSICOLOGIA`). El backend ya permite escribir a `PROFESIONAL`, `COORDINADOR` y `ADMIN`, y leer a `REVISOR`.
- El texto de consentimiento sigue sin cargarse en el backend (`insert_catalogos_aph.sql`: «No se carga texto de consentimiento hasta recibir una versión oficial»). Sin él APH no puede derivar, así que **no llega ninguna novedad real a la bandeja**.

---

## 3. Recorrido actual de la psicóloga

1. **Bandeja** (`bandeja-psicologia.page`): cola compartida ordenada por vencimiento del SLA (12, 24 y 48 horas según triaje), con filtros por triaje, semáforo, estado y documento. Refresco cada 30 segundos.
2. **Novedad** (`novedad.page`), en este orden de bloques:
   - Cabecera: estado, triaje de APH (no editable), SLA, marca de recontacto.
   - Toma: «Tomar esta novedad» / «Liberar».
   - Decisión del recontacto, si existe.
   - **Lo que registró APH** (solo lectura): canal, origen, fecha de derivación, plazo, teléfono, correo, consentimiento para derivar, motivo por el que no hubo triaje, motivo de consulta y notas de APH.
   - **Intentos de contacto** o, tras un contacto efectivo, **Primer contacto**.
   - Cierre, si se cerró.
   - **Datos de la persona** (solo con `extensiones: true`).
   - **Remisiones y rutas** (`PanelDerivaciones` con `perfil="PSICOLOGIA"`).
   - Historial de auditoría.
3. **Primer contacto** guardado: el backend crea el caso `CAS-AAAA-NNNNNN` (o lo vincula a uno existente) y el front navega al expediente. Con el backend real el expediente responde `404` y el front muestra «expediente no disponible todavía».
4. **Expediente** (solo mock): seguimientos, notas, remisiones del caso, cierre y PDF.

---

## 4. Inventario del formulario: qué registra hoy la psicóloga

### 4.1 Intentos de contacto

Componente `intentos-contacto`. Endpoint `POST /alma/psicologia/novedades/{id}/intentos`. Tabla `intentocontactopsicologia`.

| Campo | Tipo | Regla | Backend |
|---|---|---|---|
| `fechaHora` | Fecha y hora por selección | No futura | ISO con zona, no futura |
| `resultado` | Catálogo `resultados-intento` (7 códigos) | Obligatorio | Código activo |
| `nota` | Texto | 5 a 1000 | 5 a 2000 |
| `justificacion` | Texto | Obligatoria desde el 4.º intento, mínimo 10 | 10 a 2000 |

El noveno intento cierra la atención por `NO_CONTACTO`. Exige novedad tomada por quien escribe.

### 4.2 Primer contacto (seis pasos)

Componente `primer-contacto`. Endpoint `POST /alma/psicologia/novedades/{id}/primer-contacto`. Validación en `ValidacionPrimerContactoPsicologia`.

| Paso | Campo | Tipo | Regla en el front | Backend lo admite |
|---|---|---|---|---|
| 1. Consentimiento | `consentimiento` (verbal) | Componente compartido | Obligatorio | Sí, valida versión de texto |
| 2. Caracterización | `primerNombre`, `segundoNombre`, `primerApellido`, `segundoApellido` | Texto, solo letras, máx. 60 | Opcionales | Sí |
| | `telefonoPrincipal` | 7 a 12 dígitos | Obligatorio | Sí (`^\+?\d{7,15}$`) |
| | `correoPersonal` | Correo, máx. 150 | Opcional | Sí |
| | `ciudad` | Texto libre, máx. 80 | Opcional | Sí |
| | `estrato` | Catálogo `estratos` | Opcional | Sí |
| | `fechaNacimiento`, `identidadGenero`, `vinculoUniversidad` | Fecha y dos catálogos | Opcionales, solo con `extensiones` | **No** (`400`) |
| 3. Valoración de riesgo | `valoracionRiesgo.nivel` | ALTO, MEDIO, BAJO | Obligatorio | Sí |
| | `valoracionRiesgo.descripcion` | Texto | 10 a 2000 | 10 a 2000 |
| 4. Dimensiones | `dimensiones[]` | Catálogo `dimensiones-salud-mental` | Opcional | Sí; 15 códigos provisionales `DIM_01…15` |
| 5. Presunto agresor | Cuatro campos de nombre (el front los une en `nombres` y `apellidos`) | Texto | Opcionales | Sí, máx. 100 cada uno |
| | `vinculo` | Catálogo `vinculos-agresor` (15) | Opcional | Sí |
| | `convivencia` | Sí / No / Sin dato | Opcional | Sí (booleano) |
| | `observaciones` | Texto, máx. 1000 | Opcional | Sí, máx. 2000 |
| 6. Acuerdos y control | `acuerdos` | Texto | 10 a 2000 | 10 a 2000 |
| | `proximoControl` | Fecha y hora por selección | Obligatoria, futura | ISO con zona, futura |
| | `vincularA` | Caso existente o `CASO_NUEVO` | Solo si hay caso previo | Sí |

Tiene borrador local por paso (`sessionStorage`, lo borra la Salida rápida) y resumen de errores enfocable.

### 4.3 Dónde queda lo registrado

**Hecho.** `PrimerContactoPsicologiaService` guarda el cuerpo validado en `primercontactopsicologia.datos` (JSONB, una fila por atención), actualiza `persona` en la atención, crea o vincula el caso en `casopsicologia` (con `proximocontrol`) y genera una nota automática con el riesgo y los acuerdos.

**Hecho.** No hay ningún `GET` que devuelva ese contenido: `NovedadPsicologiaController` expone la novedad, los intentos y los dos `POST`. Dimensiones, valoración, presunto agresor y acuerdos **se escriben y no se pueden consultar** desde la interfaz mientras no exista `/alma/casos/{numeroCaso}`.

### 4.4 Lo que no existe en ningún lado

Frente al formulario de referencia («Violeta Te Orienta», 60 campos), el documento de brecha del 30 de noviembre cuenta 4 campos que existen igual, 13 que existen distinto, 2 sin equivalencia confirmada y 41 que faltan. Los bloques ausentes: salud y sociodemográficos (régimen, EPS, estado civil, escolaridad), caracterización (sexo, orientación sexual, sede, facultad, programa), discapacidad, tipología de violencias, contexto de los hechos, componentes de atención, remisión a especialistas, diagnóstico CIE-10, análisis y plan. El detalle campo por campo está en ese documento, sección C; no se repite aquí.

---

## 5. Articulación institucional: remisiones internas y rutas externas

Es el foco del ajuste que se quiere planear, y donde front y back están más lejos.

### 5.1 Lo que ofrece el front

`PanelDerivacionesComponent` (compartido con APH). En Psicología aparece en la novedad (contexto `ATENCION_APH`) y en el expediente (contexto `CASO`).

| Acción | Campos | Regla |
|---|---|---|
| Agregar remisión interna | `destino` (catálogo `destinos-internos`), `motivo`, casilla de peligro inminente | Motivo 5 a 500; opcional si el destino es «No acepta» o «No aplica» |
| Agregar ruta externa | `entidad` (catálogo `rutas-externas`), `motivo`, `fechaActivacion`, casilla de peligro | Igual |
| Novedad de una remisión | `novedad`, `fechaHora` | 5 a 500; no futura; tantas como hagan falta |
| Cerrar remisión interna | `resultado` | 3 a 500 |
| Actualizar ruta externa | `estado` (Activada, En seguimiento, Cerrada), `resultado` | Resultado obligatorio al cerrar |

Además muestra un aviso de qué módulo recibe la remisión (`BANDEJA_POR_DESTINO_INTERNO`: Equipo de Atención, SPyB, UAD 3-4) y exige consentimiento vigente salvo peligro inminente o destinos de constancia.

### 5.2 Lo que hace el backend

| Tema | Backend (`DerivacionInternaAlmaService`, `RutaExternaAlmaService`) | Efecto para Psicología |
|---|---|---|
| Roles | `ROLES = TECNICO_APH, ADMIN`, en el servicio y en `endpointrole` (`update_permisos_derivaciones_internas_aph.sql`, `update_permisos_rutas_externas_aph.sql`) | `PROFESIONAL` y `COORDINADOR` reciben `403` |
| Dueño de la atención | `puedeConsultarRutas`: ADMIN, o el técnico APH que tomó la atención | Ni siquiera listar las remisiones previas funciona para la psicóloga: el panel completo falla al cargar |
| Contexto | Solo `tipoContexto = ATENCION_APH` | El panel del expediente (`CASO`) responde `400` |
| Estado de la atención | Rechaza `CERRADO` y `PENDIENTE_APH` | `PENDIENTE_PSICOLOGIA` y `ABIERTO_ACTIVO` sí se admiten: no bloquea |
| Novedades de una remisión | No hay `POST .../seguimientos` (ni internas ni externas) | Sin endpoint |
| Cierre de remisión interna | No hay `PATCH /derivaciones/internas/{id}` | Sin endpoint |
| Actualizar ruta externa | `PATCH /rutas-externas/{idRuta}` con `version`, `estado`, `resultado` (catálogo `resultados-ruta-externa`) | Existe, pero con los mismos roles |
| Entrega al destino | Guarda la fila y un evento de auditoría. `DerivacionInternaAlma` no se usa en ningún otro módulo | **La remisión no llega a la bandeja de Equipo de Atención, SPyB ni UAD.** El aviso del front promete algo que no ocurre |
| «No acepta / No aplica» | Exige motivo de 5 a 500 y consentimiento como cualquier destino | La constancia sin consentimiento que ofrece el front responde `400` o `422` |
| Peligro inminente | Solo `SPYB` (interna) y `LINEA_123` (externa) | El front usa las dos líneas 123 de producto, que el back no tiene |

### 5.3 Catálogos

| Catálogo | Backend (activos tras `hotfix_catalogos_linea_alma.sql`) | Pedido por producto para Psicología | Front (constantes y mock) |
|---|---|---|---|
| `destinos-internos` | 7: `EA`, `SPYB`, `UAD`, `MASCULINIDADES`, `BIENESTAR_FACULTAD`, `NO_ACEPTA_NO_DECIDE`, `NO_APLICA`. El hotfix **desactivó** `PSICOORIENTACION_GENERO` | 7, con «Psicoorientación con perspectiva de género» y sin «Bienestar de la facultad» | Mock con `PSICOORIENTACION_GENERO` y `SIN_DECISION`; `DESTINOS_SIN_DERIVACION = ['SIN_DECISION', 'NO_APLICA']` |
| `rutas-externas` | 14: 13 del hotfix más `LINEA_123` | 15, con Línea 123 Agencia Mujer Medellín, Línea 123 Mujer Antioquia y Módulo Diverso Línea 123 Social; sin Procuraduría | Mock con las tres líneas 123 y Procuraduría; `DESTINOS_PELIGRO_INMINENTE` con las dos líneas 123 |
| Un catálogo por rol | Uno solo de cada tipo | Listas distintas para APH y Psicología | `destinos-internos-aph` solo con `extensiones` |

**Inconsistencia a señalar, no a heredar:** el backend y el pedido de producto no coinciden en ninguna de las dos listas, y el front reconoce como «sin derivación» un código (`SIN_DECISION`) que el backend no usa (`NO_ACEPTA_NO_DECIDE`).

### 5.4 Lectura

Con el backend real, hoy la psicóloga **no puede** registrar una remisión, ni ver las que hizo APH desde el panel, ni dejar novedades de gestión, ni cerrar una remisión interna. Y aunque pudiera, el área de destino no se entera por el sistema. La parte de articulación institucional existe como diseño de interfaz y como mock; falta casi todo el servidor.

---

## 6. Por dónde se puede ampliar

### 6.1 Puntos de extensión en el front

| Qué se quiere agregar | Dónde | Costo |
|---|---|---|
| Un dato de la persona | Una fila en `CAMPOS_CARACTERIZACION` (`shared/components/caracterizacion-form/caracterizacion-campos.ts`). El formulario, el DTO y el envío se derivan de ahí. Lo comparten APH y Psicología | Bajo |
| Un paso clínico nuevo (tipología, contexto, diagnóstico) | Un `mat-step` y un `FormGroup` en `primer-contacto.component`, más el campo en `PrimerContactoRequestDto` y en el borrador | Medio por paso |
| Un campo en la remisión (responsable, canal de contacto, fecha de respuesta esperada, adjunto) | `formInterna` / `formExterna` en `panel-derivaciones.component` y sus DTO en `alma-dto.ts` | Bajo en front; requiere back |
| Un catálogo | `NombreCatalogo` en `alma.types.ts` y el mock; `CatalogosAlmaService` lo lee por nombre | Bajo |
| Ocultar un campo hasta que el back lo admita | `CAMPOS_SIN_BACKEND` y `almaContratoInterceptor` (ya lo hacen con tres campos) | Bajo |

### 6.2 Puntos de extensión en el backend

| Qué | Dónde | Nota |
|---|---|---|
| Campo nuevo en el primer contacto | `CAMPOS`, `CAMPOS_PERSONA` o `CAMPOS_AGRESOR` en `ValidacionPrimerContactoPsicologia` y su validación | Sin migración: va en JSONB. Los datos de `persona` además pasan por `validarDatos` de la atención |
| Catálogo nuevo de Línea Alma | Fila en `catalogoalmaitem` y nombre en `CatalogoAlmaService.CATALOGOS` | Script SQL manual |
| Reutilizar catálogos que ya existen | `MaestroController` expone, entre otros, `/maestros/identidades-genero`, `orientaciones-sexuales`, `tipo-discapacidad`, `campus`, `unidades-academicas`, `programas`, `regimenes`, `eps`, `tipos-violencia`, `modalidades-violencia`, `lugares-ocurrencia`, `actividades-misionales`, `vinculos-udea`, `instancias-remision` | Evita duplicar listas; falta verificar que sus opciones sean las del formulario de referencia (§9) |
| Remisiones desde Psicología | `ROLES` y `puedeConsultarRutas` en los dos servicios de rutas, y `endpointrole` | Es el cambio que desbloquea el §5 |

### 6.3 Restricciones que condicionan el diseño

- **Lista cerrada.** `comprobarObjeto` responde `400` ante un campo desconocido. Ningún campo nuevo puede salir en el front antes que en el back, salvo oculto tras `extensiones`.
- **Sin lectura.** Cualquier campo que se agregue al primer contacto queda invisible hasta que exista el expediente.
- **Un solo momento de captura.** Hoy todo lo clínico se registra una vez, en el primer contacto. Los seguimientos del front (sin backend) solo llevan nota, valoración de riesgo, «desea continuar» y próximo control. Si la información de articulación cambia en el tiempo, no cabe en el primer contacto: va en la remisión o en el seguimiento.
- **Permisos por script.** `endpoint` y `endpointrole` se cargan con SQL manual; un script sin ejecutar en QA se ve como `403`.
- **Dato sensible.** El contenido clínico está separado de lo que ve APH (`alma.notasClinicas.consultar`). Lo que se agregue a la remisión lo verá el área de destino: conviene decidir campo por campo qué viaja.

---

## 7. Alternativas para complementar el formulario

El pedido es apoyar las gestiones de articulación institucional y detallar lo que registra la psicóloga. Hay tres formas de hacerlo; no son excluyentes.

| Alternativa | Qué incluye | Front | Back | Depende de | Tamaño |
|---|---|---|---|---|---|
| **A. Habilitar la articulación que ya está diseñada** | Roles de Psicología en remisiones y rutas, contexto `CASO`, novedades y cierre de remisión interna, constancias sin consentimiento, catálogos acordados | Ajustar dos constantes y el mock | Dos servicios, dos endpoints nuevos, permisos, catálogo | Acordar las dos listas y la regla de Línea 123 | Mediano |
| **B. Enriquecer la remisión** | Campos nuevos por remisión: persona o dependencia de contacto, medio por el que se articuló, respuesta de la instancia, fecha de respuesta, soporte adjunto, estado de la gestión | Formularios del panel y vista de detalle | Modelo de `derivacioninternaalma` y `rutaexternaalma`, validación, posible carga de archivos | Que producto defina qué necesita ver cada instancia | Mediano a grande |
| **C. Ampliar la captura clínica** | Bloques del formulario de referencia: caracterización, tipología de violencias, contexto de los hechos, componentes de atención, diagnóstico | Pasos nuevos en el primer contacto | Lista cerrada, validaciones y catálogos | Lista de campos aprobada por producto; expediente para poder leerlos | Grande |

**Entrega real al destino** (que la remisión aparezca en la bandeja de Equipo de Atención, SPyB o UAD) es un cuarto frente, transversal: toca tres módulos más y hoy no tiene ni contrato. Conviene tratarlo aparte y decidir primero si en esta fase basta con el registro y la notificación por correo.

**Recomendación.** Empezar por A, porque sin ella B no tiene dónde apoyarse y es lo que hoy falla con el servidor. Definir B en la sesión con el equipo, sobre casos reales de gestión. Dejar C atada al contrato del expediente: capturar más datos que no se pueden consultar no le sirve a nadie.

---

## 8. Insumos para la sesión de planeación

### 8.1 Preguntas que hay que responder

| # | Pregunta | Quién responde | Qué desbloquea |
|---|---|---|---|
| 1 | ¿Qué información necesita la psicóloga registrar de cada gestión con otra instancia (a quién contactó, por qué medio, qué respondieron, cuándo, con qué soporte)? | Equipo de atención | Alternativa B |
| 2 | ¿La remisión debe llegar a la bandeja del módulo de destino, o basta con registro y aviso? | Producto | Alcance de la entrega al destino |
| 3 | ¿Qué de lo que registra Psicología puede ver el área que recibe la remisión? | Equipo de atención y abogado | Privacidad del diseño |
| 4 | ¿Cuáles son las listas definitivas de instancias internas y rutas externas, y son una por rol o una sola? | Producto | Catálogos (§5.3) |
| 5 | ¿Qué Línea 123 se activa en peligro inminente? | Producto | Regla del backend |
| 6 | ¿Qué campos del formulario de referencia entran y en qué momento se capturan (primer contacto, seguimiento, remisión)? | Producto | Alternativa C |
| 7 | ¿La articulación se registra sobre la atención, sobre el caso o sobre ambos? | Frontend y Backend | Contexto `CASO` en el backend |
| 8 | ¿Qué roles entran a Psicología además de ADMIN? | Equipo | Pruebas con usuarios reales |

Siguen abiertas, sin cambio, las tres decisiones de recontactos y las preguntas E-1 a E-11 del documento de brecha.

### 8.2 Tareas propuestas

Fechas por acordar en la sesión.

| Acción | Responsable | Fecha | Resultado esperado |
|---|---|---|---|
| Confirmar versión desplegada y scripts SQL aplicados en QA | Jonathan Cardona (DevOps) con Backend | Por acordar | Saber contra qué se prueba |
| Acordar las listas de instancias internas y rutas externas y la regla de Línea 123 | Producto con Frontend y Backend | Por acordar | Un catálogo único y sus códigos |
| Contrato de remisiones para Psicología: roles, dueño, contexto `CASO`, novedades, cierre, constancias | Frontend redacta, Backend revisa | Por acordar | Contrato aprobado en `docs/contratos/linea-alma/` |
| Abrir remisiones y rutas a los roles de Psicología | Backend | Por acordar | Psicóloga registra y consulta remisiones sin `403` |
| Alinear `DESTINOS_SIN_DERIVACION`, `DESTINOS_PELIGRO_INMINENTE` y el mock con el catálogo acordado | Frontend | Por acordar | Demo igual al servidor |
| Levantar con el equipo de atención los campos de gestión por remisión | Producto | Por acordar | Lista cerrada para la alternativa B |
| Contrato de `/alma/casos/*` con lectura del primer contacto | Backend, con revisión de Frontend | Por acordar | Lo registrado se puede consultar |
| Cargar texto de consentimiento provisional en QA | Backend, con aval del equipo clínico y legal | Por acordar | Novedades reales en la bandeja |

### 8.3 Archivos de referencia

**Frontend** (`src/app/linea-alma/`)

- `psicologia/pages/novedad/novedad.page.{ts,html}`: orden de bloques de la novedad.
- `psicologia/components/primer-contacto/`: formulario por pasos.
- `psicologia/components/intentos-contacto/`, `datos-persona/`, `seguimientos/`.
- `shared/components/panel-derivaciones/`: remisiones y rutas.
- `shared/components/caracterizacion-form/caracterizacion-campos.ts`: campos de la persona.
- `shared/types/alma-psicologia-dto.ts`, `alma-dto.ts`, `alma.types.ts`: contratos y constantes.
- `aph/services/derivaciones-alma.service.ts`: llamadas de remisiones.
- `mocks/psicologia.handlers.ts`, `mocks/alma-mock-seed.ts`: servidor simulado y catálogos.

**Backend** (`src/main/java/co/edu/udea/casilda/`)

- `service/ValidacionPrimerContactoPsicologia.java`: listas cerradas de campos.
- `service/PrimerContactoPsicologiaService.java`, `NovedadPsicologiaService.java`.
- `service/DerivacionInternaAlmaService.java`, `RutaExternaAlmaService.java`: roles y reglas de remisión.
- `service/AtencionAlmaService.java`: `puedeConsultarRutas`, `contextoAphPropietario`, `comprobarObjeto`.
- `service/CatalogoAlmaService.java`, `controller/MaestroController.java`: catálogos.
- `database/migration_primer_contacto_psicologia.sql`, `hotfix_catalogos_linea_alma.sql`, `insert_catalogos_aph.sql`, `update_permisos_*`.

---

## 9. Lo que no se verificó

- **QA.** No se probó ningún endpoint ni se sabe qué commit y qué scripts tiene el despliegue.
- **Contenido de los maestros compartidos** (`/maestros/*`): se confirmó que los endpoints existen, no que sus opciones coincidan con el formulario de referencia.
- **Permiso efectivo de la bandeja** (`GET /alma/bandeja/psicologia`): el servicio no verifica rol; depende de `endpointrole`, que no se revisó.
- **Formulario de referencia.** No se volvió a leer el documento original; las cifras de campos salen del documento de brecha del 30 de noviembre.
- **Qué quiere exactamente el equipo de atención** para la articulación institucional. Este documento describe el estado y las opciones; el alcance se define en la sesión.
- **Ramas sin integrar** de ambos repositorios: solo se analizó `main`.
