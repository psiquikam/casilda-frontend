# Línea Alma: plan para complementar el formulario de Psicología con el Formulario Violeta

> **Vigencia (2026-12-14):** plan de la fase 3, vigente como plan. Dos correcciones: el punto I-4 se revirtió (el código de «no acepta» es `SIN_DECISION` en ambos lados) y la discapacidad es el arreglo `persona.discapacidades`. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Estado:** borrador para revisión del equipo antes de entregarlo al agente de desarrollo.
> **Para:** equipo de desarrollo de CASILDA (Frontend y Backend) y producto.
> **Fecha:** 4 de diciembre de 2026.
> **Insumos:** `analisis-pendientes-psicologia-formulario-2026-12-04.md` (estado del módulo) y `Formulario_VioletaTeOrienta.docx` (formulario de referencia).
> **Cómo:** lectura de los dos documentos. **No se leyó código ni se ejecutó nada.** Las rutas de archivos, nombres de constantes y reglas del backend salen del análisis del 4 de diciembre.
> **No se tuvo a la vista:** `linea-alma-brecha-pedido-vs-construido-2026-11-30.md` ni los repositorios.
> **Alcance pedido:** definir cómo complementar el formulario de «Pendientes atención por psicología» con las variables del Formulario Violeta, trabajando primero el front con mocks, y dejar definido lo que necesita el Backend.

Convención: **Hecho** es algo leído en los insumos. **Supuesto** es una inferencia razonable sin confirmar. **Hipótesis** es una idea por validar con producto. **Propuesta** es una decisión de diseño de este documento.

Estructura: las secciones 1 a 4 son el análisis. La **Parte A** (§5) es el plan de front para Claude Code. La **Parte B** (§6) es el contrato que implementa el mock. La **Parte C** (§7) está escrita para entregarse sola al Backend. El **Anexo A** trae los catálogos ya extraídos, sin datos personales.

---

## 1. Conclusión

1. **El Formulario Violeta aporta 59 variables.** 18 ya están cubiertas total o parcialmente, 35 hay que construirlas (32 nuevas y 3 que el front ya tiene ocultas) y 6 recomiendo no capturarlas porque son artefactos del sistema de historia clínica de origen (IPS, ámbito, protocolo, estado, CUPS) o un dato sensible sin uso claro (religión). La suma de lo que falta (41) cuadra con la cifra del documento de brecha, aunque no pude cotejar campo por campo.
2. **Para la articulación institucional, Violeta aporta tres cosas y deja una sin resolver.** Confirma las listas que pidió producto (7 instancias internas, 15 rutas externas), agrega un tipo de remisión que hoy no existe (especialistas por convenio con Bienestar, 5 opciones) y dice de forma explícita que la remisión a Equipo de Atención, SPyB y UAD 3-4 **llega a la bandeja del módulo de destino**. No trae campos estructurados de gestión (a quién se contactó, por qué medio, qué respondieron): eso lo registra como texto libre y como bitácora de observaciones.
3. **Todo se puede construir ya en el front contra mocks, detrás de banderas por bloque.** El primer contacto pasa de 6 a 9 pasos, con los tres de violencias condicionales. Son 8 fases de trabajo para el agente (F0 a F7), cada una en su propio PR.
4. **El backend sigue siendo la ruta crítica.** Hay 8 bloqueos previos que el análisis ya identificó y 10 necesidades nuevas que salen de Violeta. Ninguna exige migrar columnas (el contenido clínico va en JSONB), pero todas exigen ampliar la lista cerrada de validación, cargar catálogos por script y, sobre todo, exponer la lectura.
5. **Riesgo material:** el `.docx` de referencia trae lo que parecen ser datos reales de una persona (nombre, documento, teléfonos, dirección y relato clínico). No debe entrar al repositorio ni entregarse al agente. Este documento y su Anexo A lo reemplazan como insumo de desarrollo.
6. **Recomendación:** construir el front por bloques contra un contrato escrito primero (Parte B), que el Backend revise antes de la fase F3. En paralelo, el Backend cierra los bloqueos B-01 a B-08. Ningún bloque se enciende en producción hasta que tenga validación y lectura en el servidor. Capturar datos que no se pueden consultar no le sirve a nadie, y esa conclusión del análisis del 4 de diciembre se mantiene.

---

## 2. Advertencia sobre el insumo

**Hecho.** El `.docx` es un formulario diligenciado, no una plantilla vacía. Incluye identificación, contacto, caracterización sensible, diagnóstico y un relato en primera persona.

**Supuesto.** Los datos son reales o podrían serlo. Producto habla de «acceso restringido a su información», lo que apunta en esa dirección.

Qué hacer:

| Acción | Responsable | Fecha | Resultado esperado |
|---|---|---|---|
| No subir el `.docx` a ningún repositorio ni adjuntarlo en sesiones del agente | Frontend y Backend | Desde ya | El dato no sale del canal en que producto lo compartió |
| Usar el Anexo A de este documento como fuente de variables y opciones | Frontend | Desde ya | El agente trabaja sin datos personales |
| Pedir a producto una versión anonimizada si hace falta consultar el original | Producto | Por acordar | Insumo compartible con el equipo técnico |
| Sembrar los mocks solo con datos ficticios evidentes | Frontend | En cada fase | Demo sin riesgo de exposición |

Este documento no reproduce ningún dato de la persona del formulario.

---

## 3. Qué trae el Formulario Violeta y cómo cruza con lo construido

### 3.1 Resumen

| Estado frente a lo construido | Variables | Qué implica |
|---|---|---|
| Ya existe y el backend lo admite | 8 | Nada que hacer |
| Existe distinto o parcial | 8 | Ajustar catálogo, etiqueta o lectura |
| Se deriva de otro dato | 2 | Calcular, no capturar |
| El front lo tiene oculto y el backend lo rechaza (`400`) | 3 | Solo falta el backend |
| Falta en front y back | 32 | Construir |
| Recomiendo no capturar | 6 | Decisión de producto |
| **Total** | **59** | |

Los 59 salen de contar cada fila o lista del formulario como una variable. El documento de brecha del 30 de noviembre cuenta 60; la diferencia es de criterio de conteo.

Además, el formulario trae **137 opciones de respuesta** en 9 listas explícitas (Anexo A). Para otras 16 variables solo muestra un valor de ejemplo, sin la lista (§A.11).

### 3.2 Inventario por variable

Estado: **E** existe, **P** parcial o distinto, **D** derivado, **O** oculto en el front y rechazado por el back, **F** falta, **N** recomiendo no capturar.

