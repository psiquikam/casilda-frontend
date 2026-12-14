# Manual de usuario — Seguridad a personas y bienes (SPyB)

> **Para quién es:** personal de vigilancia y supervisores de campus, operadores de la Central de monitoreo (línea 219-64-19), analistas de riesgos, Coordinación de Seguridad a personas y bienes y Equipo CASILDA.
> **Versión:** 14 de diciembre de 2026 (conecta al sistema real el registro de actuaciones, la bandeja del analista y las solicitudes de acompañamiento; incorpora la revisión del 4 de diciembre; el comparativo está en `docs/evidencias/seguridad-personas-bienes/antes-y-despues-revision-2026-12-04.md`) · **Alcance:** módulo completo de Seguridad a personas y bienes (`/seguridad/*`). Las pantallas se explican en el mismo orden del menú lateral.

> ✅ **Qué ya funciona con el sistema real (desde el 14 de diciembre de 2026).** El **registro de actuaciones** (Central y vigilancia, con sus archivos adjuntos), la **bandeja del analista** (observaciones, vincular, subsanar, cerrar como independiente y crear el caso) y las **solicitudes de acompañamiento** (registrar, ver y asignar). Lo que registre ahí **queda guardado de verdad**.
>
> ⚠️ **Qué sigue simulado.** La **consulta de medidas activas**, las **órdenes de acompañamiento**, las **solicitudes de cámaras**, las **remisiones** (incluido el envío a Línea Alma desde la Central) y los **indicadores** aún no existen en el servidor: se practican con datos de demostración y verá un aviso amarillo que nombra lo simulado. **Nada de lo que registre en esas partes llega al sistema real** y las personas que aparecen son ficticias.

> 🔎 **Cómo leer las capturas.** Los **círculos numerados** de color naranja señalan dónde actuar. Cada captura va seguida de una tabla con el mismo número que dice qué hacer en ese punto.

---

## 1. Qué hace este módulo

Seguridad a personas y bienes (SPyB) atiende los hechos de seguridad física que afectan a la comunidad universitaria en los campus: recibe el reporte, lo analiza, lo conecta con los casos de la Ruta Violeta cuando corresponde y coordina las medidas de protección en campo.

1. **Analizar y clasificar** cada reporte en la bandeja del analista: pedir que lo corrijan, vincularlo a un caso o cerrarlo como independiente.
2. **Consultar medidas de protección activas** de una persona y **registrar llamadas** o atención presencial (Central de monitoreo).
3. **Reportar desde campo**: vigilantes y supervisores registran lo ocurrido en su ronda.
4. **Emitir órdenes de acompañamiento** para que un vigilante acompañe a una persona, con un enlace seguro.
5. **Solicitar grabaciones de cámaras** y seguir su cadena de custodia, sin guardar videos en CASILDA.
6. **Remitir** a Equipo de atención, Línea Alma, UAD o una entidad externa.
7. **Ver indicadores** de oportunidad, efectividad y vinculación.
8. **Registrar solicitudes de acompañamiento** de la Ruta Violeta (analista, Central y Coordinación) y verlas, con quien las generó, en la bandeja del analista y de la Central.
9. **Clasificar y crear el caso** desde la actuación, y dejar **observaciones** que se acumulan en el tiempo.

> 🔒 **Privacidad: Persona ≠ Caso CASILDA ≠ Actuación de seguridad.** El personal de vigilancia y los operadores de la Central **nunca ven notas clínicas, relatos sensibles ni expedientes disciplinarios**; solo lo necesario para actuar. **Vincular una actuación a un caso es una decisión manual del analista**, con justificación obligatoria: el sistema nunca vincula solo por coincidencia de cédula.

---

## 2. Quién puede hacer qué

| Acción | Vigilancia | Central | Analista | Coordinación | Administración |
|---|:--:|:--:|:--:|:--:|:--:|
| Ver la bandeja del analista | — | — | ✅ | ✅ | ✅ |
| Vincular, subsanar o cerrar como independiente | — | — | ✅ | Solo consulta | Solo consulta |
| Emitir órdenes, pedir cámaras y remitir | — | Órdenes y Línea Alma | ✅ | ✅ | ✅ |
| Clasificar (¿es VBG?), crear el caso y dejar observaciones | — | Solo observaciones | ✅ | Solo consulta | Solo consulta |
| Ver y asignar solicitudes de acompañamiento | — | ✅ | ✅ | Solo ver | Solo ver |
| Actualizar la custodia de una cámara | — | — | ✅ | ✅ | ✅ |
| Consultar medidas de protección activas | — | ✅ | ✅ | ✅ | ✅ |
| Registrar una llamada o recepción presencial | — | ✅ | ✅ | ✅ | ✅ |
| Registrar una novedad desde campo | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ver el tablero de indicadores | — | — | ✅ | ✅ | ✅ |
| Registrar una solicitud de acompañamiento (sección 9) | — | ✅ | ✅ | ✅ | ✅ |
| Ejecutar una orden (enlace seguro) | ✅ | — | ✅ | ✅ | ✅ |

Los roles son `SPB_VIGILANTE`, `SPB_CENTRAL`, `SPB_ANALISTA`, `SPB_COORDINACION` y `ADMIN`. Las opciones que su rol no puede usar **no aparecen en el menú**. Coordinación y Administración **consultan** la ficha y las solicitudes, pero el sistema solo deja decidir al **analista** (vincular, subsanar, cerrar, crear el caso), observar al analista y a la Central, y asignar solicitudes a la Central y al analista; por eso a Coordinación esos botones no se le muestran.

---

## 3. Cómo entrar

1. Inicie sesión en CASILDA con su cuenta institucional.
2. En el menú lateral busque la sección **Seguridad (SPyB)**. Según su rol verá, **en este orden**: Registro de solicitud, Bandeja del analista, Central de monitoreo, Reporte de vigilancia e Indicadores SPyB.
3. Los vigilantes que ejecutan una orden **no navegan por el menú**: reciben un enlace directo `/seguridad/orden/:token`.

![Captura 1. Menú lateral con la sección Seguridad (SPyB)](manual-seguridad-personas-bienes/img/01-menu-spyb.png)

*Captura 1. Menú lateral con la sección Seguridad (SPyB).*

