# Línea Alma: brecha entre lo pedido y lo construido

> **Vigencia (2026-12-14):** histórico. Sirve como cruce con lo pedido por producto al 30 de noviembre; las preguntas que sigan abiertas están en el diagnóstico de brechas del 13 de diciembre de 2026. Índice de vigencia y contrato vigente: `README.md`, sección 0.

Psicología («Pendientes atención por psicología»), Recontactos y Mi agenda. Corte: 30 de noviembre de 2026.

## Cómo leer este documento

**Fuentes.** D1 = «Revisión de Flujos Línea Alma y revisión para ajustes» (texto y sus 13 capturas). D2 = «Formulario Violeta Te Orienta actualizado». D3 = `estado-actual-front-back-2026-11-30.md`.

**Citas.** D2 y D3 se citan por sección (§). D1 no tiene secciones numeradas más allá de dos ítems, así que uso estas anclas propias, en el orden del documento:

| Ancla | Parte de D1 | Capturas |
|---|---|---|
| D1-1 | «1. Conservar» (bloque Identificación) | 1 |
| D1-2 | «2. Pestaña "Nueva Atención"», hasta el panel de remisiones y las listas de APH | 2 a 9 |
| D1-3 | `/linea-alma/aph/remisiones`, «Tomar remisión» | 10 |
| D1-4 | «Bandeja de psicología», con sus listas de rutas internas y externas | 11 a 13 |

**Hecho, supuesto, vacío.** Todo lo que lleva cita es un hecho escrito en un documento. Lo que infiero va marcado como «Supuesto». Lo que ningún documento dice va marcado como «Vacío» y no lo relleno.

**Tres advertencias que condicionan todo lo demás.**

1. D3 se hizo leyendo código y «no se ejecutó nada contra QA» (D3, encabezado y §11). Cada «ya está» de este análisis significa «está en el código», no «funciona en QA».
2. D1 no tiene fecha. Sus capturas muestran 20 y 21 de noviembre de 2026 (capturas 5 y 13) y D3 corta el 30 de noviembre. Supuesto: D1 es anterior a D3. Lo respalda que D3 §9 ya habla de «campos de la revisión de flujos» implementados y ocultos en el front. Parte de lo que D1 pide puede estar ya hecho.
3. D2 es un formulario de referencia, no una lista de requerimientos. Ningún documento dice cuáles de sus campos debe capturar CASILDA ni en qué pantalla. Por eso en la sección C «falta» significa «no existe hoy», no «hay que construirlo». La decisión es la pregunta E-1.

**Dato sensible.** D2 trae diligenciados lo que parecen datos reales de una persona atendida (nombre, documento, teléfonos, dirección y relato de los hechos, en §1 y §7). No los reproduzco aquí. Conviene anonimizar ese archivo antes de seguir circulándolo.

---

## A. Resumen

D1 pide poco para estos tres submódulos y casi todo es pequeño. La distancia real está en otros dos frentes: lo que el formulario D2 captura y CASILDA no, y lo que el front muestra contra mock y el back no tiene.

**Psicología.** El flujo operativo está construido y alineado entre front y back: bandeja, tomar y liberar, detalle de la novedad, intentos, notificaciones y primer contacto (D3 §1). De las seis peticiones directas de D1-4, una ya está (el nombre de la bandeja), tres están parciales (datos de la persona en la novedad, rutas internas y rutas externas) y dos no se pueden evaluar con D3 (llegada de la remisión a otras bandejas y la etiqueta «Instancia interna»). En contenido la distancia es grande: de los 60 campos de D2, 4 existen igual, 13 existen con otro nombre, estructura u opciones, 2 no tienen equivalencia confirmada y 41 no existen. Faltan bloques enteros: tipología de violencias, diagnóstico CIE-10, caracterización, salud, discapacidad y contexto de los hechos. Además, el expediente (seguimientos, cierre y PDF) existe en el front contra mock y no existe en el back (D3 §7).

**Recontactos.** D1 y D2 no piden nada sobre recontactos. La distancia frente a producto no se puede medir. La distancia técnica es la mayor de los tres: el back ya está en `main` con otro contrato y la pantalla «falla tal como está» con el servidor real (D3 §1), con cuatro desfases bloqueantes (D3 §5.2, RC-1 a RC-4). Las tres decisiones abiertas de D3 §5.3 no encuentran respuesta en D1 ni en D2.

**Mi agenda.** D1 y D2 tampoco piden nada. D2 ni siquiera tiene «próximo control» ni recordatorio, que son los datos de los que vive la agenda. El front está completo contra mock y el back no tiene controlador ni servicio (D3 §6).

**Los tres ajustes de mayor impacto.**