| ID | Variable en Violeta | Estado | Hoy en CASILDA | Destino propuesto |
|---|---|---|---|---|
| **1. Identificación y datos generales** | | | | |
| V-01 | Tipo de documento | E | En la atención de APH (supuesto: la bandeja filtra por documento) | Sin cambio |
| V-02 | Número de documento | E | Igual que V-01 | Sin cambio |
| V-03 | Nombre | E | Cuatro campos de nombre | Sin cambio |
| V-04 | Fecha de nacimiento | O | `fechaNacimiento` solo con `extensiones` | Caracterización |
| V-05 | Edad | D | No existe | Calculada en pantalla desde V-04 |
| V-06 | Sexo (identificación inicial) | F | No existe | Unificar con V-28 (ver §3.3) |
| V-07 | Departamento y municipio | P | `ciudad`, texto libre | Dos selectores (catálogo por definir) |
| V-08 | Dirección | F | No existe | Caracterización, opcional |
| V-09 | Barrio | F | No existe | Caracterización, opcional |
| V-10 | Teléfono | E | `telefonoPrincipal` | Sin cambio |
| V-11 | Teléfono adicional | F | No existe | Caracterización, opcional |
| V-12 | Celular | F | No existe | Fundir con V-10 y V-11 (un principal y un adicional) |
| V-13 | Correo electrónico | E | `correoPersonal` | Sin cambio |
| V-14 | Régimen de salud | F | No existe | Caracterización; `/maestros/regimenes` |
| V-15 | Estado civil | F | No existe | Caracterización; catálogo nuevo |
| V-16 | Escolaridad | F | No existe | Caracterización; catálogo nuevo |
| V-17 | Religión | N | No existe | No capturar salvo que producto lo justifique |
| V-18 | EPS | F | No existe | Caracterización; `/maestros/eps` |
| V-19 | IPS | N | No aplica | Dato del sistema de origen |
| V-20 | Ámbito (ambulatorio) | N | No aplica | Dato del sistema de origen |
| V-21 | Protocolo | N | No aplica | Dato del sistema de origen |
| V-22 | Estado (activo) | N | La novedad y el caso ya tienen estado | No duplicar |
| V-23 | Antecedentes | F | No existe | Evaluación, texto |
| V-24 | CUPS | N | No aplica | Dato de facturación del sistema de origen |
| **2. Consentimiento y caracterización** | | | | |
| V-25 | Texto de consentimiento | E | Componente compartido; texto oficial sin cargar | Sin cambio (ver B-01) |
| V-26 | Aceptación de la atención | E | `consentimiento` | Sin cambio |
| V-27 | Atención de primera vez | D | `vincularA` distingue caso nuevo de existente | Derivar; no preguntar |
| V-28 | Sexo | F | No existe | Caracterización; catálogo por definir |
| V-29 | Orientación sexual | F | No existe | Caracterización; `/maestros/orientaciones-sexuales` |
| V-30 | Identidad de género | O | `identidadGenero` solo con `extensiones` | Caracterización; `/maestros/identidades-genero` |
| V-31 | Sede o seccional | F | No existe | Caracterización; `/maestros/campus` |
| V-32 | Facultad o unidad académica | F | No existe | Caracterización; `/maestros/unidades-academicas` |
| V-33 | Programa | F | No existe | Caracterización; `/maestros/programas` |
| **3. Vínculo institucional y discapacidad** | | | | |
| V-34 | Vínculo de la persona con la UdeA (18) | O | `vinculoUniversidad` solo con `extensiones` | Caracterización; `/maestros/vinculos-udea` |
| V-35 | Discapacidad (15, con «Otra ¿cuál?») | F | No existe | Caracterización; `/maestros/tipo-discapacidad` |
| **4. Tipología de las violencias** | | | | |
| V-36 | Violencia psicológica (sí/no) | F | No existe | Paso nuevo «Violencias» |
| V-37 | Subtipos de violencia psicológica (27) | F | No existe | Paso nuevo «Violencias» |
| V-38 | Violencia sexual (sí/no) | F | No existe | Igual; subtipos no vienen en el documento |
| V-39 | Violencia física (sí/no) | F | No existe | Igual |
| V-40 | Violencia económica o patrimonial (sí/no) | F | No existe | Igual |
| V-41 | Violencia por prejuicio (sí/no) | F | No existe | Igual |
| V-42 | Violencia institucional (sí/no) | F | No existe | Igual |
| **5. Contexto de los hechos** | | | | |
| V-43 | Ámbito en que ocurre el hecho | F | No existe | Paso nuevo «Contexto» |
| V-44 | Lugar de la experiencia | F | No existe | Paso «Contexto»; `/maestros/lugares-ocurrencia` |
| V-45 | Ocurrió en actividades misionales (sí/no) | F | No existe | Paso «Contexto» |
| V-46 | Cuál actividad misional | F | No existe | Paso «Contexto»; `/maestros/actividades-misionales` |
| V-47 | Componentes de atención (18) | P | `dimensiones[]` con 15 códigos provisionales `DIM_01…15` | Reemplazar el contenido del catálogo (hipótesis, §4.4) |
| V-48 | Vínculo del presunto ofensor con la UdeA (14) | F | No existe | Paso «Presunto ofensor» |
| V-49 | Nombre del posible ofensor | E | Cuatro campos que el front une en `nombres` y `apellidos` | Sin cambio |
| V-50 | Vínculo del ofensor con la víctima (18) | P | `vinculo` con catálogo `vinculos-agresor` de 15 | Actualizar catálogo; texto «¿cuál?» |
| **6. Rutas y remisiones** | | | | |
| V-51 | Remisiones internas (7) | P | Panel completo en mock; el back solo deja a APH y ADMIN | Alinear catálogo (ver B-06) |
| V-52 | Remisión a especialistas por convenio (5) | F | No existe | Sección nueva en el panel de remisiones |
| V-53 | Rutas externas (15, con «Otra ¿cuál?») | P | Panel completo en mock; catálogo distinto en el back | Alinear catálogo; texto «¿cuál?» |
| **7. Evaluación y plan** | | | | |
| V-54 | Diagnóstico principal (CIE-10) | F | No existe | Paso nuevo «Evaluación»; búsqueda |
| V-55 | Tipo de diagnóstico | F | No existe | Paso «Evaluación»; catálogo por definir |
| V-56 | Análisis | F | No existe (lo más cercano es `valoracionRiesgo.descripcion`) | Paso «Evaluación», texto |
| V-57 | Plan | P | `acuerdos` | Reetiquetar como «Plan y acuerdos» (propuesta, §4.1) |
| V-58 | Estado del caso | P | El caso se crea; su lectura solo existe en mock | Expediente |
| V-59 | Observaciones (bitácora: observación, fecha, usuario) | P | Notas y seguimientos del expediente, solo mock | Expediente; sin campo nuevo |

Lo que CASILDA ya captura y Violeta no trae se conserva: estrato, valoración de riesgo, convivencia y observaciones del presunto agresor, próximo control e intentos de contacto.

### 3.3 Inconsistencias que conviene resolver, no heredar

| # | Inconsistencia | Entre qué | Efecto |
|---|---|---|---|
| I-1 | Violeta dice que la remisión a Equipo de Atención, SPyB y UAD 3-4 **llega a la bandeja** del módulo. El backend solo guarda la fila y un evento de auditoría | Violeta y backend | La expectativa de producto está escrita. Responde la pregunta 2 del análisis, falta acordar en qué fase |
| I-2 | Internas: Violeta lista «Psicoorientación con perspectiva de género»; el hotfix del backend la desactivó y mantiene «Bienestar de la facultad», que Violeta no trae | Violeta y backend | Catálogo por acordar |
| I-3 | Externas: Violeta trae tres líneas 123 distintas y «Otra ¿cuál?», sin Procuraduría. El backend tiene un `LINEA_123` genérico; el mock del front tiene Procuraduría | Violeta, backend y front | Catálogo y regla de peligro inminente por acordar |
| I-4 | El front trata `SIN_DECISION` como «sin derivación»; el backend usa `NO_ACEPTA_NO_DECIDE` | Front y backend | **Propuesta:** el front adopta el código del backend |
| I-5 | Vínculo ofensor y víctima: Violeta tiene 18 opciones distintas y repite «Otro» dos veces; el catálogo actual tiene 15 | Violeta y backend | Depurar la lista antes de cargarla |
| I-6 | Violeta tiene dos campos de sexo con vocabularios distintos (uno de identificación, otro de caracterización) | Dentro de Violeta | Dejar uno solo |
| I-7 | Violeta separa teléfono, teléfono adicional y celular | Violeta y CASILDA | Dejar principal y adicional |
| I-8 | Componentes de atención (18) frente a dimensiones de salud mental (15 códigos provisionales) | Violeta y backend | Confirmar si son lo mismo |
| I-9 | Violeta habla de «persona víctima» en todo el formulario, pero sus propios componentes incluyen ansiedad, depresión o duelos | Dentro de Violeta | No toda atención de Línea Alma es por violencias: los bloques de violencias deben ser condicionales (§4.2) |
| I-10 | El formulario solo despliega subtipos para la violencia psicológica | Violeta | Faltan las listas de los otros cinco tipos |
| I-11 | El consentimiento de Violeta habla de teleorientación y cita líneas de otro programa | Violeta y Línea Alma | Sirve como base del texto provisional, no tal cual |

---