| # | Qué hacer |
|:--:|---|
| **1** | Abra o cierre la sección **Seguridad (SPyB)** con un clic. |
| **2** | **Registro de solicitud** (`/seguridad/registro-solicitud`): solicitud de acompañamiento de la Ruta Violeta. Es la **primera** opción. |
| **3** | **Bandeja del analista** (`/seguridad/bandeja`): donde se clasifica y reparte el trabajo. |
| **4** | **Central de monitoreo** (`/seguridad/central`): consulta de medidas, recepción de llamadas, órdenes y envío a Línea Alma. |
| **5** | **Reporte de vigilancia** (`/seguridad/reportar`): formulario para quien está en campo. |
| **6** | **Indicadores SPyB** (`/seguridad/indicadores`): tablero de métricas. |

---

## 4. ¿Recepción en la Central o reporte de vigilancia?

Las dos pantallas **crean el mismo tipo de registro**: una actuación con consecutivo `SPB-AAAA-NNNNN` que llega a la pestaña **Nuevos** de la bandeja del analista. Lo que cambia es **quién la usa, en qué momento y cuánta información pide**.

| | **Central de monitoreo** (pestaña «Registrar recepción de situación») | **Reporte de vigilancia** («Reporte rápido de novedades en ronda») |
|---|---|---|
| **Quién la usa** | Operador de la Central. | Vigilante o supervisor en campo. |
| **Cuándo** | Mientras atiende **una llamada** (línea 219-64-19), a una persona en ventanilla o un correo. | Cuando **ve o atiende algo durante su ronda** o en la portería. |
| **Quién aparece como reportante** | El operador de la Central (ya viene definido). | El supervisor, que **debe identificarse** (cédula, nombre y cargo). |
| **Pide el canal** | Sí: línea 219-64-19, correo, presencial, ronda u otro. | No: queda como «ronda operativa». |
| **Fecha y hora** | Las del registro. | **Registro:** la asigna el sistema. **Hechos:** las escribe quien reporta. |
| **Víctima / presunto agresor** | Datos de la persona atendida. | Según el rol, pregunta si se encontró y se capturaron los datos de la otra parte. |
| **Descripción de la actuación** | Observaciones de la Central. | Sección 5: preguntas Sí/No/No aplica, evidencias y cámaras. |
| **Datos de la persona** | Completos: documento, nombres, teléfono, correo y **vínculo con la Universidad**. | Esenciales: documento, nombres y teléfono. |
| **Consentimiento de la persona** | **Sí**: lectura del consentimiento informado y autorización de la Ruta Violeta. | No. |
| **Consulta de medidas activas** | **Sí**, en la otra pestaña de la misma pantalla. | No. |
| **Extensión** | Formulario completo, 4 secciones. | Formulario de 5 secciones. |

**Regla práctica:** si **le llegó** una llamada o una persona, use la **Central**. Si **lo vio usted** en campo, use el **Reporte de vigilancia**.

---

## 5. Mapa general del proceso

**Parte 1 — De la llegada al registro**

```mermaid
flowchart LR
    A([Incidente en campus<br/>o llamada]) --> B{¿Por dónde llega?}
    B -- Línea 219-64-19 o presencial --> C[Central de monitoreo]
    B -- Ronda o portería --> D[Reporte de vigilancia]
    C --> E[Consultar medidas<br/>por documento]
    E --> F[Registrar la recepción]
    D --> G[Registrar la novedad]
    F --> H[Consecutivo SPB-AAAA-NNNNN]
    G --> H
    H --> I([Bandeja del analista:<br/>pestaña Nuevos])
    T([Registro de solicitud<br/>de acompañamiento]) --> U([Bandeja del analista y de la Central:<br/>pestaña Solicitudes de acompañamiento])
```

**Parte 2 — Del análisis al trámite**

```mermaid
flowchart TD
    J[Bandeja del analista] --> K{¿La información<br/>está completa?}
    K -- No --> L[Solicitar subsanación<br/>a vigilancia]
    L --> J
    K -- Sí --> M{¿Se relaciona con<br/>un caso CASILDA?}
    M -- Sí --> N[Vincular a caso<br/>con justificación]
    M -- No --> O[Cerrar como<br/>actuación independiente]
    M -- Es VBG --> V[Clasificar y crear el caso]
    V --> P
    N --> P{¿Qué medida<br/>se necesita?}
    O --> P
    P -- Acompañar a la persona --> Q[Orden de acompañamiento]
    P -- Ver qué pasó --> R[Solicitud de cámaras]
    P -- Pasar a otra dependencia --> S[Remisión a EA, Alma, UAD o externa]
```

---

## 6. Estados de una actuación

| Estado en pantalla | Qué significa |
|---|---|
| **Nuevo** | Llegó desde la Central o Vigilancia y nadie la ha revisado. |
| **En revisión** | El analista la está evaluando. |
| **Subsanación requerida** | Tiene datos incompletos y se devolvió a vigilancia para que los aclare. |
| **Pendiente vinculación** | Ya se analizó; falta decidir si pertenece a un caso de CASILDA. Solo tiene sentido si existen casos con la misma identificación. |
| **Vinculado a caso** | Se asoció a un caso de la Ruta Violeta (`CAS-AAAA-NNNN`), con justificación, o el analista **creó el caso** desde la actuación. |
| **Caso solicitado** | El analista clasificó la actuación y **pidió el caso al Equipo de atención**: se radicó una solicitud (`SOL-…`) en su bandeja de reparto. El código del caso (`CAS-…`) aparece cuando ese equipo lo abre. |
| **Actuación independiente** | Se gestionó solo como tema de seguridad, sin relación con un caso. |
| **Cerrado** | Todas las órdenes y trámites terminaron. |

```mermaid
stateDiagram-v2
    [*] --> NUEVO: Registro desde Central o Vigilancia
    NUEVO --> EN_REVISION: El analista la toma
    EN_REVISION --> SUBSANACION_REQUERIDA: Datos insuficientes
    SUBSANACION_REQUERIDA --> EN_REVISION: Vigilancia corrige
    EN_REVISION --> PENDIENTE_VINCULACION: Hechos analizados
    PENDIENTE_VINCULACION --> VINCULADO_CASO: Vinculación justificada
    EN_REVISION --> CASO_SOLICITADO: El analista crea el caso
    PENDIENTE_VINCULACION --> ACTUACION_INDEPENDIENTE: No amerita Ruta Violeta
    VINCULADO_CASO --> CERRADO: Trámites cumplidos
    CASO_SOLICITADO --> CERRADO: El Equipo de atención abre el caso
    ACTUACION_INDEPENDIENTE --> CERRADO: Finalización operativa
    CERRADO --> [*]
```