1. **Backend del expediente** (`/alma/casos/*` y `motivos-cierre-psicologia`, D3 #4), con un contrato que resuelva antes cómo entran Diagnóstico, Análisis, Plan, Observaciones y Estado del caso de D2 §7. Condiciona la agenda completa, el enlace «Abrir el expediente» de recontactos y el paso posterior al primer contacto (D3 §7).
2. **Recontactos al contrato real del back** (D3 #1), una vez tomadas las tres decisiones de D3 §5.3. Es lo único que hoy rompe con el servidor aunque el back esté hecho.
3. **Datos de la persona y captura clínica según D2**: el `PATCH` de persona que pide D1-4 (D3 #9) y la ampliación del primer contacto. Es el mayor volumen de trabajo y depende de la pregunta E-1.

**Condición previa.** Sin texto de consentimiento «no llega ninguna novedad real a la bandeja» (D3 §9, #8). Nada de lo anterior se puede probar de punta a punta hasta resolverlo y confirmar qué hay desplegado en QA (D3 §11).

---

## B. Matriz de ajustes

**Criterio de filas.** Una fila por cada petición de D1 que toca a los tres submódulos. Los campos de D2 van agrupados por bloque funcional y remiten a las filas de la sección C, que sí va campo por campo. Las peticiones de D1 que son solo de APH están listadas al final de esta sección, sin fila.

**Estado.** Ya está, Parcial, No está, Está distinto o No evaluable (D3 no lo cubre).

**Tamaño.** Pequeño: texto, catálogo o campo simple, aunque toque los dos lados. Mediano: una sección de pantalla o un endpoint nuevo. Grande: modelo de datos nuevo, varios endpoints o un catálogo externo.

### Psicología

| ID | Qué pide producto | Estado según D3 | Falta en frontend | Falta en backend | Depende de | Tamaño |
|---|---|---|---|---|---|---|
| P-01 | Renombrar la bandeja: «Se recomienda cambiar nombre de esta bandeja por "Pendientes atención por psicología"» (D1-4). | **Ya está** en el nombre de la pantalla (D3 §2.1, tabla de rutas). Vacío: D3 no dice qué texto llevan las entradas de menú en `sidebar`, `horizontal-nav` y `CATALOGO_MODULOS`. El propio D3 la sigue llamando «Bandeja de Psicología» (§1, §4.1). | Verificar menú, migas y títulos. | Nada. | Ninguna. | Pequeño: solo textos. |
| P-02 | Datos de la persona en la novedad, entre «Intentos de contacto» y «Rutas y derivaciones», precargados y editables: «debe tener la opción de editar para actualizar excepto nombres e identificación» (D1-4, captura 11). | **Parcial.** Front: `DatosPersonaComponent` hecho y oculto con `extensiones: false` (D3 §1, §4.2). Back: `PATCH /psicologia/novedades/{id}/persona` no existe (D3 §3 fila 9, #9). Vacío: D3 no dice dónde va el bloque, qué campos trae ni si bloquea nombres e identificación. | Confirmar posición y bloqueo de nombres e identificación. Activar cuando exista el endpoint. | Crear el `PATCH` con lista cerrada de campos y rechazar nombres e identificación. | E-1, E-2, T-02, contrato. | Mediano: el componente existe; falta un endpoint y cerrar la lista de campos. |
| P-03 | Rutas internas de Psicología, 7 opciones (D1-4, «Remisiones y/o rutas internas acordadas»). D2 §6 lista 6. | **Parcial.** Back: `destinos-internos` con 7 opciones tras el PR #28 (D3 §9). Vacío: D3 no dice cuáles son. El código de «sin decisión» difiere: `NO_ACEPTA_NO_DECIDE` en el back, `SIN_DECISION` en el front (D3 §9, #12). | Adoptar el código acordado en `DESTINOS_SIN_DERIVACION` y en el mock. | Confirmar que las 7 opciones son las de D1-4. | D-1, E-7, E-3, D3 #12. | Pequeño: un catálogo y una constante. |
| P-04 | Que la remisión llegue a la bandeja de Equipo de atención, Seguridad a personas y bienes y UAD 3-4. Masculinidades «solo queda detallado; no es un actor de Casilda» (D1-4; D2 §6). | **No evaluable.** D3 solo dice que la derivación interna «sigue devolviendo `estado: "REGISTRADA"` y `fechaEnvio: null`» (§9). No cubre si llega a los otros módulos. | Vacío. | Vacío. | Lista G. | No estimable con lo que hay. |
| P-05 | Rutas externas de Psicología, 15 opciones (D1-4 y D2 §6, listas idénticas). | **Parcial.** `rutas-externas` se actualizó en el PR #28 (D3 §9), sin lista en D3. El back conserva `LINEA_123` y lo exige en peligro inminente; el front usa `LINEA_123_AGENCIA_MUJER` y `LINEA_123_MUJER_ANTIOQUIA` (D3 §9). D1 y D2 no tienen una «Línea 123» genérica. | Ajustar `DESTINOS_PELIGRO_INMINENTE` si cambia el código. | Ajustar la regla de `RutaExternaAlmaService` si se adoptan las dos líneas. | D-3, E-3, D3 #12. | Pequeño: es un acuerdo de códigos, aunque toca una regla del back. |
| P-06 | «Se recomienda cambiar "Dependencia" por "Instancia interna" (sub módulo remisiones)» (D1-4, capturas 12 y 13). | **No evaluable** con D3, que no describe etiquetas. Hecho: las capturas de D1 muestran «Dependencia*», «Derivar a una dependencia» y «Todavía no se ha derivado a ninguna dependencia». | Cambiar la etiqueta del campo. D1 solo nombra el campo: confirmar si aplica también al botón y al texto vacío. | Nada. | Ninguna. | Pequeño: texto. |
| P-07 | Identificación y contacto: documento, nombre, fecha de nacimiento, edad calculada, sexo, departamento y municipio, dirección, barrio, dos celulares, teléfono adicional, correo (D2 §1; C-01 a C-13). | **Parcial.** El primer contacto admite 8 campos de `persona`: los cuatro de nombre, `telefonoPrincipal`, `correoPersonal`, `ciudad` y `estrato` (D3 §4.4, PC-4). El back no admite `fechaNacimiento` ni en APH (D3 §9). | Agregar los campos que se aprueben. | Ampliar la lista cerrada (`comprobarObjeto`, D3 §2.2) y el modelo. | E-1. | Mediano: campos simples, pero en los dos lados y con lista cerrada. |
| P-08 | Salud y datos sociodemográficos: régimen, EPS o entidad según régimen, estado civil, escolaridad, religión, IPS, ámbito, protocolo, estado, antecedentes (D2 §1; C-14 a C-23). | **No está.** No figuran en el cuerpo admitido del primer contacto (D3 §4.4). | Sección nueva, con la dependencia régimen a EPS. | Campos y catálogos nuevos. | E-1, E-4. | Mediano: muchos campos y varios catálogos, sin lógica compleja. |
| P-09 | Consentimiento de psicología: texto y «¿Acepto libre, voluntaria y conscientemente la atención por psicología?» (D2 §2; C-25, C-26). | **Parcial.** El primer contacto admite `consentimiento` (D3 §4.4). Vacío: D3 no detalla su estructura ni qué texto se muestra. `textos-consentimiento` «sigue sin cargarse» (D3 §9). | Mostrar el texto aprobado. | Cargar el texto. | E-10. | Pequeño: el campo existe; falta el texto. |
| P-10 | «Atención de primera vez» Sí o No, y CUPS de primera vez o de control (D2 §1 y §2; C-24, C-27). | **No está** como campo. Supuesto: el sistema ya distingue primer contacto, seguimiento y recontacto por flujo. | Depende de la respuesta. | Depende de la respuesta. | E-4. | Pequeño si se deriva del flujo; mediano si es captura manual. |
| P-11 | Caracterización: sexo, orientación sexual, identidad de género, sede o seccional, facultad, programa (D2 §2; C-28 a C-33). | **No está** en Psicología. `identidadGenero` existe en el front de APH, oculto; el back no lo admite y no tiene el catálogo `identidades-genero` (D3 §9). | Campos y catálogos; programa depende de facultad. | Campos y catálogos. | E-1, E-4, T-02. | Mediano: seis campos y dos listas dependientes sin fuente definida. |
| P-12 | Vínculo de la víctima con la UdeA (18 opciones) y discapacidad (15) (D2 §3; C-34, C-35). | **No está** en Psicología. `vinculoUniversidad` existe en el front de APH, oculto; el back no lo admite ni tiene `vinculos-udea` (D3 §9). Discapacidad no aparece en D3. | Dos selectores. | Dos campos y dos catálogos. | E-1, T-02. | Pequeño: dos campos con catálogo. |
| P-13 | Tipología de violencias: seis tipos con Sí o No y 27 subtipos de violencia psicológica (D2 §4; C-36 a C-42). | **No está.** No figura en el cuerpo del primer contacto (D3 §4.4) ni en lo que el front espera de los seguimientos (D3 §7). | Sección nueva. | Campos, catálogo de subtipos y validación. | E-1, E-8. | Mediano: una sección y un catálogo; crece si llegan subtipos de las otras cinco violencias. |
| P-14 | Contexto de los hechos: ámbito, lugar de la experiencia, si ocurrió en actividades misionales y en cuál (D2 §5; C-43 a C-46). | **No está** en Psicología. `lugarOcurrencia` existe en el front de APH, oculto; el back no lo admite (D3 §9). | Cuatro campos. | Cuatro campos. | E-1, E-4, T-03. | Pequeño: campos simples. |
| P-15 | Componentes de atención, 18 opciones de selección múltiple (D2 §5; C-47). | **Está distinto.** El primer contacto captura `dimensiones` contra `dimensiones-salud-mental`, 15 códigos provisionales `DIM_01…DIM_15`; «falta la lista oficial (Q6)» (D3 §4.4, PC-5). | Cambiar catálogo y etiqueta si se confirma la equivalencia. | Cargar el catálogo. | E-6. | Pequeño: reemplazo de catálogo si son lo mismo. |
| P-16 | Presunto ofensor: vínculo con la UdeA (15), nombre en cuatro campos, vínculo con la víctima (15) (D2 §5; C-48 a C-50). | **Parcial.** El back admite `presuntoAgresor { nombres, apellidos, vinculo, convivencia, observaciones }` (D3 §4.4). `vinculos-agresor` tiene 15 opciones en el back y 8 en el mock (D3 §9). No hay vínculo con la UdeA. El nombre va en dos campos, no en cuatro. | Agregar vínculo con la UdeA; llevar el mock a 15. | Admitir el campo y su catálogo. | E-1. | Pequeño: un campo y un catálogo. |
| P-17 | «Remisión a especialistas en el marco de convenios con Bienestar», cinco casillas (D2 §6; C-52). | **No está.** D3 no lo menciona. Vacío: si alguna de las cinco vive en `destinos-internos`. | Depende de la respuesta. | Depende de la respuesta. | E-7. | Pequeño si es solo registro; no estimable si debe generar una remisión. |
| P-18 | Diagnóstico principal contra «CATÁLOGO CIE 10» y tipo de diagnóstico (En estudio, Confirmado) (D2 §7; C-54, C-55). | **No está.** | Buscador de diagnóstico y selector de tipo. | Catálogo CIE-10 y dos campos. | E-9. | Grande: catálogo externo extenso, con búsqueda y fuente por definir. |
| P-19 | Análisis y Plan, texto libre (D2 §7; C-56, C-57). | **Está distinto.** Hoy existen `valoracionRiesgo { nivel, descripcion }` y `acuerdos` (D3 §4.4). Vacío: ningún documento dice que sean equivalentes. | Renombrar o agregar, según respuesta. | Igual. | E-9. | Pequeño si es renombrar; mediano si se suman campos. |
| P-20 | Estado del caso: En seguimiento, Cerrado (D2 §7; C-58). | **Está distinto.** `casopsicologia` usa `ABIERTO`, `ACTIVO`, `EN_CIERRE`, `CERRADO` (D3 §2.2). El cierre no existe en el back (D3 §7). | Etiquetas de estado. | Definir estados en el contrato de `/casos/*`. | E-11, D3 #4. | Pequeño como etiqueta; va dentro del contrato de D3 #4. |
| P-21 | Observaciones con registro (Observación, Fecha, Usuario, Enviar) y acción «Agregar observación» (D2 §7; C-59, C-60). | **Está distinto.** El front tiene seguimientos con `valoracionRiesgo` obligatoria, `deseaContinuar`, `proximoControl` y recordatorio. El back no tiene nada (D3 §7). | Ajustar el formulario de seguimiento según respuesta. | `/casos/{numeroCaso}/seguimientos` y sus tablas. | E-11, D3 #4. | Grande: es el backend del expediente (tablas, endpoints y PDF). |

### Recontactos

| ID | Qué pide producto | Estado según D3 | Falta en frontend | Falta en backend | Depende de | Tamaño |
|---|---|---|---|---|---|---|
| R-01 | **Ningún requerimiento** en D1 ni en D2. El único dato relacionado es «Atención de primera vez» Sí o No (D2 §2). | **Está distinto.** Back implementado con otro contrato; cuatro desfases bloqueantes, RC-1 a RC-4 (D3 §5.2). | Lo que ya lista D3 en #1, #2, #6 y #13. | Nada, salvo que la decisión 1 de D3 §5.3 revierta el recontacto sobre caso cerrado. | Las tres decisiones de D3 §5.3. | Mediano: «hay que rehacer parte de la pantalla» (D3 §5). |

### Mi agenda

| ID | Qué pide producto | Estado según D3 | Falta en frontend | Falta en backend | Depende de | Tamaño |
|---|---|---|---|---|---|---|
| A-01 | **Ningún requerimiento** en D1 ni en D2. D2 no tiene «próximo control» ni recordatorio. | **Parcial.** Front completo contra mock; back inexistente (D3 §6). | D3 #14 (campos de fecha y estilo). | D3 #3: `GET /psicologia/agenda`. | D3 #4 para la agenda completa; E-5. | Mediano para la agenda mínima, que D3 §6 da como supuesto; grande con seguimientos y recordatorios. |

### Transversal (lo de APH que afecta a Psicología)

| ID | Qué pide producto | Estado según D3 | Falta en frontend | Falta en backend | Depende de | Tamaño |
|---|---|---|---|---|---|---|
| T-01 | Canal de ingreso: «Eliminar Medio Virtual y Presencial; las opciones son "WhatsApp" y "Telefónico"» (D1-2, captura 2). | **No evaluable.** D3 no lista los valores de `canalIngreso`, que la bandeja de Psicología muestra (D3 §4.1). | Mostrar los dos valores en la bandeja si cambian. | Catálogo de canal. | Ninguna. | Pequeño: catálogo. |
| T-02 | Datos que APH captura y Psicología debe recibir precargados: fecha de nacimiento, identidad de género, vínculo con la universidad (D1-2, captura 2; D1-4, «vienen precargados»). | **Parcial.** El front los tiene y los oculta con `extensiones: false`; el back «sigue sin admitirlos» (D3 §9). | Activarlos cuando el back los admita. | Admitir `fechaNacimiento`, `identidadGenero`, `vinculoUniversidad` y exponer `identidades-genero` y `vinculos-udea`. | Contrato. | Mediano: tres campos y dos catálogos en el back, más su paso a la novedad. |
| T-03 | «"Descripción de los hechos" cambia por "Motivo de consulta"» y lugar de ocurrencia opcional (D1-2, captura 4). | **Parcial.** `lugarOcurrencia` está oculto en el front y el back no lo admite (D3 §9). Vacío: etiquetas. Supuesto: Psicología ve ese texto en la novedad, que parte de la respuesta de APH (D3 §4.2). | Usar la misma etiqueta en la novedad. | Admitir `lugarOcurrencia`. | Ninguna. | Pequeño: etiqueta y un campo. |
| T-04 | «Triaje y derivación; se conserva como está actualmente» (D1-2, captura 6: 12, 24 y 48 horas). | **Ya está.** SLA de 12, 24 y 48 horas alineado entre front y back (D3 §4.1). | Nada. | Nada. | Ninguna. | Sin trabajo. |
| T-05 | «Nota de valoración APH», que «Psicología la verá como la nota de APH» (D1-2, captura 7). | **Ya está.** La novedad entrega `notasAph` (D3 §4.2). | Nada. | Nada. | Ninguna. | Sin trabajo. |
| T-06 | «Remisión a psicología con todos sus componentes como está diseñado a la fecha» (D1-2, captura 8). | **Parcial.** Implementado, pero sin texto de consentimiento «no se puede derivar a Psicología» (D3 §9, #8). | Nada. | Cargar el texto. | E-10. | Pequeño: cargar un texto; lo que tarda es su aprobación. |
| T-07 | «NO incluir Presunta persona agresora (opcional)» en el registro de APH (D1-2). | **Ya está** del lado de Psicología: `presuntoAgresor` se captura en el primer contacto (D3 §4.4). Vacío: D3 no dice si el formulario de APH lo muestra. | Verificar el formulario de APH. | Nada. | Ninguna. | Pequeño: verificación. |

### Peticiones de D1 que son solo de APH (sin fila)

De D1-1 y D1-2: conservar el bloque Identificación; renombrar la pestaña a «Registrar nueva atención»; cambiar «¿Desea registrar una solicitud?» por «¿Desea registrar una atención?»; textos de solicitud directa e indirecta (captura 3); títulos de sección según el tipo de solicitud; «Relación con la persona que requiere atención» con 16 opciones; teléfono y correo opcionales del solicitante; evidencias y adjuntos; «APH que atiende» y «Fecha y hora de atención» por defecto; panel de remisiones con seguimientos por remisión; listas de rutas internas y externas de APH. De D1-3: campos a diligenciar al «Tomar remisión».

Lo que D3 dice de ellas, como referencia: `parentescos-solicitante` tiene 16 opciones en el back, el mismo número que la lista de D1; `solicitante.correo` y `parentescoOtro` no los admite el back; evidencias, novedades y cierre de remisiones no tienen endpoints (D3 §9). Un hecho que sí toca a Psicología: la novedad no entrega `solicitante` (D3 §4.2), y ningún documento pide que Psicología lo vea.

### Bloques de los tres submódulos sin peticiones en D1 ni D2

Tomar y liberar, intentos de contacto (D1 solo los usa como referencia de posición en la captura 11), notificaciones, recontactos, agenda, motivos de cierre y PDF del expediente. Sus ajustes pendientes son solo los técnicos de D3 §10.

---

## C. Campos y catálogos

Comparación de los 60 campos de D2 contra lo que captura hoy Psicología. «Hoy» sale de D3 §4.4 (cuerpo del primer contacto), §7 (lo que el front espera de seguimientos y cierre, sin backend) y §9 (APH).

Estados: **Existe**, **Existe distinto** (otro nombre, estructura u opciones), **Sin equivalencia confirmada** y **Falta**.

| # | Campo en D2 | Opciones en D2 | Hoy en CASILDA | Estado |
|---|---|---|---|---|
| C-01 | Tipo de documento (§1) | Valor de ejemplo | Lo captura APH (D1-1, captura 1, «Conservar»). No está en `persona` del primer contacto. | Existe |
| C-02 | Número de documento (§1) | Valor de ejemplo | Lo captura APH. La bandeja filtra por `documento` (D3 §4.1). | Existe |
| C-03 | Nombre (§1) | Un solo campo | `primerNombre`, `segundoNombre`, `primerApellido`, `segundoApellido` (D3 §4.4, PC-4). | Existe distinto |
| C-04 | Fecha de nacimiento (§1) | Fecha | Oculto en el front de APH; el back no admite `fechaNacimiento` (D3 §9). | Falta |
| C-05 | Edad (§1) | «calculado por el sistema» | No aparece en D3. Depende de C-04. | Falta |
| C-06 | Sexo, identificación inicial (§1) | Femenino, Masculino, Intersexual, Tránsgenero, Prefiere no responder, Sin dato | No aparece en D3. | Falta |
| C-07 | Departamento / municipio (§1) | Valor de ejemplo | `ciudad` (D3 §4.4). Sin departamento. | Existe distinto |
| C-08 | Dirección (§1) | Texto | No aparece en D3. | Falta |
| C-09 | Barrio (§1) | Texto | No aparece en D3. | Falta |
| C-10 | Celular (§1) | Número | `telefonoPrincipal` (D3 §4.4). | Existe distinto |
| C-11 | Teléfono adicional (§1) | Número | No está en `persona` del primer contacto. | Falta |
| C-12 | Celular, segunda aparición (§1) | Número | No está en `persona` del primer contacto. | Falta |
| C-13 | Correo electrónico (§1) | Texto | `correoPersonal` (D3 §4.4). | Existe distinto |
| C-14 | Régimen de salud (§1) | Contributivo, Subsidiado, Especial o de Excepción | No aparece en D3. | Falta |
| C-15 | Estado civil (§1) | Soltero(a), Casado(a), Unión libre, Divorciado(a) / Separado(a), Viudo(a) | No aparece en D3. | Falta |
| C-16 | Escolaridad (§1) | Vacío: la celda no trae opciones | No aparece en D3. | Falta |
| C-17 | Religión (§1) | 12 opciones | No aparece en D3. | Falta |
| C-18 | EPS / Entidad administradora (§1) | 24 EPS si el régimen es contributivo o subsidiado; 5 entidades si es especial o de excepción | No aparece en D3. | Falta |
| C-19 | IPS (§1) | Un valor de ejemplo. Vacío: si es fijo o lista | No aparece en D3. | Falta |
| C-20 | Ámbito (§1) | «Ambulatorio». Vacío: si es fijo o lista | No aparece en D3. | Falta |
| C-21 | Protocolo (§1) | «Salud Mental». Vacío: si es fijo o lista | No aparece en D3. Nota: `protocolo` ya nombra otra cosa en los intentos de contacto (D3 §4.3). | Falta |
| C-22 | Estado (§1) | «Activo» | `casopsicologia` tiene estado `ACTIVO`, entre otros (D3 §2.2). Vacío: si es el mismo concepto. | Existe distinto |
| C-23 | Antecedentes (§1) | Texto | No aparece en D3. | Falta |
| C-24 | CUPS (§1) | 890208 primera vez; 890308 control o seguimiento | No aparece en D3. | Falta |
| C-25 | Consentimiento informado, texto (§2) | Texto completo de teleorientación por psicología | Campo `consentimiento` en el primer contacto (D3 §4.4). `textos-consentimiento` sin cargar (D3 §9). Vacío: qué texto se muestra hoy. | Existe distinto |
| C-26 | ¿Acepto libre, voluntaria y conscientemente la atención por psicología? (§2) | Sí, No | `consentimiento` (D3 §4.4). Vacío: su estructura y qué pasa si la respuesta es No. | Existe |
| C-27 | Atención de primera vez (§2) | Sí, No | No es un campo. Supuesto: se deduce del flujo. | Falta |
| C-28 | Sexo, segunda aparición (§2) | Las mismas 6 de C-06 | No aparece en D3. | Falta |
| C-29 | Orientación sexual (§2) | Asexual, Bisexual, Heterosexual, Homosexual, Lesbiana, Pansexual, Otra, Prefiere no responder, Sin dato | No aparece en D3. | Falta |
| C-30 | Identidad de género (§2) | Mujer cisgénero, Hombre cisgénero, Mujer trans, Hombre trans, No binaria, Prefiere no responder, Otra, Sin dato | Oculto en el front de APH; el back no lo admite ni tiene `identidades-genero` (D3 §9). Vacío: opciones del front. | Falta |
| C-31 | Sede o seccional (§2) | 25 opciones (22 campus, No aplica, Desconocido, Otro-a) | No aparece en D3. | Falta |
| C-32 | Facultad / Unidad Académica (§2) | «Lista de facultades, incluye no aplica». Vacío: la lista | No aparece en D3. | Falta |
| C-33 | Programa (§2) | «Lista de programas de acuerdo a facultad elegida». Vacío: la lista | No aparece en D3. | Falta |
| C-34 | Vínculo de la víctima con la UdeA (§3) | 18 opciones | Oculto en el front de APH (`vinculoUniversidad`); el back no lo admite ni tiene `vinculos-udea` (D3 §9). Vacío: opciones del front. | Falta |
| C-35 | Discapacidad (§3) | 15 opciones | No aparece en D3. | Falta |
| C-36 | Violencia psicológica (§4) | Sí, No | No está en el primer contacto (D3 §4.4). | Falta |
| C-37 | Subtipos de violencia psicológica (§4) | 27 opciones (ver C.1) | No aparece en D3. | Falta |
| C-38 | Violencia sexual (§4) | Sí, No. Sin subtipos en D2 | No aparece en D3. | Falta |
| C-39 | Violencia física (§4) | Sí, No. Sin subtipos en D2 | No aparece en D3. | Falta |
| C-40 | Violencia económica/patrimonial (§4) | Sí, No. Sin subtipos en D2 | No aparece en D3. | Falta |
| C-41 | Violencia por prejuicio (§4) | Sí, No. Sin subtipos en D2 | No aparece en D3. | Falta |
| C-42 | Violencia institucional (§4) | Sí, No. Sin subtipos en D2 | No aparece en D3. | Falta |
| C-43 | ¿En qué ámbito ocurre el hecho? (§5) | Ejemplo «Presencial». Vacío: la lista | No aparece en D3. | Falta |
| C-44 | Lugar de la experiencia (§5) | Ejemplo «Fuera de la UdeA» | En APH se llama «Lugar de ocurrencia» (D1-2, captura 4), `lugarOcurrencia`, oculto en el front y no admitido por el back (D3 §9). | Falta |
| C-45 | ¿Ocurrió en el desarrollo de actividades misionales? (§5) | Ejemplo «Sí» | No aparece en D3. | Falta |
| C-46 | ¿En cuál actividad misional? (§5) | Ejemplo «Extensión». Vacío: la lista | No aparece en D3. | Falta |
| C-47 | Componentes de atención (§5) | 18 opciones (ver C.2) | `dimensiones`, catálogo `dimensiones-salud-mental` con 15 códigos provisionales (D3 §4.4, PC-5). | Existe distinto |
| C-48 | Vínculo del presunto ofensor con la UdeA (§5) | 15 opciones | No está en `presuntoAgresor` (D3 §4.4). | Falta |
| C-49 | Nombre del posible ofensor/a (§5) | Primer nombre, segundo nombre, primer apellido, segundo apellido | `presuntoAgresor.nombres` y `.apellidos` (D3 §4.4). | Existe distinto |
| C-50 | Vínculo del posible ofensor/a con la víctima (§5) | 15 opciones, escritas como filas SQL de `vinculos-agresor` | `presuntoAgresor.vinculo`; catálogo con 15 opciones en el back, 8 en el mock (D3 §9). Vacío: D3 no lista las 15. | Existe |
| C-51 | Remisiones y/o rutas internas (§6) | 6 opciones | `destinos-internos` con 7 (D3 §9). Ver C.4. | Existe distinto |
| C-52 | Remisión a especialistas, convenios con Bienestar (§6) | Psicoorientación presencial, Psicoorientación Línea Bienestar Universitario, Telepsiquiatría, Remisión HAMA, Carta del millón | No aparece en D3. | Falta |
| C-53 | Remisiones y/o rutas externas (§6) | 15 opciones | `rutas-externas`, con diferencia de código en Línea 123 (D3 §9). Ver C.5. | Existe distinto |
| C-54 | Diagnóstico principal (§7) | «CATÁLOGO CIE 10» | No aparece en D3. | Falta |
| C-55 | Tipo de diagnóstico (§7) | En estudio, Confirmado | No aparece en D3. | Falta |
| C-56 | Análisis (§7) | Texto libre | Lo más cercano es `valoracionRiesgo.descripcion`. Ningún documento los equipara. | Sin equivalencia confirmada |
| C-57 | Plan (§7) | Texto libre | Lo más cercano es `acuerdos`. Ningún documento los equipara. | Sin equivalencia confirmada |
| C-58 | Estado del caso (§7) | En seguimiento, Cerrado | Caso: `ABIERTO`, `ACTIVO`, `EN_CIERRE`, `CERRADO` (D3 §2.2). Atención: entre otros, `EN_SEGUIMIENTO` y `CERRADO` (D3 §5.1). | Existe distinto |
| C-59 | Observaciones (§7) | Texto | Seguimientos en el front, sin backend (D3 §7). | Existe distinto |
| C-60 | Agregar observación y su registro (§7) | Columnas: Observación, Fecha, Usuario, Enviar | Seguimientos en el front; en el back solo `eventocasopsicologia` para creación, vinculación y reapertura (D3 §2.2). | Existe distinto |

**Conteo:** 4 existen, 13 existen distinto, 2 sin equivalencia confirmada, 41 faltan. De los 41, cuatro ya están en el front de APH detrás de `extensiones` (C-04, C-30, C-34, C-44).

### C.1 Tipología de violencias

Hoy no hay nada contra qué comparar: ni el primer contacto ni los seguimientos tienen tipología (D3 §4.4, §7). Lo que trae D2 §4:

Seis tipos con Sí o No: psicológica, sexual, física, económica/patrimonial, por prejuicio, institucional. Solo la psicológica trae subtipos.

Los 27 subtipos de violencia psicológica: constreñimiento ilegal; lenguaje misógino, sexista o discursos de odio; abuso de poder y/o confianza; acción que degrade a la otra persona; omisión que degrade a la otra persona; acción que busque controlar comportamientos, creencias o decisiones; omisión que busque controlarlos; intimidación; manipulación; amenaza directa; amenaza indirecta; humillación; aislamiento; injuria; calumnia; injuria por vía de hecho; violencia epistémica; ocho variantes «facilitadas por nuevas tecnologías» (acceso o publicación no autorizada de información privada; suplantación y robo de identidad; vigilancia y monitoreo; ciberhostigamiento o ciberacecho; ciberacoso; ciberbullying; slutshaming; ataques a grupos, organizaciones o comunidades de mujeres); otra conducta que implique perjuicio a la salud psicológica, la autodeterminación o el desarrollo personal; no aplica.

Vacío: subtipos de las otras cinco violencias.

### C.2 Componentes de atención frente a dimensiones

| D2 §5, «Componentes de Atención» (18) | CASILDA hoy (D3 §4.4, PC-5) |
|---|---|
| Adherencia al Tratamiento; Adicciones; Alteraciones del Comportamiento; Alteraciones Neurológicas; Ansiedad; Depresión; Duelos; Esquizofrenia y otros trastornos psicóticos; Ideación/Conducta Suicida; Persona denunciada por VBG; Problemas Académicos; Problemas en el Grupo; Sexualidad; Trastorno Afectivo Bipolar; Trastornos Alimenticios; Trastornos del sueño; Violencias; Violeta Te Orienta | `dimensiones-salud-mental`: 15 códigos provisionales `DIM_01` a `DIM_15`, sin nombres; «falta la lista oficial (Q6)» |

Hecho: son 18 contra 15 y D2 no usa la palabra «dimensiones». Vacío: si son el mismo catálogo.

### C.3 Diagnóstico

D2 §7 pide diagnóstico principal contra CIE-10 y tipo de diagnóstico (En estudio, Confirmado). CASILDA no tiene ninguno de los dos. Vacío: fuente del catálogo, si entra completo y si es obligatorio.

### C.4 Rutas internas

| Opción | D1-2, APH | D1-4, Psicología | D2 §6 |
|---|---|---|---|
| Equipo de atención (llega a su bandeja) | | Sí | Sí |
| Seguridad a personas y bienes (llega a su bandeja) | Sí | Sí | Sí |
| Unidad de Asuntos Disciplinarios 3-4 (llega a su bandeja) | | Sí | Sí |
| Psicoorientación con perspectiva de género | | Sí | |
| Programa de masculinidades (solo detallado) | Sí | Sí | Sí |
| Bienestar universitario de la facultad, escuela o instituto | Sí | | |
| No acepta / No toma ninguna decisión en esta sesión | | Sí | Sí |
| No aplica | | Sí | Sí |
| **Total** | 3 | 7 | 6 |

CASILDA hoy: `destinos-internos` con 7 opciones en el back (D3 §9). Coincide en número con D1-4; D3 no las lista. `destinos-internos-aph` no existe en el back y el front solo lo pide con `extensiones: true` (D3 §9).

### C.5 Rutas externas

D1-4 y D2 §6 traen las mismas 15: Código Fucsia (ACV); Comisaría de Familia; Defensoría del Pueblo; Dupla Psico jurídica de la Secretaría de Mujeres de Medellín; Fiscalía General de la Nación; Gerencia de Diversidades Sexuales e Identidades de Género de Medellín; Inspección de Policía; Línea 123 Agencia Mujer Medellín; Línea 123 Mujer Antioquia; Línea 122 Fiscalía; Línea 155 Nacional; Módulo Diverso Línea 123 Social; Ruta de salud; Otra ¿Cuál?; No acepta / No toma ninguna decisión en esta sesión.

D1-2 trae otra lista para APH, de 6: Comisaría de Familia; Fiscalía; Inspección de Policía; Procuraduría General de la Nación; Ruta de salud; Otra. La Procuraduría solo está en la lista de APH.

CASILDA hoy: `rutas-externas` actualizado por el PR #28, sin lista en D3; el back conserva `LINEA_123` y el front usa dos códigos (D3 §9). `rutas-externas-aph` no existe en el back.

### C.6 Seguimientos y cierre

| Tema | D2 §7 | CASILDA hoy (D3 §7; front contra mock, sin backend) |
|---|---|---|
| Registro posterior | Observación, Fecha, Usuario, Enviar | Seguimiento con `valoracionRiesgo` obligatoria, `deseaContinuar`, `proximoControl` y recordatorio por correo; contador de controles |
| Estado | En seguimiento, Cerrado | `ABIERTO`, `ACTIVO`, `EN_CIERRE`, `CERRADO` |
| Cierre | No trae motivo de cierre | `{ version, motivo, observacion }` con cinco motivos provisionales: `OBJETIVOS_CUMPLIDOS`, `PERSONA_NO_DESEA_CONTINUAR`, `REMITIDA_A_OTRO_SERVICIO`, `NO_CONTACTO`, `OTRO` |
| Tipo de consulta | CUPS de primera vez o de control | No existe |

### C.7 Lo que CASILDA captura y D2 no tiene

`valoracionRiesgo.nivel`, `estrato`, `presuntoAgresor.convivencia`, `presuntoAgresor.observaciones`, `proximoControl` y `vincularA` en el primer contacto (D3 §4.4); `deseaContinuar`, recordatorio por correo y motivo de cierre en lo que el front espera del expediente (D3 §7). Mi agenda depende por completo de `proximoControl` (D3 §6).

### C.8 Dos listas de vínculo con la UdeA

D2 usa 18 opciones para la víctima (§3) y 15 para el presunto ofensor (§5). No son la misma lista: la de la víctima separa cuatro tipos de docente y «Contratista CIS»; la del ofensor tiene un solo «Docente» y agrega «No sabe». Son dos catálogos.

---

## D. Contradicciones e inconsistencias

**Entre D1 y D2**

- **D-1. Psicoorientación.** D1-4 pone «Psicoorientación con perspectiva de género» como ruta interna de Psicología. D2 §6 no la tiene entre las internas y trae un bloque aparte, «Remisión a especialistas en el marco de convenios con Bienestar», con «Psicoorientación presencial» y «Psicoorientación Línea Bienestar Universitario». D1 no menciona ese bloque.

**Dentro de D1**

- **D-2. Dos juegos de listas.** D1 da una lista de rutas internas y externas para APH (3 y 6 opciones, D1-2) y otra para Psicología (7 y 15, D1-4). Supuesto: son listas por rol. El back tiene un solo `destinos-internos` y un solo `rutas-externas`; las variantes `-aph` no existen (D3 §9).
- **D-3. Línea 123.** El triaje, que D1 pide conservar, dice que peligro inminente «habilita activar a SPyB o a la Línea 123 de inmediato» (captura 6). La lista externa de APH de D1-2 no tiene ninguna Línea 123, y la de Psicología tiene tres variantes y ninguna genérica. El back exige el código genérico `LINEA_123` en peligro inminente; el front usa `LINEA_123_AGENCIA_MUJER` y `LINEA_123_MUJER_ANTIOQUIA` (D3 §9). Las listas de producto coinciden con el front, no con el back.
- **D-4. Canal.** La anotación de la captura 2 dice «Telefónica» y el texto dice «Telefónico». La pregunta se llama «medio por donde llegó» en la captura y «canal por el que llegó» en el texto.

**Dentro de D2**

- **D-5. Campos repetidos.** «Sexo» aparece en §1 y en §2 con las mismas opciones. «Celular» aparece dos veces en §1. Hay «Estado: Activo» en §1 y «Estado del caso: En seguimiento / Cerrado» en §7.
- **D-6. Nombre antiguo.** El título dice que Violeta Te Orienta ahora se llama Línea Alma, pero «Violeta Te Orienta» sigue como opción de Componentes de Atención (§5) y el plan de ejemplo habla de «Ruta Violeta» (§7).
- **D-7. Códigos de `vinculos-agresor`.** La lista de §5 viene como filas SQL. Dos códigos rompen el patrón de los demás: `'AMIGO /AMIGA'` y `'NO TIENE VINCULO'`, con espacios, y falta una coma tras la fila `OTRO`. Supuesto: si el PR #28 las cargó tal cual, esos códigos están así en el back. D3 solo confirma que son 15.

**Entre D1 y D3**

- **D-8. Nombres editables.** D1-4 pide que los datos de la persona se editen «excepto nombres e identificación». El primer contacto del back admite los cuatro campos de nombre y el front los envía (D3 §4.4, PC-4).
- **D-9. Dónde se editan.** D1-4 pone la edición en la novedad, antes del primer contacto. El back solo recibe datos de persona dentro del primer contacto; el `PATCH` de la novedad no existe (D3 #9).
- **D-10. El bloque que producto no vio.** D3 dice que `DatosPersonaComponent` está hecho y se oculta solo con `extensiones: false`, y que demo tiene `extensiones: true` (§2.1). D1 revisa sobre `browser-rho-two.vercel.app` y aun así pide el bloque. Supuesto: la revisión es anterior al componente, o el bloque está en otra posición, o ese despliegue no corre con la configuración de demo. Hay que verificarlo antes de estimar P-02.
- **D-11. Alcance del renombrado.** D1-4 pide renombrar la bandeja. D3 ya muestra la pantalla con el nombre nuevo (§2.1) pero sigue diciendo «Bandeja de Psicología» y «submódulo Psicología» en el resto. La solicitud de este análisis habla del submódulo renombrado. Vacío: si el nombre nuevo aplica a la pantalla, a la entrada de menú o al submódulo entero.
- **D-12. «Como está diseñado».** D1-2 da por buena la «Remisión a psicología» tal como está. Con el back real esa remisión no se puede hacer mientras falte el texto de consentimiento (D3 §9). Supuesto: producto revisó sobre mocks, donde sí funciona (D3 §2.1).
- **D-13. Módulo fuera de revisión.** D1-2 manda tomar «APH que atiende» y «Fecha y hora de atención» de `/linea-alma/atencion-pr`. D3 §11 declara ese módulo antiguo fuera de su revisión.

**Entre D2 y D3**

- **D-14. Componentes y dimensiones.** 18 componentes con nombre en D2; 15 dimensiones sin nombre en CASILDA (C.2).
- **D-15. Estados.** Dos en D2, cuatro en `casopsicologia` (C.6).
- **D-16. Observación y seguimiento.** D2 registra una observación simple. El front exige en cada seguimiento una valoración de riesgo que D2 no tiene en ninguna parte (C.6, C.7).
- **D-17. Evaluación.** D2 usa Diagnóstico, Análisis y Plan. CASILDA usa valoración de riesgo (nivel y descripción) y acuerdos. Ningún documento los cruza.
- **D-18. Agenda sin origen en el formulario.** Mi agenda vive de `proximoControl` y de recordatorios (D3 §6). D2 no tiene ninguno de los dos.
- **D-19. Nombre del ofensor.** Cuatro campos en D2 §5; dos en el back (D3 §4.4).
- **D-20. Términos.** «Presunto ofensor» y «posible ofensor/a» en D2; «Presunta persona agresora» en D1-2; `presuntoAgresor` y `vinculos-agresor` en el código. «Lugar de la experiencia» en D2; «Lugar de ocurrencia» en D1 y en el código.

**Dentro de D3**

- **D-21. Quién ve «Todo el equipo».** §6 dice que hoy lo ven COORDINADOR y ADMIN. §8 dice que en la práctica solo ADMIN entra a Psicología. Con la configuración actual, COORDINADOR no llega a la agenda.

---

## E. Preguntas que bloquean ajustes

Las tres decisiones de recontactos de D3 §5.3 siguen abiertas y bloquean R-01. No las repito: D1 y D2 no las responden.

**Para producto**

**E-1. ¿Qué campos de D2 entran a CASILDA y en qué pantalla se captura cada uno?** Desbloquea P-02, P-07, P-08, P-11 a P-14 y P-16. Opciones: (a) todos los de D2; (b) un subconjunto que producto marque sobre la tabla C; (c) solo los que ya existen, más tipología y diagnóstico. En cualquier caso hay que decir si cada campo va en «datos de la persona» de la novedad, en el primer contacto o en los seguimientos.

**E-2. ¿Los nombres se pueden corregir en el primer contacto?** Desbloquea P-02 y resuelve D-8. Opciones: (a) no se editan en ningún punto, y se retiran los cuatro campos de nombre del cuerpo del primer contacto; (b) no se editan en la novedad pero sí en el primer contacto, como hace hoy el back.

**E-3. ¿APH y Psicología ven listas de rutas distintas, y qué Línea 123 se activa en peligro inminente?** Desbloquea P-03, P-05 y D3 #12; resuelve D-2 y D-3. Opciones para las listas: (a) un catálogo único, como el back hoy; (b) uno por rol, como las escribe D1. Opciones para Línea 123: (a) el código genérico del back; (b) las dos líneas de D1 y D2, cambiando la regla del back.

**E-4. Listas y valores que D2 no trae.** Desbloquea P-08, P-10, P-11 y P-14. Faltan las opciones de escolaridad, facultad, programa, ámbito del hecho y actividad misional. Falta saber si IPS, Ámbito y Protocolo son valores fijos o listas, si «Sexo» es un campo o dos, y si «Atención de primera vez» y CUPS los marca la profesional o los deduce el sistema. Opciones por cada uno: producto entrega la lista, o el campo queda fuera de esta fase.

**E-5. ¿La agenda necesita recordatorio por correo?** Desbloquea el alcance de A-01 y de D3 #3. Opciones: (a) agenda mínima con próximo control, sin recordatorio; (b) con recordatorio, que exige seguimientos y envío de correo en el back.

**Para el equipo de atención**

**E-6. ¿Los 18 «Componentes de atención» son la lista oficial de dimensiones?** Desbloquea P-15 y el punto Q6 que D3 deja abierto en PC-5. Opciones: (a) sí, reemplazan los 15 provisionales; (b) no, son otro campo y la lista de dimensiones sigue pendiente. En ambos casos, si «Violeta Te Orienta» sigue siendo una opción.

**E-7. ¿Dónde va la psicoorientación y qué es «Remisión a especialistas»?** Desbloquea P-03 y P-17; resuelve D-1. Opciones: (a) «Psicoorientación con perspectiva de género» es ruta interna y el bloque de especialistas no entra; (b) entra el bloque de D2 con sus cinco casillas, como registro; (c) ambos. Si entra el bloque: solo se registra, o genera una remisión a alguien.

**E-8. Tipología de violencias.** Desbloquea P-13. Opciones: (a) las otras cinco violencias quedan solo con Sí o No; (b) el equipo entrega sus subtipos. Y si la tipología se registra una vez en el primer contacto o se puede actualizar en los seguimientos.

**E-9. Diagnóstico, Análisis y Plan.** Desbloquea P-18, P-19 y el contrato de D3 #4; resuelve D-17. Para CIE-10: (a) catálogo completo; (b) un subconjunto que el equipo defina; y de dónde sale. Para Análisis y Plan: (a) son valoración de riesgo y acuerdos con otro nombre; (b) los reemplazan; (c) se suman.

**E-10. ¿El texto de consentimiento de D2 §2 es la versión oficial?** Desbloquea P-09, T-06 y D3 #8. Opciones: (a) sí, y sirve para la derivación de APH y para Psicología; (b) sirve solo para Psicología y el de APH sigue pendiente; (c) no es oficial, y se carga uno provisional en QA como propone D3 §12. Es un texto legal: debe pasar por quien lo apruebe.

**E-11. Observaciones, estados y cierre.** Desbloquea P-20, P-21 y D3 #4; resuelve D-15 y D-16. Opciones para observaciones: (a) son los seguimientos del front, con valoración de riesgo y próximo control; (b) son un registro simple aparte. Hay que aclarar qué hace «Enviar». Para estados: cómo se corresponden los dos de D2 con los cuatro del back. Para cierre: D2 no trae motivos y el front tiene cinco provisionales; el equipo los confirma o entrega los suyos.

---

## F. Orden de trabajo propuesto

Responsables por rol, como en D3 §12. Las fechas están por acordar. Los números con # son los desfases de D3 §10.

**Antes de empezar.** Backend confirma qué versión y qué scripts hay en QA (D3 §11); sin eso no se sabe contra qué probar. Producto y el equipo de atención reciben en una sola sesión las preguntas E-1 a E-11 junto con las tres decisiones de D3 §5.3, porque varias se responden con las mismas personas. E-10 va primero: mientras no haya texto de consentimiento (#8) no entra ninguna novedad real a Psicología.

**Lo que Frontend puede hacer ya, sin esperar al back ni a decisiones.** En recontactos, la parte del contrato que no cambia con ninguna respuesta: leer `casosDisponibles[]` en lugar de `casoActivo` (RC-1 de #1), mostrar quién tomó la novedad, consumir `GET .../resolucion` (#13), tratar `RECONTACTO_PENDIENTE` en el primer contacto (#6) y llevar el mock a las reglas del servidor (#2). En primer contacto, evitar la navegación a un expediente que responde `404` (#5), igualar las longitudes a 2000 si el equipo decide que ajusta el front (#7) y comprobar el mínimo de 10 caracteres en la justificación (D3 §11). En textos y catálogos locales, P-01, P-06, la etiqueta de T-03 y el mock de `vinculos-agresor` a 15 (P-16). En agenda, #14. En documentación, #15. Todo esto se puede codificar hoy, pero solo se prueba con HTTP cuando QA esté confirmado.

**Lo que necesita primero un contrato acordado.** El back valida con lista cerrada y responde `400` ante cualquier campo desconocido (D3 §2.2), así que el front no puede adelantar ningún campo nuevo. El orden sugerido es este. Primero `/alma/casos/*` y `motivos-cierre-psicologia` (#4), partiendo de los DTO del front como propone D3 §12, pero con E-9 y E-11 respondidas, porque cambian la forma de seguimientos y cierre; aquí entran P-18 a P-21 y la resolución de los dos orígenes de caso que D3 §7 deja abierta. Después la agenda (#3, A-01): la versión mínima sobre `casopsicologia` se puede acordar en paralelo, y la completa espera a los seguimientos y a E-5. Después un solo contrato para datos de persona y primer contacto: el `PATCH` de la novedad (#9, P-02) y los campos de P-07 a P-16, con E-1 y E-2 respondidas. En el mismo paquete, Backend admite los campos de APH que el front ya tiene ocultos (T-02, T-03), porque son los que Psicología debe ver precargados. Por último los códigos de catálogo (#12, P-03, P-05), tras E-3. `gestionSimultanea` (#10) es trabajo de Backend sin petición de producto detrás; va cuando haya hueco.

**Lo que está bloqueado por una decisión.** El resto de recontactos (#1): la toma desde la pantalla o desde la bandeja (RC-2) espera la decisión 3 de D3 §5.3; `estadoAtencion` en la contención puntual (RC-3) espera la decisión 2; `reabrirCaso` y la selección entre varios casos (RC-4, RC-5) esperan la decisión 1; los textos (RC-6) esperan las tres. Qué roles entran a Psicología además de ADMIN (#11) lo decide el equipo y condiciona las pruebas con usuarios reales. El consentimiento (#8) espera E-10. La ampliación de campos de D2 espera E-1, E-4, E-6, E-7 y E-8.

**Secuencia.** Verificación de QA y sesión de preguntas; en paralelo, ajustes de front sin dependencia y contrato del expediente; luego recontactos completos, cuando lleguen las tres decisiones; luego agenda; al final, la ampliación de campos de D2, que es el trabajo más voluminoso y el que más decisiones espera.

---

## G. Lo que no se puede evaluar porque D3 no lo cubre

- Etiquetas y textos del registro de APH: nombre de la pestaña, pregunta inicial, textos de solicitud directa e indirecta, títulos de sección y «Motivo de consulta» (D1-2). D3 no describe etiquetas.
- Valores de `canalIngreso` (T-01).
- «APH que atiende» y «Fecha y hora de atención» por defecto. D1 remite a `/linea-alma/atencion-pr`, que D3 §11 deja fuera.
- Campos que deben aparecer al «Tomar remisión» en `/aph/remisiones` (D1-3).
- Si las remisiones internas llegan de verdad a las bandejas de Equipo de atención, Seguridad a personas y bienes y UAD 3-4 (P-04).
- Posición del bloque de datos de la persona en la novedad, sus campos y si bloquea nombres e identificación (P-02).
- Si Psicología puede agregar rutas desde la novedad o el expediente. D3 lista los controladores de derivación y ruta externa (§2.2) pero no qué roles los usan desde Psicología.
- Contenido, opción por opción, de `destinos-internos` (7), `rutas-externas`, `vinculos-agresor` (15) y `parentescos-solicitante` (16). D3 da los conteos, no las listas. Tampoco las opciones de `identidades-genero` y `vinculos-udea` del front.
- Estructura de `consentimiento` en el primer contacto y texto que se muestra hoy (P-09).
- La etiqueta «Dependencia» y dónde más aparece (P-06).
- Textos de las entradas de menú de Psicología (P-01).
- Campos heredados de APH en la novedad (`derivaciones`, `rutasExternas`, `omisionTriaje`, `sla`): D3 §11 los da por alineados según una revisión anterior, sin compararlos.
- Todo el comportamiento real en QA (D3 §11).