## 4. Decisiones de diseño

### 4.1 Dónde se captura cada cosa

Hoy todo lo clínico se registra una sola vez, en el primer contacto, y no se puede editar ni leer después.

| Alternativa | Ventaja | Costo o riesgo |
|---|---|---|
| 1. Todo en el primer contacto | Un solo contrato, un solo `POST`, sin endpoints nuevos | Formulario largo en una primera llamada; lo que no se alcance a llenar se pierde |
| 2. Primer contacto mínimo y un «registro clínico» editable en el expediente | Refleja que la información aparece en varias sesiones | Endpoints nuevos, edición de registro clínico con auditoría; depende del expediente, que no existe |
| 3. Bloques reutilizables: hoy como pasos opcionales del primer contacto, mañana también en el expediente | No espera al expediente; no obliga a reescribir cuando se decida la edición | Exige disciplina de componentes en el front |

**Recomendación: alternativa 3.** Cada bloque de Violeta se construye como componente independiente (su `FormGroup`, su fragmento de DTO, su validación). Se monta primero como paso opcional del primer contacto. Si producto aprueba completar el registro después, el mismo componente se monta en el expediente y el Backend agrega la edición (B-17).

Pasos propuestos del primer contacto (hoy son 6):

| # | Paso | Cambio | Obligatorio |
|---|---|---|---|
| 1 | Consentimiento | Sin cambio | Sí |
| 2 | Caracterización | Ampliado, en secciones plegables: contacto y ubicación, salud y sociodemográficos, vínculo con la UdeA, discapacidad | Solo el teléfono, como hoy |
| 3 | Valoración de riesgo | Sin cambio. Se mantiene arriba por seguridad | Sí |
| 4 | Componentes de atención | Antes «Dimensiones» | No |
| 5 | Violencias | Nuevo. Empieza con una pregunta de entrada | La pregunta de entrada |
| 6 | Contexto de los hechos | Nuevo. Solo si el paso 5 es «sí» | No |
| 7 | Presunto ofensor | Ampliado con vínculo con la UdeA. Solo si el paso 5 es «sí» | No |
| 8 | Evaluación | Nuevo: antecedentes, diagnóstico, tipo, análisis | No |
| 9 | Plan, acuerdos y control | Antes «Acuerdos y control». Mismo campo `acuerdos`, nueva etiqueta | Sí, como hoy |

Sobre V-57: propongo **no** crear un campo `plan` aparte. `acuerdos` ya es obligatorio y alimenta la nota automática; duplicarlo genera dos textos que dicen lo mismo. Si producto quiere separarlos, es una línea más en el contrato.

### 4.2 Bloques de violencias condicionales

**Hipótesis.** Línea Alma atiende salud mental en general; la ruta de violencias es un subconjunto. Pedir tipología, contexto y ofensor en toda atención alarga el formulario y produce datos vacíos.

**Propuesta.** El paso 5 abre con «¿La atención está relacionada con una situación de violencia?» (sí, no). Con «no», los pasos 6 y 7 no se muestran y no se envían. Hoy el paso de presunto agresor aparece siempre como opcional: quedaría detrás de la misma pregunta.

### 4.3 Banderas por bloque

**Hecho.** Hoy hay una sola bandera, `extensiones`, que en producción es `false`, y un interceptor (`almaContratoInterceptor`) que quita del envío los campos de `CAMPOS_SIN_BACKEND`.

**Propuesta.** Agregar banderas por bloque para que el Backend pueda habilitar de a uno: `caracterizacionAmpliada`, `violencias`, `evaluacion`, `remisionEspecialistas`. Todas `false` en producción. Con la bandera apagada el bloque no se ve y sus campos no viajan. La forma exacta depende de cómo esté definido `extensiones` (verificar en F0).

### 4.4 Catálogos: reutilizar antes de crear

| Variable | Fuente propuesta | Estado |
|---|---|---|
| Identidad de género, orientación sexual, discapacidad, sede, unidad académica, programa, régimen, EPS, lugar de ocurrencia, actividad misional, vínculo con la UdeA | `/maestros/*` que ya expone `MaestroController` | Existen los endpoints; **falta verificar que sus opciones coincidan con el Anexo A** (B-12) |
| Tipos y modalidades de violencia | `/maestros/tipos-violencia` y `modalidades-violencia` | Verificar si cubren los 6 tipos y los 27 subtipos |
| Componentes de atención | Catálogo `dimensiones-salud-mental`, cambiando sus 15 códigos provisionales por las 18 opciones | **Hipótesis.** Si producto confirma que son lo mismo, no cambia el contrato: la clave sigue siendo `dimensiones` |
| Vínculo del ofensor con la UdeA, especialistas por convenio, tipo de diagnóstico, ámbito del hecho, estado civil, escolaridad, sexo | Catálogos nuevos de Línea Alma (`catalogoalmaitem`) | Por crear |
| CIE-10 | Tabla y endpoint de búsqueda | Verificar si CASILDA ya lo tiene en otro módulo |

En el mock se siembran todos desde el Anexo A. Los códigos del anexo son provisionales: donde el backend ya tenga un código, manda el del backend.

### 4.5 Qué recomiendo no capturar

IPS, ámbito, protocolo, estado y CUPS (V-19 a V-22 y V-24) describen la consulta en el sistema de historia clínica de origen, no a la persona ni al caso. Religión (V-17) es un dato sensible sin uso evidente en la articulación. Son 6 variables. **Lo decide producto**; si alguna entra, es una fila más en la caracterización.

### 4.6 Qué viaja con la remisión

Orientación sexual, identidad de género, discapacidad, tipología de violencias y diagnóstico son datos sensibles y parte del registro clínico. **Propuesta:** nada de lo nuevo viaja al área de destino por defecto. La remisión sigue llevando destino, motivo y marca de peligro. Lo que se quiera compartir se decide campo por campo con el equipo de atención y con revisión jurídica (pregunta 3 del análisis, sigue abierta).

---

## 5. Parte A. Plan de Frontend con mocks para Claude Code

### 5.1 Reglas de trabajo para el agente

Sugiero dejarlas en el `CLAUDE.md` del repositorio de front o pegarlas al inicio de cada sesión.

1. Solo se toca `casilda-frontend`. Ningún cambio en backend ni en scripts SQL.
2. Todo lo nuevo queda detrás de su bandera y con la bandera en `false` en `environment.prod.ts`. Con la bandera apagada el comportamiento actual no cambia.
3. Ningún campo nuevo se envía al backend real: se agrega a `CAMPOS_SIN_BACKEND` y lo filtra `almaContratoInterceptor`.
4. El mock valida con lista cerrada, igual que el backend: campo desconocido responde `400`. Así el mock no esconde errores de contrato.
5. Datos de prueba ficticios y evidentes. Nunca datos del formulario de referencia.
6. Un PR por fase. Antes de editar, el agente presenta el plan de archivos a tocar y espera aprobación.
7. Cada fase termina con pruebas unitarias del bloque, lint y compilación en verde, y una nota de lo que quedó pendiente.
8. Si una ruta o constante de este documento no existe como se describe, el agente se detiene y lo reporta. No improvisa.
9. Se respetan los patrones existentes: borrador por paso en `sessionStorage` (que la Salida rápida borra), resumen de errores enfocable, fechas por selección.
10. Cada cambio de contrato se refleja en `docs/contratos/linea-alma/`.

### 5.2 Fases

Tamaños relativos (S, M, L). Son estimaciones sin haber visto el código.

| Fase | Objetivo | Variables | Tamaño | Depende de |
|---|---|---|---|---|
| F0 | Verificación de solo lectura | Ninguna | S | Nada |
| F1 | Banderas, catálogos en mock y alineación de códigos | V-51, V-53 (catálogo) | M | F0 |
| F2 | Caracterización ampliada | V-04 a V-16, V-18, V-28 a V-35 | M | F1 |
| F3 | Violencias, contexto y presunto ofensor | V-36 a V-50 | L | F1; contrato revisado por Backend |
| F4 | Evaluación y plan | V-23, V-54 a V-57 | M | F1 |
| F5 | Articulación: especialistas y «otra ¿cuál?» | V-52, V-53 | M | F1 |
| F6 | Lectura en el expediente (mock) y PDF | V-58, V-59 y todo lo anterior | M | F2 a F5 |
| F7 | Cierre: contratos, pruebas de extremo a extremo en demo, lista para Backend | Ninguna | S | F6 |