> ℹ️ La actuación pasa a *En revisión* cuando el analista **abre su ficha por primera vez**. En la parte simulada, los datos de ejemplo ya traen actuaciones en varios estados.

---

## 7. Bandeja del analista

**Menú → Seguridad (SPyB) → Bandeja del analista.** Es la lista de trabajo del analista: todo lo que llega desde la Central o Vigilancia aparece aquí como una fila, y desde aquí se decide qué hacer con cada actuación.

> 💡 **La idea clave:** cada fila es una **actuación** (un reporte con consecutivo `SPB-AAAA-NNNNN`). El analista la va moviendo de una etapa a otra hasta cerrarla.

![Captura 2. Bandeja del analista](manual-seguridad-personas-bienes/img/09-bandeja.png)

*Captura 2. Bandeja del analista con la pestaña «Nuevos».*

| # | Qué hacer |
|:--:|---|
| **1** | **Tablero de indicadores:** abre las métricas del módulo. |
| **2** | **Registrar novedad:** abre el formulario de reporte para registrar algo directamente. |
| **3** | **Pestañas con contador.** El número dice cuántos elementos hay en esa etapa. |
| **4** | **Tabla de actuaciones:** una fila por actuación, con consecutivo, tipo, fecha, sede, persona, estado y caso. |
| **5** | **Ojo:** abre la ficha completa de la actuación (sección 7.4). |
| **6** | **Tres puntos:** abre el menú de gestión (sección 7.3). |

### 7.1. Las pestañas, de izquierda a derecha

| Pestaña | Qué contiene | Qué hace el analista |
|---|---|---|
| **Nuevos** | Actuaciones recién llegadas que nadie ha revisado. | Las lee y decide el paso siguiente. Es la pestaña de entrada. |
| **En revisión** | Las que ya está evaluando, incluidas las devueltas a vigilancia. | Espera la corrección o termina el análisis. |
| **Pendiente vinculación** | Actuaciones analizadas a las que falta decidir si pertenecen a un caso. | Las vincula a un caso o las cierra como independientes. |
| **Acompañamientos** | Órdenes para que un vigilante acompañe a una persona. | Sigue su estado y copia el enlace seguro. |
| **Cámaras** | Solicitudes de video a las cámaras de seguridad. | Sigue si el video se extrajo, se entregó o no está disponible. |
| **Remisiones** | Lo enviado a Equipo de atención, Línea Alma, UAD o entidades externas, con su estado y los números de recibido o radicado. | Actualiza el estado de cada envío. |
| **Requerimientos UAD** | Citaciones a vigilantes como testigos y el estado de la notificación. | Verifica la notificación y la reenvía si hace falta. |
| **Solicitudes de acompañamiento** | Las solicitudes registradas en `Registro de solicitud`, por el analista, la Central o Coordinación. | Ve quién la generó («Registrada por»), a quién se asignó y, si falta, **asigna** con nombre, cargo, correo y celular. |
| **Todos los reportes y casos** | Todas las actuaciones en cualquier estado. | Consulta o busca algo sin importar en qué etapa quedó. |

![Captura 3a. Pestaña Solicitudes de acompañamiento](manual-seguridad-personas-bienes/img/27-bandeja-solicitudes.png)

*Captura 3a. Pestaña «Solicitudes de acompañamiento», con el formulario para asignar.*

| # | Qué hacer |
|:--:|---|
| **1** | Abra la pestaña **Solicitudes de acompañamiento**. El número indica cuántas hay. |
| **2** | **Registrada por:** quién generó la solicitud (analista, Central, Coordinación o Administración). |
| **3** | **Asignada a:** a quién se repartió, con su cargo, correo y celular, o «Sin asignar». |
| **4** | **Asignar** (o **Reasignar**): abre el formulario de reparto. |
| **5** | Escriba **nombre completo, cargo, correo y celular** de quien la atenderá y guarde. |

Las tres primeras pestañas muestran **actuaciones**; *Todos los reportes y casos* las junta todas. *Acompañamientos, Cámaras, Remisiones y Requerimientos UAD* muestran **trámites que el analista creó** a partir de una actuación, y *Solicitudes de acompañamiento* muestra las solicitudes de la Ruta Violeta.

![Captura 3. Pestaña Acompañamientos](manual-seguridad-personas-bienes/img/13-bandeja-acompanamientos.png)

*Captura 3. Pestaña «Acompañamientos».*

| # | Qué hacer |
|:--:|---|
| **1** | **Emitir nueva orden:** crea una orden sin partir de una actuación. |
| **2** | **Código QR:** copia el **enlace seguro** de la orden para enviarlo al vigilante por un canal institucional. |

![Captura 4. Pestaña Cámaras](manual-seguridad-personas-bienes/img/14-bandeja-camaras.png)

*Captura 4. Pestaña «Cámaras».*

| # | Qué hacer |
|:--:|---|
| **1** | **Nueva solicitud de extracción:** registra la solicitud de un video sin partir de una actuación. |
| **2** | **Actualizar custodia:** abre una ventana para cambiar el **estado de la gestión**, la **referencia del archivo institucional**, la ubicación y las observaciones. La referencia es obligatoria cuando el video queda *extraído y custodiado* o *entregado a la autoridad*. Es aquí donde se actualiza esa referencia. |

![Captura 4a. Actualizar la custodia](manual-seguridad-personas-bienes/img/29-modal-custodia.png)

*Captura 4a. Ventana «Custodia» de una solicitud de cámara.*

| # | Qué hacer |
|:--:|---|
| **1** | Elija el **estado de la gestión**. |
| **2** | Escriba la **referencia del archivo institucional** (ruta, código o identificador). Es obligatoria si el video queda *extraído y en custodia* o *entregado a la autoridad*. |
| **3** | Indique la **ubicación del repositorio autorizado**. |
| **4** | Añada **observaciones** de la custodia y pulse **Guardar custodia**. |

CASILDA guarda la **referencia**, no el video.

![Captura 4b. Todos los reportes y casos](manual-seguridad-personas-bienes/img/28-bandeja-todos.png)

*Captura 4b. Pestaña «Todos los reportes y casos».*