#### F0. Verificación (sin cambios de código)

Entrega una nota en `docs/` con:

- Confirmación de cada ruta de §8.3 del análisis del 4 de diciembre.
- Cómo está definida y dónde se lee la bandera `extensiones`.
- Estructura de `CAMPOS_CARACTERIZACION`: si admite visibilidad por perfil (APH o Psicología), campos condicionales y selectores en cascada.
- Cómo valida el mock de primer contacto y cómo se siembran los catálogos.
- Si el front ya consume `/maestros/*` en otros módulos y con qué servicio.
- Nombre real de la clave del presunto agresor en `PrimerContactoRequestDto`.
- Cómo se arma el borrador por paso y cómo lo limpia la Salida rápida.
- Qué pruebas existen para `primer-contacto` y `panel-derivaciones`.

**Criterio de aceptación:** la nota existe, lista las diferencias contra este plan y no hay archivos de código modificados.

#### F1. Banderas, catálogos y códigos

- Banderas por bloque (§4.3).
- Nombres nuevos en `NombreCatalogo` (`alma.types.ts`) y siembra en `mocks/alma-mock-seed.ts` desde el Anexo A.
- `destinos-internos` y `rutas-externas` del mock iguales a las listas de producto (A.8 y A.10).
- `DESTINOS_SIN_DERIVACION` pasa a `['NO_ACEPTA_NO_DECIDE', 'NO_APLICA']` (I-4).
- `DESTINOS_PELIGRO_INMINENTE` queda como está hasta que producto responda cuál línea 123 aplica.

**Criterio de aceptación:** con todas las banderas apagadas, la aplicación se comporta igual que antes; el mock devuelve cada catálogo del Anexo A con el número de opciones indicado; las pruebas existentes pasan.

#### F2. Caracterización ampliada

- Filas nuevas en `CAMPOS_CARACTERIZACION`. **Atención:** el componente lo comparten APH y Psicología. Los campos sensibles (sexo, orientación sexual, identidad de género, discapacidad, régimen, EPS) deben verse solo en el perfil de Psicología. Si la configuración no admite visibilidad por perfil, agregarla es parte de esta fase.
- Secciones plegables dentro del paso 2.
- Edad calculada en pantalla; no se envía.
- Sede, unidad académica y programa: visibles solo si el vínculo con la UdeA no es «Externo» ni «No tiene vínculo». Programa filtrado por unidad académica.
- «Otra ¿cuál?» en discapacidad: texto obligatorio solo si se elige «Otra».
- Los tres campos que hoy dependen de `extensiones` (`fechaNacimiento`, `identidadGenero`, `vinculoUniversidad`) pasan a la bandera `caracterizacionAmpliada`.

**Criterio de aceptación:** en la pantalla de APH no aparece ningún campo nuevo; en Psicología con la bandera encendida aparecen todos; con la bandera apagada no se envía ninguno; el borrador guarda y restaura los campos nuevos.

#### F3. Violencias, contexto y presunto ofensor

- Componente `tipologia-violencias`: pregunta de entrada, seis tipos con sí o no, y subtipos solo para los tipos marcados. Los 27 subtipos de violencia psicológica se muestran agrupados (los 8 «facilitados por nuevas tecnologías» bajo un subtítulo) y con buscador. «No aplica» excluye a los demás. Para los otros cinco tipos, el componente queda listo para recibir subtipos cuando producto entregue las listas.
- Componente `contexto-hechos`: ámbito, lugar, actividad misional (sí o no) y cuál (solo si es «sí»).
- Paso de presunto ofensor: se agrega vínculo con la UdeA y el texto «¿cuál?» cuando el vínculo con la víctima es «Otro».
- Los pasos 6 y 7 dependen de la pregunta de entrada (§4.2).
- «Dimensiones» pasa a llamarse «Componentes de atención» y lee el catálogo actualizado.

**Criterio de aceptación:** con «no» en la pregunta de entrada no se muestran ni se envían contexto ni ofensor; no se puede marcar un subtipo de un tipo en «no»; el resumen de errores enfoca los campos nuevos; los grupos de casillas usan `fieldset` y `legend`.

#### F4. Evaluación y plan

- Componente `evaluacion`: antecedentes (texto), diagnóstico principal (autocompletar por código o nombre contra el mock, con un subconjunto ficticio de CIE-10), tipo de diagnóstico, análisis (texto).
- El paso final cambia de etiqueta a «Plan, acuerdos y control». El campo sigue siendo `acuerdos`.

**Criterio de aceptación:** el diagnóstico solo acepta valores del catálogo; tipo de diagnóstico es obligatorio solo si hay diagnóstico; todo el paso es opcional.

#### F5. Articulación

- `panel-derivaciones`: sección nueva «Especialistas por convenio con Bienestar», con selección múltiple que crea una remisión por opción. Solo en perfil Psicología.
- Ruta externa: texto «¿cuál?» obligatorio cuando la entidad es «Otra».
- El aviso «llega a la bandeja de…» se muestra solo para los tres destinos que Violeta marca (EA, SPyB, UAD 3-4) y con redacción que no prometa lo que el servidor todavía no hace mientras B-16 esté abierto.
- Los campos de gestión por remisión (a quién se contactó, medio, respuesta, fecha, soporte) **no se construyen en esta fase**: Violeta no los define y dependen de la sesión con el equipo de atención.

**Criterio de aceptación:** una remisión a especialistas aparece en el listado del panel con su tipo; «Otra» sin texto no se guarda; APH no ve la sección nueva.

#### F6. Lectura en el expediente y PDF (mock)

- El mock de `/alma/casos/{numeroCaso}` devuelve el primer contacto completo.
- El expediente muestra una sección «Registro del primer contacto», de solo lectura, con los bloques diligenciados. Bloques vacíos no se muestran.
- El PDF incluye los bloques nuevos.

**Criterio de aceptación:** lo que se registra en el primer contacto se ve igual en el expediente; quien no tenga el permiso de notas clínicas no ve la sección.

#### F7. Cierre

- Contratos actualizados en `docs/contratos/linea-alma/`.
- Recorrido completo en demo, con y sin violencias.
- Lista de diferencias encontradas contra la Parte C, para entregar al Backend.

### 5.3 Instrucciones sugeridas para el agente

Bloque base, al inicio de cada sesión:

```text
Trabajas en casilda-frontend, módulo Línea Alma, submódulo Psicología.
Lee primero docs/plan-formulario-violeta-pendientes-psicologia-2026-12-04.md
(secciones 4, 5 y 6 y el Anexo A) y el CLAUDE.md del repositorio.
Reglas: solo front; todo detrás de bandera apagada en producción; el mock
valida con lista cerrada; datos ficticios; un PR por fase.
Antes de editar, muéstrame el plan de archivos y espera mi aprobación.
Si algo del plan no coincide con el código, detente y repórtalo.
```

Por fase:

```text
F0: Ejecuta la fase F0 del plan. Es de solo lectura. Entrega la nota de
verificación en docs/ y no modifiques código.

F1: Ejecuta la fase F1. Crea las banderas por bloque, siembra en el mock
los catálogos del Anexo A y alinea DESTINOS_SIN_DERIVACION con el código
del backend. Demuestra con pruebas que nada cambia con las banderas apagadas.

F2: Ejecuta la fase F2. Antes de agregar filas a CAMPOS_CARACTERIZACION,
confirma cómo se limita la visibilidad por perfil para que APH no vea los
campos sensibles. Si no existe ese mecanismo, propónlo primero.

F3: Ejecuta la fase F3 siguiendo el contrato de la sección 6. Construye
tipologia-violencias y contexto-hechos como componentes independientes,
reutilizables fuera del primer contacto.

F4: Ejecuta la fase F4. El diagnóstico usa un subconjunto ficticio de
CIE-10 en el mock; deja el servicio listo para un endpoint de búsqueda.

F5: Ejecuta la fase F5 en panel-derivaciones. No agregues campos de
gestión por remisión: están fuera de alcance hasta nueva definición.

F6: Ejecuta la fase F6. La lectura es solo contra el mock y respeta el
permiso de notas clínicas.

F7: Ejecuta la fase F7. Actualiza los contratos y lista las diferencias
contra la sección 7 del plan.
```

### 5.4 Qué bandera necesita qué del Backend

| Bandera | Fases de front | Se puede encender en producción cuando el Backend entregue |
|---|---|---|
| `caracterizacionAmpliada` | F2 | B-10 (bloque persona), B-11 y B-12 de sus catálogos, B-07 |
| `violencias` | F3 | B-10 (bloques violencias, contexto y agresor), B-11, B-07 |
| `evaluacion` | F4 | B-10 (bloque evaluación), B-13, B-07 |
| `remisionEspecialistas` | F5 | B-02 a B-06 y B-14 |

---

## 6. Parte B. Contrato propuesto

Es una **propuesta** para que el mock la implemente y el Backend la revise. Las claves nuevas siguen el estilo de las existentes. Las marcadas con (*) ya existen hoy.

### 6.1 Primer contacto ampliado

`POST /alma/psicologia/novedades/{id}/primer-contacto`

```json
{
  "consentimiento": { "...": "sin cambio (*)" },
  "persona": {
    "primerNombre": "Nombre (*)",
    "primerApellido": "Ficticio (*)",
    "telefonoPrincipal": "3000000000 (*)",
    "telefonoAdicional": "6040000000",
    "correoPersonal": "persona@ejemplo.test (*)",
    "departamento": "05",
    "municipio": "05001",
    "direccion": "Texto libre",
    "barrio": "Texto libre",
    "estrato": "3 (*)",
    "fechaNacimiento": "2000-01-01",
    "sexo": "CODIGO",
    "orientacionSexual": "CODIGO",
    "identidadGenero": "CODIGO",
    "estadoCivil": "CODIGO",
    "escolaridad": "CODIGO",
    "regimenSalud": "CODIGO",
    "eps": "CODIGO",
    "vinculoUniversidad": "ESTUDIANTE_PREGRADO",
    "sede": "CODIGO",
    "unidadAcademica": "CODIGO",
    "programa": "CODIGO",
    "discapacidad": "SIN_DISCAPACIDAD",
    "discapacidadOtra": null
  },
  "valoracionRiesgo": { "nivel": "MEDIO (*)", "descripcion": "... (*)" },
  "dimensiones": ["DUELOS", "ANSIEDAD"],
  "relacionadaConViolencias": true,
  "tipologiaViolencias": [
    { "tipo": "PSICOLOGICA", "subtipos": ["INTIMIDACION", "MANIPULACION"] }
  ],
  "contextoHechos": {
    "ambito": "PRESENCIAL",
    "lugar": "CODIGO",
    "enActividadMisional": true,
    "actividadMisional": "CODIGO"
  },
  "presuntoAgresor": {
    "nombres": "... (*)",
    "apellidos": "... (*)",
    "vinculo": "COMPANERO_TRABAJO (*)",
    "vinculoOtro": null,
    "vinculoUdea": "EXTERNO",
    "convivencia": false,
    "observaciones": "... (*)"
  },
  "evaluacion": {
    "antecedentes": "Texto",
    "diagnosticoPrincipal": "Z000",
    "tipoDiagnostico": "CODIGO",
    "analisis": "Texto"
  },
  "acuerdos": "... (*)",
  "proximoControl": "2026-12-15T10:00:00-05:00 (*)",
  "vincularA": "CASO_NUEVO (*)"
}
```

`presuntoAgresor` es un nombre provisional: la clave real se confirma en F0.

### 6.2 Reglas de validación

| Campo | Regla |
|---|---|
| Todos los campos nuevos | Opcionales, salvo `relacionadaConViolencias` cuando la bandera `violencias` está activa |
| `telefonoAdicional` | Mismo patrón del principal (`^\+?\d{7,15}$`) |
| `direccion`, `barrio` | Texto, máximo 150 y 80 |
| `fechaNacimiento` | Fecha no futura. La edad no se envía ni se guarda |
| `municipio` | Debe pertenecer a `departamento` |
| `sede`, `unidadAcademica`, `programa` | Solo si el vínculo no es `EXTERNO` ni `SIN_VINCULO`. `programa` debe pertenecer a `unidadAcademica` |
| `discapacidadOtra` | Obligatorio (3 a 100) solo si `discapacidad` es `OTRA` |
| `dimensiones` | Códigos activos del catálogo, sin repetidos |
| `tipologiaViolencias` | Solo si `relacionadaConViolencias` es `true`; entonces al menos un tipo. Tipo sin repetir. Cada subtipo debe pertenecer al tipo. `NO_APLICA` excluye otros subtipos |
| `contextoHechos`, `presuntoAgresor` | Solo si `relacionadaConViolencias` es `true`; si es `false` y llegan, `400` |
| `actividadMisional` | Obligatorio solo si `enActividadMisional` es `true` |
| `vinculoOtro` | Obligatorio (3 a 100) solo si `vinculo` es `OTRO` |
| `antecedentes`, `analisis` | Texto, 10 a 4000 |
| `diagnosticoPrincipal` | Código vigente del catálogo CIE-10 |
| `tipoDiagnostico` | Obligatorio solo si hay `diagnosticoPrincipal` |

Un tipo de violencia ausente de `tipologiaViolencias` se interpreta como «no».

### 6.3 Remisiones

| Recurso | Cambio propuesto |
|---|---|
| Catálogo `destinos-internos` | Las 7 opciones de A.8. Cada ítem con un atributo `grupo`: `INSTANCIA_INTERNA` o `CONVENIO_BIENESTAR` |
| Remisión a especialistas | Se registra como remisión interna cuyo destino es del grupo `CONVENIO_BIENESTAR` (5 opciones de A.9). Sin recurso ni endpoint nuevos |
| Ruta externa | Campo `entidadOtra` (3 a 100), obligatorio solo si `entidad` es `OTRA` |
| Catálogo `rutas-externas` | Las 15 opciones de A.10 |

Alternativa descartada para especialistas: un recurso propio con su endpoint. Duplicaría reglas de consentimiento, auditoría y seguimiento que la remisión interna ya tiene. Si producto define que estas remisiones tienen reglas distintas (por ejemplo, que no exigen consentimiento), se reevalúa.

### 6.4 Lectura

`GET /alma/casos/{numeroCaso}` devuelve, además de lo que ya define el mock, un objeto `primerContacto` con la misma forma del §6.1, visible solo con el permiso `alma.notasClinicas.consultar`.

---

## 7. Parte C. Pendientes y necesidades de Backend

Esta parte se puede entregar sola. Las rutas de archivos son las del análisis del 4 de diciembre (`casilda-backend` `main` en `b9a4cd4`). Tamaños relativos, estimados sin ver el código.

### 7.1 Bloqueos previos (ya identificados; nada de lo nuevo sirve sin ellos)