| # | Qué hacer |
|:--:|---|
| **1** | Abra **Todos los reportes y casos**: muestra cada actuación, esté en el estado que esté. |
| **2** | La tabla indica el estado y el caso, si ya lo tiene. |
| **3** | El **ojo** abre la ficha completa. |

### 7.2. Casos de uso: para qué sirve cada función

| Caso de uso | Situación | Qué hace el analista | Qué pasa después |
|---|---|---|---|
| **El reporte llegó incompleto** | Un vigilante reportó un altercado pero no dijo el lugar exacto. | Menú de gestión → **Solicitar subsanación a vigilancia** y escribe qué falta. | La actuación pasa a *Subsanación requerida* y el supervisor recibe la solicitud. Cuando corrige, vuelve a revisión. |
| **La persona ya tiene un caso** | Una estudiante que tiene un caso abierto en la Ruta Violeta reporta que la siguieron. | **Vincular a caso CASILDA**: revisa el caso sugerido, escribe la justificación y confirma. | La actuación pasa a *Vinculado a caso* y queda en la auditoría del caso. |
| **El hecho no tiene relación con un caso** | Le robaron una bicicleta a una persona que sí tiene un caso abierto. | **Cerrar como actuación independiente** y escribe el motivo. | Se archiva sin tocar el expediente reservado de la persona. |
| **La persona tiene miedo de salir** | Una persona con medida de protección debe salir del campus a las 6 p. m. | **Emitir orden de acompañamiento** con origen, destino, hora y prioridad alta; copia el enlace desde *Acompañamientos*. | El vigilante abre el enlace, acompaña y registra el informe; la orden pasa a *Finalizada*. |
| **Hay que saber qué pasó** | Se necesita ver quién estaba en el bloque 22 entre las 2:15 y las 2:45 p. m. | **Solicitar grabación de cámara** con ubicación, fecha, franja y motivo. | Aparece en *Cámaras*; el analista sigue la extracción y la entrega. |
| **El caso requiere otra dependencia** | La persona necesita contención psicológica o hay que iniciar un proceso disciplinario. | **Remitir a EA / UAD / Alma**, elige el destino y escribe el motivo. | Aparece en *Remisiones*; si es UAD, se registra el recibido y se pueden citar vigilantes en *Requerimientos UAD*. |
| **Es un caso de VBG** | Tras analizar la actuación, el analista confirma que hay violencia basada en género. | En la ficha, **Clasificar el reporte y crear el caso**: responde «¿es VBG?», marca **todas** las categorías de violencia y pulsa **Guardar y crear caso**. | La actuación queda en *Caso solicitado*: el sistema **radica una solicitud en la bandeja de reparto del Equipo de atención**, que abre el caso por su flujo normal. La ficha muestra el código `SOL-…` y, cuando el equipo abre el caso, su código `CAS-…`. No se puede crear el caso dos veces. |
| **Llegó una solicitud de acompañamiento** | La Central o un analista registró una solicitud. | Pestaña **Solicitudes de acompañamiento**: revisa quién la registró y la **asigna** a quien la atenderá. | Queda con el nombre, cargo, correo y celular de la persona asignada. |
| **Revisión del día** | Al empezar el turno. | Recorre las pestañas: **Nuevos** (qué llegó), **En revisión** (qué espera respuesta) y **Acompañamientos, Cámaras y Remisiones** (trámites abiertos). | Ninguna actuación queda sin decisión. |

### 7.3. El menú de gestión de una actuación

Pulse los **tres puntos** de la fila para abrir el menú.

![Captura 5. Menú de gestión de una actuación](manual-seguridad-personas-bienes/img/10-bandeja-menu.png)

*Captura 5. Menú de gestión de una actuación.*

| # | Opción | Cuándo usarla |
|:--:|---|---|
| **1** | **Vincular a caso CASILDA** | Los hechos se relacionan con un caso de Ruta Violeta. Solo aparece si la actuación aún no tiene caso. |
| **2** | **Emitir orden de acompañamiento** | Una persona necesita que un vigilante la acompañe. |
| **3** | **Solicitar grabación de cámara** | Hay que buscar un video de una franja y un lugar. |
| **4** | **Remitir a EA / UAD / Alma** | El caso debe pasar a otra dependencia. |
| **5** | **Solicitar subsanación a vigilancia** | El reporte tiene datos incompletos. |
| **6** | **Cerrar como actuación independiente** | El hecho no tiene relación con la Ruta Violeta. |

**Vincular a caso CASILDA.** El sistema cruza la cédula con los casos existentes y **sugiere coincidencias**. Revise que de verdad correspondan, complete el **ID del caso** y la **justificación**, y confirme.

![Captura 6. Vincular una actuación a un caso](manual-seguridad-personas-bienes/img/17-modal-vincular.png)

*Captura 6. Ventana para vincular una actuación a un caso.*

| # | Qué hacer |
|:--:|---|
| **1** | Revise el resumen de la actuación: consecutivo, persona y hechos. |
| **2** | **Caso sugerido.** Compare el lugar y los hechos antes de aceptarlo. |
| **3** | Escriba el **ID numérico del caso** (solo números). |
| **4** | Escriba el **criterio o justificación** (mínimo 10 caracteres). Queda en la auditoría. |
| **5** | Pulse **Confirmar vinculación**. |

> 🔒 El sistema **nunca vincula solo** por coincidencia de cédula: una persona puede haber vivido un hurto sin relación con su caso de Ruta Violeta.

**Solicitar subsanación a vigilancia.** Escriba qué debe corregir o ampliar el vigilante y pulse **Enviar solicitud de subsanación**.

![Captura 7. Solicitud de subsanación](manual-seguridad-personas-bienes/img/18-modal-subsanacion.png)

*Captura 7. Ventana para solicitar la subsanación.*

| # | Qué hacer |
|:--:|---|
| **1** | Indique con claridad qué dato falta o es inconsistente (mínimo 10 caracteres). |
| **2** | Pulse **Enviar solicitud de subsanación**. |

**Emitir una orden de acompañamiento.** Los datos de la persona y el origen vienen del registro. Complete la orden y pulse **Generar orden y token**; luego copie su enlace desde la pestaña *Acompañamientos*.

![Captura 8. Orden de acompañamiento](manual-seguridad-personas-bienes/img/19-modal-orden.png)

*Captura 8. Ventana para emitir una orden de acompañamiento.*