| ID | Necesidad | Dónde | Desbloquea | Tamaño |
|---|---|---|---|---|
| B-01 | Cargar un texto de consentimiento provisional en QA, con aval clínico y jurídico. El de Violeta puede servir de base, no tal cual (I-11) | `insert_catalogos_aph.sql` | Que lleguen novedades reales a la bandeja | S |
| B-02 | Permitir a `PROFESIONAL` y `COORDINADOR` registrar y consultar remisiones y rutas | `ROLES` y `puedeConsultarRutas` en `DerivacionInternaAlmaService` y `RutaExternaAlmaService`; `endpointrole` | Panel de remisiones en Psicología | M |
| B-03 | Aceptar `tipoContexto = CASO` | Los dos servicios de remisiones | Panel de remisiones en el expediente | M |
| B-04 | `POST .../seguimientos` para remisiones internas y externas, y `PATCH /derivaciones/internas/{id}` para cerrar | Controladores y servicios de remisiones | Novedades de gestión y cierre | M |
| B-05 | Constancias sin consentimiento ni motivo para `NO_ACEPTA_NO_DECIDE` y `NO_APLICA` | Validación de remisiones | Registrar que la persona no aceptó | S |
| B-06 | Catálogos `destinos-internos` y `rutas-externas` según lo que acuerde producto (propuesta: A.8 y A.10), y regla de peligro inminente con las líneas 123 definitivas | `catalogoalmaitem`, script SQL | Demo igual al servidor | S |
| B-07 | `GET /alma/casos/{numeroCaso}` con lectura del primer contacto (§6.4) | Controlador nuevo sobre `casopsicologia` y `primercontactopsicologia.datos` | Que lo registrado se pueda consultar. **Condición para encender cualquier bandera** | L |
| B-08 | Confirmar qué commit y qué scripts SQL están aplicados en QA | Despliegue | Saber contra qué se prueba | S |

### 7.2 Necesidades nuevas por el Formulario Violeta

| ID | Necesidad | Detalle | Dónde | Tamaño |
|---|---|---|---|---|
| B-10 | Ampliar la lista cerrada del primer contacto, por bloques | **Persona:** 19 claves nuevas (§6.1), de las cuales 3 ya las envía el front oculto (`fechaNacimiento`, `identidadGenero`, `vinculoUniversidad`). **Violencias:** `relacionadaConViolencias`, `tipologiaViolencias[]`, `contextoHechos`. **Agresor:** `vinculoUdea`, `vinculoOtro`. **Evaluación:** objeto `evaluacion` con 4 claves. Reglas en §6.2 | `CAMPOS`, `CAMPOS_PERSONA`, `CAMPOS_AGRESOR` en `ValidacionPrimerContactoPsicologia`; `validarDatos` de la atención para lo de persona | L |
| B-11 | Catálogos nuevos de Línea Alma | Subtipos de violencia psicológica (27), vínculo del ofensor con la UdeA (14), vínculo ofensor y víctima (pasa de 15 a 18), componentes de atención (18, sustituyen `DIM_01…15`), especialistas por convenio (5), y los que producto defina: tipo de diagnóstico, ámbito del hecho, estado civil, escolaridad, sexo | `catalogoalmaitem` y `CatalogoAlmaService.CATALOGOS`; script SQL manual | M |
| B-12 | Verificar el contenido de los maestros reutilizables contra el Anexo A y reportar diferencias | `identidades-genero`, `orientaciones-sexuales`, `tipo-discapacidad`, `campus`, `unidades-academicas`, `programas`, `regimenes`, `eps`, `tipos-violencia`, `modalidades-violencia`, `lugares-ocurrencia`, `actividades-misionales`, `vinculos-udea`. Confirmar también si `programas` filtra por unidad académica | `MaestroController` | S |
| B-13 | Catálogo CIE-10 con búsqueda | `GET` paginado por código o nombre. Verificar primero si ya existe en otro módulo de CASILDA | Por definir | M |
| B-14 | Remisión a especialistas por convenio | Atributo `grupo` en los ítems de `destinos-internos` y 5 filas nuevas (§6.3). Definir si exigen consentimiento como las demás | `catalogoalmaitem`, `DerivacionInternaAlmaService` | S |
| B-15 | Campos «¿cuál?» | `entidadOtra` en ruta externa; `vinculoOtro` y `discapacidadOtra` van en B-10 | `RutaExternaAlmaService` | S |
| B-16 | Entrega de la remisión a la bandeja de destino para EA, SPyB y UAD 3-4 | Violeta lo da por hecho (I-1). Toca tres módulos más y hoy no tiene contrato. **Propuesta:** fase aparte; mientras tanto, registro y aviso | `DerivacionInternaAlma` y los tres módulos | L |
| B-17 | Completar o corregir el registro después del primer contacto | Solo si producto aprueba la alternativa 3 del §4.1 en su segunda etapa. Requiere auditoría de cambios sobre registro clínico | Sobre el caso | L |
| B-18 | Permisos de lectura de los bloques nuevos | Todo lo de §6.1 bajo `alma.notasClinicas.consultar`. Nada viaja al destino de la remisión por defecto (§4.6) | `endpoint`, `endpointrole` | S |
| B-19 | Decidir si la tipología de violencias necesita reportes | **Hipótesis:** producto va a pedir conteos por tipo y subtipo. Si es así, definir desde ya si basta consultar el JSONB con índice o se necesitan tablas | `primercontactopsicologia` | Por definir |

### 7.3 Orden sugerido para Backend

1. B-08 y B-01: sin ellos no hay cómo probar.
2. B-02, B-03, B-05, B-06: articulación mínima funcionando para Psicología.
3. B-07: lectura.
4. B-04 y B-14, B-15: seguimiento de remisiones y especialistas.
5. B-12, B-11 y B-10 por bloques, en el orden en que el front los vaya cerrando: persona, violencias, evaluación (con B-13).
6. B-16 y B-17, cuando producto confirme alcance.

### 7.4 Restricciones que el Backend debe tener presentes

- **Salida coordinada.** `comprobarObjeto` responde `400` ante un campo desconocido. El front no enciende una bandera hasta que el bloque correspondiente de B-10 esté desplegado.
- **Permisos por script.** `endpoint` y `endpointrole` se cargan con SQL manual; un script sin ejecutar en QA se ve como `403`. Cada entrega debe decir qué scripts trae.
- **Sin migración de columnas.** Todo lo de B-10 va en `primercontactopsicologia.datos` (JSONB).
- **Códigos.** Los del Anexo A son provisionales. Si el Backend define otros, el front los adopta; lo que no puede pasar es que cada lado tenga los suyos.

---

## 8. Preguntas para producto

Siguen abiertas las 8 preguntas del análisis del 4 de diciembre. El cruce con Violeta responde parcialmente dos: la 2 (Violeta dice que la remisión llega a bandeja en tres destinos) y la 4 (Violeta trae las dos listas). Y agrega estas:

| # | Pregunta | Qué desbloquea |
|---|---|---|
| P-1 | ¿Se capturan IPS, ámbito, protocolo, estado, CUPS y religión? Recomendación: no | Alcance de F2 |
| P-2 | ¿Componentes de atención reemplaza a dimensiones de salud mental? | F3 y B-11 sin cambio de contrato |
| P-3 | ¿Los bloques de violencias son condicionales, como se propone en §4.2? | Diseño de F3 |
| P-4 | ¿Cuáles son los subtipos de violencia sexual, física, económica, por prejuicio e institucional? | F3 completa |
| P-5 | ¿Cuáles son las opciones de las 16 variables de las que solo hay un valor de ejemplo (§A.11)? | Catálogos de F2, F3 y F4 |
| P-6 | ¿Discapacidad es de selección única o múltiple? **Respondida el 2026-12-11: múltiple** (`persona.discapacidades: string[]`, BE-PP-01 de `pedidos-backend-postrevision-2026-12-11.md`) | F2 |
| P-7 | ¿La psicóloga de Línea Alma registra diagnóstico CIE-10? ¿Es obligatorio? | F4 y B-13 |
| P-8 | ¿«Plan» y «acuerdos» son un solo campo? | F4 |
| P-9 | ¿Las remisiones a especialistas por convenio exigen consentimiento y seguimiento como las internas? | F5 y B-14 |
| P-10 | ¿La psicóloga puede completar o corregir el registro después del primer contacto? | B-17 |
| P-11 | ¿Se necesitan reportes por tipología de violencias? | B-19 |
| P-12 | ¿Hay una versión anonimizada del formulario para el equipo técnico? | §2 |