| # | Qué hacer |
|:--:|---|
| **1** | Elija la **prioridad**: alta (inmediata o por medida de protección), media (programada) o baja (preventiva). |
| **2** | Indique la **fecha y la hora**. No pueden estar en el pasado. |
| **3** | Escriba el **punto de origen** y el **destino**. |
| **4** | Confirme el **nombre, documento y teléfono** de la persona a acompañar. |
| **5** | Escriba las **condiciones para el vigilante**: solo instrucciones tácticas, nunca información del caso. |
| **6** | Pulse **Generar orden y token**. |

**Solicitar una grabación de cámara.** CASILDA registra la **cadena de custodia**, no los videos: los archivos quedan en el almacenamiento institucional.

![Captura 9. Solicitud de cámaras](manual-seguridad-personas-bienes/img/20-modal-camara.png)

*Captura 9. Ventana para solicitar la búsqueda y custodia de cámaras.*

| # | Qué hacer |
|:--:|---|
| **1** | Escriba la **cámara o el sector** donde se busca el video. |
| **2** | Indique la **fecha de los hechos** (no puede ser futura). |
| **3** | Indique la **hora de inicio y de fin** de la franja. La de fin debe ser posterior. Entre más corta, más rápida la extracción. |
| **4** | Escriba el **motivo o la justificación técnica**. |
| **5** | Pulse **Radicar solicitud**. |

**Remitir a otra dependencia.** Elija el destino y escriba el motivo.

![Captura 10. Remisión](manual-seguridad-personas-bienes/img/21-modal-remision.png)

*Captura 10. Ventana para remitir una actuación.*

| # | Qué hacer |
|:--:|---|
| **1** | Elija el **destino**: Equipo de atención (valoración psicosocial y jurídica), Línea Alma (contención), UAD (proceso disciplinario) o entidad externa (Fiscalía, Policía u otra; pide el nombre de la entidad). |
| **2** | Escriba el **motivo y la justificación**. Lo verá la dependencia que recibe. |
| **3** | Pulse **Emitir remisión**. |

**Cerrar como actuación independiente.** El navegador abre un cuadro que pide el **motivo**. Escríbalo y acepte: la actuación se archiva.

### 7.4. Ficha de una actuación

Pulse el **ojo** de la fila para abrir la ficha completa. Desde ahí se hacen las mismas gestiones del menú.

![Captura 11. Ficha de la actuación](manual-seguridad-personas-bienes/img/22-detalle.png)

*Captura 11. Ficha de una actuación con sus datos y acciones.*

| # | Qué hacer |
|:--:|---|
| **1** | **Encabezado:** consecutivo, estado, tipo de registro, fecha y canal de recepción. |
| **2** | **Vincular caso:** abre la ventana de vinculación. Junto a ella están **Subsanación**, **Orden acompañamiento**, **Cámaras** y **Remitir**. |
| **3** | **Orden acompañamiento:** crea la orden con los datos de esta actuación. |
| **4** | **Descripción de los hechos**, con la sede y el lugar. |
| **5** | **Persona atendida** y supervisor reportante. Más abajo están el consentimiento y la bitácora de auditoría. Si el reporte los trae, también se ven aquí víctima o presunto agresor, la descripción de la actuación, las observaciones de la Central y los **archivos adjuntos**, que se descargan con un clic (cada descarga queda en la bitácora). |
| **6** | **Observaciones y seguimientos:** escriba una y pulse **Agregar observación**. Puede dejar **varias a lo largo del tiempo**: cada una guarda autor y fecha y **no sobrescribe** las anteriores. |
| **7** | **Clasificar el reporte y crear el caso:** responda ¿es VBG?, marque **todas** las categorías de violencia (las mismas del módulo de atención y de Línea Alma) y pulse **Guardar y crear caso**. Esto **solicita** el caso al Equipo de atención; no lo abre en ese momento. |
| **8** | **Informes de acompañamiento:** lectura de los informes que diligenció el vigilante al ejecutar las órdenes de esa actuación. |

Un motivo para **Cerrar como independiente** o **Subsanación** debe tener **al menos 10 caracteres**. **Vincular caso** solo se ofrece cuando el sistema encuentra casos con la misma identificación; si no hay, la ficha lo explica y se sigue por *Crear caso* o *Cerrar como independiente*.

Use **Volver a la bandeja** para regresar a la lista.

---

## 8. Central de monitoreo

**Menú → Seguridad (SPyB) → Central de monitoreo.** Tiene cuatro pestañas: consultar si una persona tiene medida de protección, registrar la llamada o atención, ver **Mis reportes** (lo que registró esa persona, con enlace a su ficha) y ver las **Solicitudes de acompañamiento**. Arriba está el botón **Emitir orden de acompañamiento**, que abre la misma ventana del analista.

![Captura 11a. Central de monitoreo con sus cuatro pestañas](manual-seguridad-personas-bienes/img/30-central-pestanas.png)

*Captura 11a. Botón de órdenes y pestañas de la Central.*

| # | Qué hacer |
|:--:|---|
| **1** | **Emitir orden de acompañamiento:** crea una orden desde la Central. |
| **2** | Pestañas: *Consulta de medidas activas*, *Registrar recepción de situación*, *Mis reportes* y *Solicitudes de acompañamiento*. |

### 8.1. Consultar medidas de protección

Úsela mientras atiende una llamada o a una persona en ventanilla: le dice en segundos si esa persona tiene una medida de protección vigente.

![Captura 12. Consulta de medidas activas](manual-seguridad-personas-bienes/img/02-central-consulta.png)

*Captura 12. Pestaña «Consulta de medidas activas».*

| # | Qué hacer |
|:--:|---|
| **1** | Esta es la pestaña **Consulta de medidas activas**; la otra es *Registrar recepción de situación*. |
| **2** | Escriba el **número de documento**, solo números (entre 5 y 20 dígitos). |
| **3** | Pulse **Consultar medidas** o `Enter`. El botón se habilita cuando el documento es válido. |

| Resultado | Qué verá | Qué hacer |
|---|---|---|
| **Medida de protección activa** | Cuadro rojo con el caso, la medida, su vigencia y las condiciones operativas. | Aplique las condiciones y, si hace falta, emita una orden de acompañamiento. |
| **Sin medida vigente** | Cuadro gris: «Sin medida de protección vigente registrada». | Siga con la atención normal. Si la persona se siente insegura, registre la recepción (8.2). |

![Captura 13. Resultado con medida activa](manual-seguridad-personas-bienes/img/03-central-alerta.png)

*Captura 13. Resultado de la consulta con medida de protección activa.*

| # | Qué hacer |
|:--:|---|
| **1** | Confirme que el documento y el resultado corresponden a la persona que atiende. |
| **2** | **Caso y tipo de medida**, con su fecha de vigencia. |
| **3** | **Condiciones operativas:** lo que debe hacer el personal de seguridad. |
| **4** | Pulse **Emitir orden de acompañamiento inmediata** para crear la orden con los datos de la medida. |

> 💡 **Para practicar:** use el documento `1035987456`; devuelve una medida activa.

### 8.2. Registrar una llamada o recepción presencial

Abra la pestaña **Registrar recepción de situación** («Recepción de solicitud o situación de seguridad»). Recuerde cuándo usarla en la sección 4.

![Captura 14. Formulario de recepción diligenciado](manual-seguridad-personas-bienes/img/04-central-recepcion.png)

*Captura 14. Formulario de recepción de una situación de seguridad.*

| # | Qué hacer |
|:--:|---|
| **1** | **Canal, tipo de registro y sede.** Elija el canal (línea 219-64-19, correo, presencial…), el tipo (novedad, alerta temprana, PQRS, informe de acompañamiento) y la sede. |
| **2** | Escriba el **lugar específico**: bloque, plazoleta o portería. |
| **3** | **Rol de la persona:** persona afectada, persona señalada u otro interviniente o testigo. |
| **4** | Elija el **tipo de documento** y escriba el **número**. Solo acepta los caracteres del tipo elegido. |
| **5** | Escriba **primer nombre, segundo nombre, primer apellido y segundo apellido**, cada uno en su campo. Teléfono (7 a 12 dígitos), correo y vínculo con la Universidad son opcionales. |
| **6** | **Descripción de los hechos:** relato objetivo, mínimo 10 caracteres. Describa qué pasó, no opiniones. |

Antes del consentimiento hay un campo de **observaciones de la Central** (lo que se hizo o se dijo durante la atención). La última sección, «Consentimiento, autorización y voluntad de la víctima», pide el **consentimiento de la persona**. Los dos interruptores **empiezan apagados**: active el primero solo si leyó el consentimiento informado y el segundo solo si la persona autoriza activar la Ruta Violeta. Si no autoriza, la actuación igual queda registrada para fines operativos.

![Captura 14a. Observaciones de la Central y envío a Línea Alma](manual-seguridad-personas-bienes/img/31-central-linea-alma.png)

*Captura 14a. Observaciones de la Central, consentimiento y envío a Línea Alma.*

| # | Qué hacer |
|:--:|---|
| **1** | **Observaciones y actuaciones de la Central:** lo que hizo o dijo durante la atención (opcional). |
| **2** | **Consentimiento, autorización y voluntad de la víctima.** |
| **3** | **Enviar este caso a Línea Alma** para contención psicológica: pide el motivo. |

![Captura 15. Consentimiento y botón de radicar](manual-seguridad-personas-bienes/img/05-central-consentimiento.png)

*Captura 15. Sección de consentimiento y botón para radicar.*

| # | Qué hacer |
|:--:|---|
| **1** | Marque los interruptores según lo que la persona respondió. |
| **2** | Si la persona debe pasar a **Línea Alma**, active **Enviar el caso a Línea Alma** y escriba el motivo: al radicar se crea la remisión. |
| **3** | Pulse **Radicar actuación en seguridad**. Si está deshabilitado, falta algún campo obligatorio o hay un campo en rojo. |

Al terminar aparece un aviso con el **consecutivo oficial** (`SPB-AAAA-NNNNN`) y el formulario queda vacío. Anote el consecutivo si debe informarlo a la persona: la actuación ya está en la pestaña **Nuevos** de la bandeja del analista.

![Captura 16. Actuación radicada con éxito](manual-seguridad-personas-bienes/img/06-central-exito.png)

*Captura 16. Aviso de actuación radicada con su consecutivo.*

---

## 9. Registro de solicitud de acompañamiento

**Menú → Seguridad (SPyB) → Registro de solicitud.** La usan el **analista de riesgos**, la **Central de monitoreo**, la **Coordinación de Seguridad** y Administración para dejar registrada una **solicitud de acompañamiento** de la Ruta Violeta. El formulario está redactado para quien **captura el caso** (analista, Central o Coordinación), no para la persona afectada. En pantalla se titula «Solicitud de acompañamiento» y pide la misma información que «Nueva solicitud» del Equipo de atención; cambia lo que se pide cuando el medio es **Virtual**.

> ✅ **La solicitud se envía al sistema real.** Al terminar verá su código `SOL-…`; las evidencias se suben aparte, con un máximo de 5 archivos. El sistema registra **quién la radicó** (analista, Central o Coordinación) a partir de su sesión. La fecha de nacimiento se escribe con el selector; el sistema real exige el formato día/mes/año.

> ℹ️ Las solicitudes que se generan al **crear un caso** desde una actuación (sección 7.4) también aparecen en esta lista, radicadas por el analista y sin medio de contacto.

**¿Solicitud, recepción o novedad?** La **recepción en la Central** (8.2) y el **reporte de vigilancia** (10) crean una actuación de seguridad `SPB-AAAA-NNNNN`. El **registro de solicitud** crea una solicitud de acompañamiento `SOL-…` que atiende el Equipo de atención en su bandeja de reparto: **sí aparece** en la pestaña **Solicitudes de acompañamiento** de la bandeja del analista y de la Central, con una columna «Registrada por» que indica quién la generó (analista, Central o Coordinación) y otra «Asignada a». Desde esa pestaña, la Central o el analista pueden **asignar** la solicitud escribiendo nombre, cargo, correo (formato `nombre@dominio.com`) y celular (solo números, 7 a 12 dígitos) de quien la atenderá, y **reasignarla** después: la reasignación reemplaza a la anterior y queda en el historial. Coordinación solo la ve.

### 9.1. Medio y canal por el que llegó

![Captura 17. Canal virtual y datos del remitente](manual-seguridad-personas-bienes/img/24-registro-canal.png)

*Captura 17. Solicitud virtual recibida por WhatsApp.*