---

## 9. Secuencia y tareas

Fechas por acordar en la sesión de planeación. El orden sí está propuesto.

| # | Acción | Responsable | Fecha | Resultado esperado |
|---|---|---|---|---|
| 1 | Retirar el `.docx` de cualquier carpeta compartida con el agente o el repositorio | Frontend | Antes de F0 | Sin datos personales en el flujo de desarrollo |
| 2 | Revisar y aprobar este plan | Frontend, Backend y producto | Por acordar | Plan aprobado o ajustado |
| 3 | Ejecutar F0 con el agente | Frontend | Por acordar | Nota de verificación y diferencias contra el plan |
| 4 | Responder P-1 a P-6 | Producto | Antes de F2 | Alcance cerrado de caracterización y violencias |
| 5 | Revisar el contrato de la Parte B | Backend | Antes de F3 | Contrato aprobado en `docs/contratos/linea-alma/` |
| 6 | Ejecutar F1 y F2 | Frontend | Por acordar | Catálogos y caracterización en demo |
| 7 | Cerrar B-08, B-01, B-02, B-03, B-05, B-06 | Backend | Por acordar | Psicóloga registra remisiones sin `403` |
| 8 | Ejecutar F3, F4 y F5 | Frontend | Por acordar | Formulario completo en demo |
| 9 | Validar la demo con el equipo de atención y levantar los campos de gestión por remisión | Producto | Después de F5 | Lista cerrada para la alternativa B del análisis |
| 10 | Cerrar B-07 | Backend | Por acordar | Lectura del primer contacto |
| 11 | Ejecutar F6 y F7 | Frontend | Por acordar | Lectura en expediente y lista de diferencias |
| 12 | Cerrar B-10 a B-15 por bloques y encender banderas en QA | Backend y Frontend | Por acordar | Bloques funcionando contra el servidor |

---

## 10. Lo que no se verificó

- **El código.** No se abrió ningún repositorio. Todo lo que este plan dice de archivos, constantes y reglas viene del análisis del 4 de diciembre. Por eso la fase F0 es obligatoria.
- **El documento de brecha del 30 de noviembre.** La clasificación de §3.2 es propia. Coincide en el total de faltantes (41) pero puede diferir campo por campo.
- **El contenido de los maestros compartidos.** Se asume que existen; no que coincidan con el Anexo A (B-12).
- **Los códigos reales del backend** para los 13 destinos externos del hotfix y los 15 vínculos de agresor. Los del Anexo A son propuestas para el mock.
- **Las listas completas** de 16 variables (§A.11) y los subtipos de cinco tipos de violencia.
- **Si los datos del `.docx` son reales.** Se tratan como si lo fueran.
- **Los tamaños.** Son relativos y sin base en el código.
- **Requisitos legales** sobre registro clínico y datos sensibles. Lo señalado en §4.6 es un criterio de diseño; la definición es del equipo clínico y jurídico.

---

## Anexo A. Catálogos extraídos del Formulario Violeta

Sin datos personales. Los códigos son **propuestas para el mock**; donde el backend ya tenga un código, se usa el del backend. Total: 137 opciones en 9 listas (A.3 se deriva de los encabezados y no cuenta en el total).

### A.1 Vínculo de la persona con la UdeA (18)

| Código | Etiqueta |
|---|---|
| `CONTRATISTA_CIS` | Contratista CIS |
| `CONTRATISTA` | Contratista |
| `DOCENTE_VINCULADO` | Docente vinculado |
| `DOCENTE_OCASIONAL` | Docente ocasional |
| `DOCENTE_CATEDRA` | Docente cátedra |
| `DOCENTE_CATEDRA_50` | Docente cátedra 50 |
| `EGRESADO` | Egresado |
| `EMPLEADO_ADMINISTRATIVO` | Empleado administrativo |
| `ESTUDIANTE_PREGRADO` | Estudiante de pregrado |
| `ESTUDIANTE_POSGRADO` | Estudiante de posgrado |
| `ESTUDIANTE_TECNOLOGIA` | Estudiante de tecnología |
| `EXTERNO` | Externo |
| `JUBILADO` | Jubilado |
| `PENSIONADO` | Pensionado |
| `PERSONAL_NO_DOCENTE` | Personal no docente |
| `PRESTADOR_SERVICIOS` | Prestador de servicios |
| `OTRO` | Otro |
| `SIN_VINCULO` | No tiene vínculo con la universidad |

### A.2 Discapacidad (15)

| Código | Etiqueta |
|---|---|
| `SIN_DISCAPACIDAD` | No tiene discapacidad |
| `CIEGA` | Persona ciega |
| `BAJA_VISION` | Persona con baja visión |
| `SORDO_ORALIZADO` | Persona sordo-oralizado |
| `HIPOACUSIA` | Persona con hipoacusia |
| `MIEMBROS_SUPERIORES` | Persona con compromiso en miembros superiores |
| `MIEMBROS_INFERIORES` | Persona con compromiso en miembros inferiores |
| `MIEMBROS_SUPERIORES_INFERIORES` | Persona con compromiso en miembros superiores e inferiores |
| `INTELECTUAL` | Discapacidad intelectual |
| `PSICOSOCIAL` | Discapacidad psicosocial |
| `MULTIPLE` | Discapacidad múltiple |
| `TALLA_BAJA` | Talla baja |
| `SORDOCEGUERA` | Sordoceguera |
| `SORDOSENANTE` | Persona sordoseñante |
| `OTRA` | Otra ¿cuál? (abre texto) |

### A.3 Tipos de violencia (6, derivados de los encabezados)

`PSICOLOGICA`, `SEXUAL`, `FISICA`, `ECONOMICA_PATRIMONIAL`, `POR_PREJUICIO`, `INSTITUCIONAL`. Cada uno se responde sí o no.

### A.4 Subtipos de violencia psicológica (27)

| Código | Etiqueta |
|---|---|
| `CONSTRENIMIENTO_ILEGAL` | Constreñimiento ilegal |
| `LENGUAJE_MISOGINO_SEXISTA_ODIO` | Lenguaje misógino, sexista o discursos de odio |
| `ABUSO_PODER_CONFIANZA` | Abuso de poder y/o confianza |
| `ACCION_DEGRADANTE` | Acción que degrade a la otra persona |
| `OMISION_DEGRADANTE` | Omisión que degrade a la otra persona |
| `ACCION_CONTROL` | Acción que busque controlar los comportamientos, creencias o decisiones de otra persona |
| `OMISION_CONTROL` | Omisión que busque controlar los comportamientos, creencias o decisiones de otra persona |
| `INTIMIDACION` | Intimidación |
| `MANIPULACION` | Manipulación |
| `AMENAZA_DIRECTA` | Amenaza directa |
| `AMENAZA_INDIRECTA` | Amenaza indirecta |
| `HUMILLACION` | Humillación |
| `AISLAMIENTO` | Aislamiento |
| `INJURIA` | Injuria |
| `CALUMNIA` | Calumnia |
| `INJURIA_VIA_DE_HECHO` | Injuria por vía de hecho |
| `VIOLENCIA_EPISTEMICA` | Violencia epistémica |
| `TEC_INFORMACION_PRIVADA` | Facilitada por nuevas tecnologías: acceso, uso, control, manipulación, intercambio o publicación no autorizada de información privada y datos personales |
| `TEC_SUPLANTACION_IDENTIDAD` | Facilitada por nuevas tecnologías: suplantación y robo de identidad |
| `TEC_VIGILANCIA_MONITOREO` | Facilitada por nuevas tecnologías: actos de vigilancia y monitoreo |
| `TEC_CIBERHOSTIGAMIENTO` | Facilitada por nuevas tecnologías: ciberhostigamiento o ciberacecho |
| `TEC_CIBERACOSO` | Facilitada por nuevas tecnologías: ciberacoso |
| `TEC_CIBERBULLYING` | Facilitada por nuevas tecnologías: ciberbullying |
| `TEC_SLUTSHAMING` | Facilitada por nuevas tecnologías: slutshaming |
| `TEC_ATAQUES_GRUPOS_MUJERES` | Facilitada por nuevas tecnologías: ataques a grupos, organizaciones o comunidades de mujeres |
| `OTRA_CONDUCTA` | Otra conducta que implique un perjuicio a la salud psicológica, autodeterminación o al desarrollo personal |
| `NO_APLICA` | No aplica (excluye a las demás) |