| # | Qué hacer |
|:--:|---|
| **1** | Elija **Solicitud directa** (la persona pide el acompañamiento para sí) o **indirecta** (alguien informa por un tercero). |
| **2** | Indique el **medio**: Presencial o Virtual. |
| **3** | Solo si es **Virtual**: elija **Correo electrónico** o **WhatsApp**. Es obligatorio. |
| **4** | **Datos del remitente (opcional):** correo de quien envió el mensaje. |
| **5** | **Teléfono** de quien envió el mensaje, solo números (7 a 12 dígitos). Puede llenar uno, los dos o ninguno. |

Si cambia el medio a **Presencial**, el canal y los datos del remitente se borran.

> ℹ️ Los **datos del remitente** son los de quien envió el correo o el mensaje. No reemplazan los correos y teléfonos de la persona solicitante, que siguen siendo obligatorios. En una solicitud **indirecta** hay dos pestañas: **Datos de quien reporta** (nombre, **relación con la situación** —varias opciones—, **vínculo o rol institucional** —con «¿Cuál?» si elige «Otro»—, campus y unidad) y **Datos de la persona afectada**. Debe dejar **correo o teléfono** (al menos uno; el teléfono, solo números de 7 a 12 dígitos). Los campos ocupan tres filas de cuatro columnas, sin huecos.

### 9.2. Resto del formulario

![Captura 18. Formulario de solicitud completo](manual-seguridad-personas-bienes/img/25-registro-formulario.png)

*Captura 18. Formulario completo de una solicitud directa.*

| # | Qué hacer |
|:--:|---|
| **1** | Escriba el tipo y el número de documento. La **lupa** trae los datos si la persona ya está registrada. Son obligatorios el documento, el primer nombre, el primer apellido y la identidad de género. |
| **2** | Agregue **al menos un correo y un teléfono** de la persona solicitante con el botón **+**. |
| **3** | **Descripción de los hechos** (obligatoria). El lugar de ocurrencia es opcional. |
| **4** | **Presunta persona agresora** (opcional). Si hace parte de la comunidad universitaria, se pregunta si se desea que la UAD conozca el caso. |
| **5** | **Evidencias** (opcional). Vea el estado actual más arriba. |
| **6** | Pulse **Enviar solicitud**. **Limpiar** borra todo el formulario y pide confirmación. |

Si falta un dato, aparece arriba un resumen de errores: pulse cada uno para ir al campo. Al terminar verá «¡Solicitud creada!»; la Central vuelve a **Central de monitoreo**; el analista y la Coordinación, a la **bandeja del analista**.

![Captura 18a. Solicitud indirecta: datos de quien reporta](manual-seguridad-personas-bienes/img/26-registro-indirecta.png)

*Captura 18a. Pestañas «Datos de quien reporta» y «Datos de la persona afectada».*

| # | Qué hacer |
|:--:|---|
| **1** | Pestaña **Datos de quien reporta** (obligatoria en solicitudes indirectas). |
| **2** | Pestaña **Datos de la persona afectada**. |
| **3** | **Vínculo o rol institucional del reportante** (9 opciones; «Otro» pide «¿Cuál?»). |
| **4** | **Relación del reportante con la situación:** puede elegir varias. |
| **5** | **Correo** de quien reporta. |
| **6** | **Teléfono** de quien reporta. Debe dejar correo o teléfono, al menos uno. |

---

## 10. Reporte de vigilancia

**Menú → Seguridad (SPyB) → Reporte de vigilancia** («Reporte rápido de novedades en ronda»). Es el formulario corto para quien está en campo; compárelo con la Central en la sección 4.

![Captura 19. Reporte de vigilancia](manual-seguridad-personas-bienes/img/07-reporte-vigilancia.png)

*Captura 19. Formulario de reporte de vigilancia.*

| # | Qué hacer |
|:--:|---|
| **1** | **Sección 1 — Supervisor reportante.** Escriba su cédula (solo números, 5 a 10 dígitos), sus nombres y apellidos y su cargo o turno. Es obligatorio para saber quién reportó. |
| **2** | **Sección 2 — Ubicación.** Vea la **fecha y hora de registro** (las asigna el sistema), escriba la **fecha y hora de los hechos**, elija el tipo de registro (incluye *Ronda rutinaria* y *Atención de una situación reportada*) y la **sede**, y escriba el lugar exacto. |
| **3** | **Sección 3 — Persona atendida.** Elija su rol, el tipo y número de documento y sus nombres y apellidos. |
| **4** | **Sección 4 — Descripción.** Cuente qué ocurrió y quién pidió apoyo. Si la persona atendida es víctima, se pregunta si se encontró y se capturaron los datos del presunto agresor (y al revés; con «otro interviniente», ambos). |
| **4b** | **Sección 5 — Descripción de la actuación.** Responda Sí / No / No aplica sobre acompañamiento preventivo, apoyo adicional e información a la Central; indique si hay evidencias, de qué tipo y adjunte hasta 5 archivos (10 MB c/u); señale si hubo cámaras. |
| **5** | Pulse **Enviar reporte a analista de riesgos**. Verá el consecutivo generado. El reporte se guarda primero y **después se suben los archivos**; si la subida falla, el reporte queda registrado, se le avisa y los archivos solo puede agregarlos quien hizo el registro mientras esté *Nuevo* o en *Subsanación requerida*. |

![Captura 19a. Víctima y descripción de la actuación](manual-seguridad-personas-bienes/img/32-vigilancia-actuacion.png)

*Captura 19a. Fecha de registro, víctima y descripción de la actuación.*

| # | Qué hacer |
|:--:|---|
| **1** | **Fecha y hora de registro:** las asigna el sistema; solo se muestran. |
| **2** | **Tipo de registro:** además de los anteriores, *Ronda rutinaria* y *Atención de una situación reportada*. Escriba aparte la **fecha y hora de los hechos**. |
| **3** | Al elegir el rol **Víctima** aparece **Datos del presunto agresor / persona señalada** (opcional): ¿se encontró en el lugar?, y si sí, ¿fue posible capturar sus datos? Con **Presunto agresor** pasa lo contrario (datos de la víctima) y con **Otro interviniente / testigo** se abren ambos. |
| **4** | **Sección 5 — Descripción de la actuación:** preguntas Sí / No / No aplica, evidencias y su tipo, cámaras de seguridad (Sí / No / Pendiente de verificación) y archivos de soporte. |

---

## 11. Indicadores SPyB

**Menú → Seguridad (SPyB) → Indicadores SPyB**, o el botón **Tablero de indicadores** de la bandeja. Permite a Coordinación evaluar la oportunidad y efectividad del componente de seguridad.

![Captura 20. Tablero de indicadores](manual-seguridad-personas-bienes/img/23-indicadores.png)

*Captura 20. Tablero de indicadores y trazabilidad.*

| # | Qué ver |
|:--:|---|
| **1** | **Distribución por tipo de registro:** novedades, alertas, PQRS e informes. |
| **2** | **Canal de recepción:** por dónde llegan los reportes. |
| **3** | **Trazabilidad de la regla Persona ≠ Caso ≠ Actuación:** cuántas actuaciones se vincularon a un caso y cuántas se cerraron como independientes. |

---

## 12. Ejecutar una orden de acompañamiento (vigilante)

Esta pantalla **no está en el menú**: el vigilante abre el **enlace seguro** que le envió el analista (o escanea su código QR).

![Captura 21. Ejecución de la orden](manual-seguridad-personas-bienes/img/08-ejecutar-orden.png)

*Captura 21. Pantalla del vigilante para ejecutar una orden.*

| # | Qué hacer |
|:--:|---|
| **1** | Lea la **ficha de la orden**: código, persona, origen, destino, horario y prioridad. Es lo único que verá del caso. |
| **2** | **Sección 1 — Vigilante responsable.** Escriba su cédula y su nombre en campos separados. |
| **3** | **Sección 2 — Horarios y trayecto real:** fecha y hora de inicio y de fin (la de fin posterior a la de inicio, sin fechas futuras). |
| **4** | Complete el informe: seguridad y presunto agresor, incidentes y registro audiovisual. Los detalles se piden solo si marca que ocurrió algo. |

Al terminar, el sistema confirma «Acompañamiento documentado exitosamente» y la orden pasa a *Finalizada* en la bandeja del analista.

---

## 13. Cómo practicar con datos de demostración

Estos datos ficticios existen **solo en las partes simuladas** (medidas, órdenes, cámaras, remisiones e indicadores). El registro de actuaciones, la bandeja del analista y las solicitudes usan el sistema real, así que allí **no** existen `SPB-2026-00001` ni `SOL-EJEMPLO-A/B`.

| Dato | Escenario |
|---|---|
| Documento `1035987456` | Persona con medida de protección activa (caso `CAS-2026-0012`). |
| Documento `71234567` | Persona con una ronda preventiva vigente. |
| Actuación `SPB-2026-00001` | Aparece en **Nuevos**; sirve para practicar la vinculación, la subsanación y las órdenes. |
| Actuaciones en **En revisión** y **Pendiente vinculación** | Una de cada una, para ver cada etapa. |
| Órdenes `ORD-SPB-2026-0001` y `…0002` | Aparecen en **Acompañamientos**. |
| Solicitudes `SOL-EJEMPLO-A` y `SOL-EJEMPLO-B` | Aparecen en **Solicitudes de acompañamiento**; sirven para practicar la asignación. |
| Enlace `/seguridad/orden/token-orden-demo-001` | Pantalla del vigilante para ejecutar una orden. |

En **Registro de solicitud** (sección 9) la búsqueda por documento consulta personas reales.

Para ver todas las pantallas, ingrese con una cuenta con rol **Administrador**. Los datos simulados existen solo con la configuración de desarrollo y **nunca** se activan en un entorno desplegado. Use **Salida rápida** (botón rojo, `Alt + Q` o doble `Esc`) si necesita cerrar la pantalla de inmediato.

---

## 14. Preguntas frecuentes

| Pregunta | Respuesta |
|---|---|
| **Registré un reporte y no lo veo en la bandeja del analista.** | Los reportes de vigilancia y las recepciones de la Central llegan a **Nuevos**. Las solicitudes de acompañamiento tienen su propia pestaña, **Solicitudes de acompañamiento**. Si usó **Todos los reportes y casos**, lo verá en cualquier estado. |
| **¿A quién le llega la solicitud de cámara (dice «enviada»)?** | Queda en la pestaña **Cámaras** del analista, que sigue su extracción y su entrega. El video no se guarda en CASILDA. |
| **¿A dónde van las órdenes de acompañamiento?** | A **Acompañamientos**. El vigilante las abre con el enlace seguro o el QR. La Central también puede emitirlas. |
| **¿Cómo pasa una actuación a «Pendiente vinculación»?** | Cuando los hechos ya se analizaron y falta decidir si pertenece a un caso. El sistema fija ese estado; el analista no lo elige. |
| **¿Cuándo se convierte en caso?** | Cuando el analista, en la ficha, responde **¿es VBG?**, marca las categorías y pulsa **Guardar y crear caso**, o cuando la vincula a un caso existente con justificación. |
| **¿Dónde se consultan los informes de acompañamiento?** | En la **ficha de la actuación** (sección 7.4), en el bloque «Informes de acompañamiento». |
| **¿«Vincular caso» siempre aparece?** | No: solo si existen casos con la misma identificación. El sistema nunca vincula solo. |
| **¿Dónde actualizo la referencia del archivo institucional?** | En **Cámaras → Actualizar custodia**. |
| **¿Dónde veo todos los casos y reportes, sin importar el estado?** | En **Todos los reportes y casos**; el ojo abre la ficha con lo generado en SPyB. |
| **¿Quién puede repartir una solicitud de acompañamiento?** | La Central y el analista, con **Asignar** en la pestaña **Solicitudes de acompañamiento**. |

---

## 15. Qué cambió el 4 de diciembre de 2026

El comparativo con el antes y el después está en `docs/evidencias/seguridad-personas-bienes/antes-y-despues-revision-2026-12-04.md`. Las capturas de este manual corresponden a la versión actual.

## 16. Qué cambió el 14 de diciembre de 2026

- **Conectado al sistema real:** registro de actuaciones (con archivos), bandeja del analista y solicitudes de acompañamiento.
- **Crear el caso** ahora **solicita** el caso al Equipo de atención y deja la actuación en *Caso solicitado*.
- **Coordinación** consulta en solo lectura; observar es del analista y la Central, decidir es del analista, y asignar solicitudes es de la Central y el analista.
- **Reporte de vigilancia:** sube sus archivos tras guardar el reporte. El rol de vigilante (`SPB_VIGILANTE`) aún no existe en el sistema real: hoy lo usan Central, analista, Coordinación y Administración.
- **Sigue simulado:** medidas activas, órdenes, cámaras, remisiones e indicadores.
- **Las capturas** no se regeneraron: muestran la versión anterior con datos de demostración.