### A.5 Componentes de atención (18)

| Código | Etiqueta |
|---|---|
| `ADHERENCIA_TRATAMIENTO` | Adherencia al tratamiento |
| `ADICCIONES` | Adicciones |
| `ALTERACIONES_COMPORTAMIENTO` | Alteraciones del comportamiento |
| `ALTERACIONES_NEUROLOGICAS` | Alteraciones neurológicas |
| `ANSIEDAD` | Ansiedad |
| `DEPRESION` | Depresión |
| `DUELOS` | Duelos |
| `ESQUIZOFRENIA_PSICOTICOS` | Esquizofrenia y otros trastornos psicóticos |
| `IDEACION_CONDUCTA_SUICIDA` | Ideación/conducta suicida |
| `PERSONA_DENUNCIADA_VBG` | Persona denunciada por VBG |
| `PROBLEMAS_ACADEMICOS` | Problemas académicos |
| `PROBLEMAS_GRUPO` | Problemas en el grupo |
| `SEXUALIDAD` | Sexualidad |
| `TRASTORNO_AFECTIVO_BIPOLAR` | Trastorno afectivo bipolar |
| `TRASTORNOS_ALIMENTICIOS` | Trastornos alimenticios |
| `TRASTORNOS_SUENO` | Trastornos del sueño |
| `VIOLENCIAS` | Violencias |
| `VIOLETA_TE_ORIENTA` | Violeta Te Orienta |

### A.6 Vínculo del presunto ofensor con la UdeA (14)

| Código | Etiqueta |
|---|---|
| `CONTRATISTA_CIS` | Contratista CIS |
| `CONTRATISTA_FUNDACION_UDEA` | Contratista Fundación UdeA |
| `DOCENTE` | Docente |
| `EGRESADO` | Egresado |
| `EMPLEADO_ADMINISTRATIVO` | Empleado administrativo |
| `ESTUDIANTE` | Estudiante |
| `EXTERNO` | Externo |
| `JUBILADO` | Jubilado |
| `PENSIONADO` | Pensionado |
| `PERSONAL_NO_DOCENTE` | Personal no docente |
| `PRESTADOR_SERVICIOS` | Prestador de servicios |
| `OTRO` | Otro |
| `NO_SABE` | No sabe |
| `SIN_VINCULO` | No tiene vínculo con la universidad |

### A.7 Vínculo del posible ofensor con la víctima (18, depurado)

El formulario repite «Otro» dos veces; aquí aparece una sola, con texto.

| Código | Etiqueta |
|---|---|
| `ABUELO_A` | Abuelo/a |
| `AMIGO_A` | Amigo/a |
| `COMPANERO_CLASE` | Compañero/a de clase |
| `COMPANERO_TRABAJO` | Compañero/a de trabajo |
| `CONOCIDO` | Conocido |
| `DESCONOCIDO` | Desconocido |
| `DOCENTE` | Docente |
| `EX_PAREJA` | Ex pareja amorosa |
| `HERMANO_A` | Hermano/a |
| `JEFE` | Jefe |
| `MADRE` | Madre |
| `OTRO_FAMILIAR` | Otro familiar |
| `PADRE` | Padre |
| `PAREJA` | Pareja amorosa |
| `TIO_A` | Tío/a |
| `SIN_VINCULO` | No tiene vínculo |
| `OTRO` | Otro ¿cuál? (abre texto) |
| `NO_APLICA` | No aplica |

### A.8 Remisiones y rutas internas (7)

Códigos tomados del backend según el análisis del 4 de diciembre.

| Código | Etiqueta | Nota del formulario |
|---|---|---|
| `EA` | Equipo de atención | Llega a la bandeja del módulo |
| `SPYB` | Seguridad a personas y bienes | Llega a la bandeja del módulo |
| `UAD` | Unidad de Asuntos Disciplinarios 3-4 | Llega a la bandeja del módulo |
| `PSICOORIENTACION_GENERO` | Psicoorientación con perspectiva de género | Hoy desactivado en el backend |
| `MASCULINIDADES` | Programa de masculinidades | Solo queda detallado; no tiene bandeja en CASILDA |
| `NO_ACEPTA_NO_DECIDE` | No acepta / no toma ninguna decisión en esta sesión | Constancia |
| `NO_APLICA` | No aplica | Constancia |

### A.9 Remisión a especialistas por convenio con Bienestar (5)

| Código | Etiqueta |
|---|---|
| `PSICOORIENTACION_PRESENCIAL` | Psicoorientación presencial |
| `PSICOORIENTACION_LINEA_BIENESTAR` | Psicoorientación Línea Bienestar Universitario |
| `TELEPSIQUIATRIA` | Telepsiquiatría |
| `REMISION_HAMA` | Remisión HAMA |
| `CARTA_DEL_MILLON` | Carta del millón |

### A.10 Remisiones y rutas externas (15)

| Código | Etiqueta |
|---|---|
| `CODIGO_FUCSIA` | Código Fucsia (ACV) |
| `COMISARIA_FAMILIA` | Comisaría de Familia (CDF) |
| `DEFENSORIA_PUEBLO` | Defensoría del Pueblo |
| `DUPLA_PSICOJURIDICA_MUJERES_MED` | Dupla psicojurídica, Secretaría Mujeres Medellín |
| `FISCALIA` | Fiscalía General de la Nación (FGN) |
| `GERENCIA_DIVERSIDADES_MED` | Gerencia de Diversidades Sexuales e Identidades de Género, Medellín |
| `INSPECCION_POLICIA` | Inspección de Policía |
| `LINEA_123_AGENCIA_MUJER_MED` | Línea 123 Agencia Mujer Medellín |
| `LINEA_123_MUJER_ANTIOQUIA` | Línea 123 Mujer Antioquia |
| `LINEA_122_FISCALIA` | Línea 122, Fiscalía |
| `LINEA_155_NACIONAL` | Línea 155, Nacional |
| `MODULO_DIVERSO_123_SOCIAL` | Módulo Diverso Línea 123 Social |
| `RUTA_SALUD` | Ruta de salud |
| `OTRA` | Otra ¿cuál? (abre texto) |
| `NO_ACEPTA_NO_DECIDE` | No acepta / no toma ninguna decisión en esta sesión |

### A.11 Variables sin lista de opciones en el formulario (16)

El documento solo muestra un valor de ejemplo. Hay que pedir la lista a producto o tomarla del maestro correspondiente.

| Variable | Fuente probable |
|---|---|
| Tipo de documento | Ya existe en CASILDA |
| Sexo (dos campos, I-6) | Catálogo por definir |
| Orientación sexual | `/maestros/orientaciones-sexuales` |
| Identidad de género | `/maestros/identidades-genero` |
| Régimen de salud | `/maestros/regimenes` |
| EPS | `/maestros/eps` |
| Estado civil | Por definir (sin valor en el formulario) |
| Escolaridad | Por definir (sin valor en el formulario) |
| Departamento y municipio | Por definir (¿existe maestro de división territorial?) |
| Sede o seccional | `/maestros/campus` |
| Facultad o unidad académica | `/maestros/unidades-academicas` |
| Programa | `/maestros/programas` |
| Ámbito en que ocurre el hecho | Por definir (el ejemplo es «Presencial») |
| Lugar de la experiencia | `/maestros/lugares-ocurrencia` (el ejemplo es «Fuera de la UdeA») |
| Actividad misional | `/maestros/actividades-misionales` (el ejemplo es «Extensión») |
| Tipo de diagnóstico | Por definir (el ejemplo es «En estudio») |
