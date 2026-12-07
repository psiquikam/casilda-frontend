# Manual de usuario: Equipo de Atención

> **Para quién es:** personas del Equipo de Atención (Coordinación, Profesionales y Revisión) y de Administración que usan CASILDA para recibir solicitudes de acompañamiento, repartirlas, contactar a la persona, agendar citas y documentar la atención. También sirve a producto, gestión, desarrollo e infraestructura para entender qué hace el módulo y cómo está construido.
> **Versión:** 7 de diciembre de 2026 · **Alcance:** las cinco opciones del menú «Equipo de atención»: Nueva solicitud (`/solicitud-acompanamiento`), Bandeja de reparto (`/consulta`), Bandeja de contacto (`/mis-asignaciones`), Citas y agendamiento (`/cita`) y Casos (`/registro-atencion`), más el registro de la primera atención (`/registro-caso`).

> 📖 **Cómo leer este manual.** Las secciones 1 a 14 están escritas para cualquier persona, sin términos técnicos, y siguen el mismo orden del trabajo diario. Las secciones 15 a 22 explican cómo se construyó, qué servicios usa y cómo viaja la información; están pensadas para desarrollo e infraestructura.

> 🔎 **Cómo leer las capturas.** Los **círculos numerados** de color naranja señalan dónde actuar. Cada captura va seguida de una tabla con el mismo número que dice qué hacer en ese punto. Todas las capturas usan **personas y casos ficticios** («Ejemplo Uno», «SOL-6», «CAS-2026-000031»): no corresponden a ninguna persona real.

> ⚠️ **Este módulo guarda datos reales.** A diferencia de Línea Alma o Seguridad a Personas y Bienes, aquí no hay servidor simulado: lo que se registra queda en la base de datos del entorno donde se trabaja. No use datos de prueba en producción ni datos reales en el ambiente de pruebas.

---

## 1. Qué hace este módulo y qué valor aporta

Cuando una persona de la comunidad universitaria pide acompañamiento por una situación de violencia o discriminación, el Equipo de Atención debe recibir la solicitud, decidir quién la atiende, contactar a la persona, citarla, atenderla y hacer seguimiento hasta el cierre. El módulo **Equipo de Atención** pone todo ese recorrido en un solo lugar.

Con el módulo usted puede:

1. **Registrar una solicitud** de acompañamiento, hecha por la propia persona o por un tercero que la remite.
2. **Repartir** cada solicitud a un profesional o dupla, con tipo de reparto, servicio y observaciones.
3. **Contactar** a la persona, dejar constancia de cada intento y **agendar la primera cita**.
4. **Gestionar las citas**: reprogramar, cancelar, marcar como atendida o registrar inasistencia.
5. **Registrar la primera atención** y **crear el caso**, que recibe un código propio.
6. **Documentar** el hecho, el presunto agresor, las apreciaciones, los acuerdos, las rutas activadas, las remisiones y los compromisos.
7. **Agendar seguimientos** y registrar cada nueva atención sobre el mismo caso.
8. **Consultar el historial** de atenciones de un caso y cambiar su estado hasta el cierre.

**Qué aporta.** Todo el recorrido queda en un mismo sistema y cada paso queda registrado con su fecha. La Coordinación ve qué solicitudes están sin repartir y a qué personas falta citar. El profesional encuentra en la atención lo que la persona ya contó al pedir ayuda, sin hacérselo repetir. Y la Universidad obtiene información consistente para la vigilancia en salud pública de las violencias basadas en género.

> 🔒 **Información sensible.** Este módulo contiene relatos de hechos, datos de identificación y datos de salud. Consulte solo lo que necesita para su labor, no deje la sesión abierta en equipos compartidos y use la **Salida rápida** (botón rojo, `Alt + Q`) si debe cerrar de inmediato.

---

## 2. El recorrido de una solicitud

Las cinco opciones del menú son, en orden, los pasos del recorrido. Cada pantalla alimenta a la siguiente.

```mermaid
flowchart TD
    A([Persona pide<br/>acompañamiento]) --> B[1. Nueva solicitud]
    B --> C[2. Bandeja de reparto<br/>Coordinación asigna]
    C --> D[3. Bandeja de contacto<br/>Llamada a la persona]
    D -- Concerta cita --> E[4. Citas y agendamiento]
    D -- No contesta --> D
    D -- Desiste --> X([Queda constancia<br/>del desistimiento])
    E -- Asiste --> F[Primera atención<br/>Se crea el caso]
    E -- No asiste --> D
    F --> G[5. Casos]
    G -- Agendar seguimiento --> E
    E -- Cita de seguimiento<br/>atendida --> H[Nueva atención<br/>sobre el mismo caso]
    H --> G
    G -- Estado Cerrado --> Z([Caso cerrado])
```

| Paso | Pantalla | Quién lo hace | Resultado |
|:--:|---|---|---|
| 1 | **Nueva solicitud** | Cualquier persona del equipo | Solicitud con código `SOL-N`, en estado «Esperando reparto». |
| 2 | **Bandeja de reparto** | Coordinación o Administración | Solicitud «Repartida» a un profesional o dupla. |
| 3 | **Bandeja de contacto** | Profesional, Coordinación o Administración | Intentos de contacto registrados y, si la persona acepta, primera cita. |
| 4 | **Citas y agendamiento** | Profesional, Coordinación o Administración | Cita atendida, reprogramada, cancelada o con inasistencia. |
| 5 | **Primera atención** (desde la cita) | Profesional, Coordinación o Administración | Caso creado con código `CAS-…`. |
| 6 | **Casos** | Todo el equipo | Historial, seguimientos y estado del caso. |

---

## 3. Quién puede hacer qué

| Acción | Administración | Coordinación | Profesional | Revisión |
|---|:--:|:--:|:--:|:--:|
| Ver el menú «Equipo de atención» | ✅ | ✅ | ✅ | ✅ |
| Registrar una solicitud nueva | ✅ | ✅ | ✅ | ✅ |
| Entrar a la Bandeja de reparto | ✅ | ✅ | No | No |
| Repartir, editar o visualizar una solicitud | ✅ | ✅ | No | No |
| Entrar a la Bandeja de contacto y registrar intentos | ✅ | ✅ | ✅ | No |
| Ver la lista de citas | ✅ | ✅ | ✅ | ✅ |
| Reprogramar, cancelar, marcar atendida o inasistencia | ✅ | ✅ | ✅ | No |
| Registrar la primera atención y crear el caso | ✅ | ✅ | ✅ | No |
| Ver la lista de casos | ✅ | ✅ | ✅ | ✅ |
| Ver el historial de un caso y agendar seguimiento | ✅ | ✅ | ✅ | No |
| Registrar una atención de seguimiento | ✅ | ✅ | ✅ | No |

Los roles son `ADMIN`, `COORDINADOR`, `PROFESIONAL` y `REVISOR`. Las opciones que su rol no puede usar **no aparecen en el menú**. Si escribe la dirección a mano, el sistema lo lleva a «Acceso denegado».

La **Revisión** consulta: ve las listas de citas y de casos, pero sin la columna «Acciones».

Las bandejas son **compartidas**: todos los profesionales ven todas las solicitudes repartidas y todas las citas, no solo las propias. Use los filtros de «Asignado a» o «Profesional asignado» para ver las suyas.

---

## 4. Cómo entrar

1. Inicie sesión en CASILDA con su cuenta.
2. En el menú lateral abra la sección **Equipo de atención**.
3. Elija la opción que necesita. Están en el orden del recorrido.

![Captura 1. Menú lateral con la sección Equipo de atención](img/01-menu.png)

*Captura 1. Menú lateral con la sección Equipo de atención.*

| # | Qué es |
|:--:|---|
| **1** | Abra o cierre la sección **Equipo de atención** con un clic. |
| **2** | **Nueva solicitud**: registrar una solicitud de acompañamiento. |
| **3** | **Bandeja de reparto**: asignar cada solicitud. Solo Coordinación y Administración. |
| **4** | **Bandeja de contacto**: llamar a la persona y agendar la primera cita. |
| **5** | **Citas y agendamiento**: gestionar las citas y abrir el registro de la atención. |
| **6** | **Casos**: consultar los casos, su historial y agendar seguimientos. |

---

## 5. Conceptos que conviene conocer

| Concepto | Qué significa |
|---|---|
| **Solicitud** | El pedido de acompañamiento. Tiene código `SOL-N`. Todavía no es un caso. |
| **Solicitud directa** | La hace la misma persona que necesita el acompañamiento. |
| **Solicitud indirecta** | La hace un tercero (el **remitente**) en nombre de otra persona. |
| **Reparto** | Decisión de Coordinación sobre qué profesional o dupla atiende la solicitud. |
| **Dupla** | Equipo de dos profesionales, por ejemplo psicología y derecho. |
| **Intento de contacto** | Cada llamada a la persona. El sistema admite **dos** por solicitud. |
| **Desistimiento** | La persona contesta y decide no continuar. Queda constancia con su motivo. |
| **Cita** | Encuentro con fecha y hora. Puede ser **Primera cita** o **Seguimiento**. |
| **Primera atención** | Lo que se registra en la primera cita. Al guardarla **nace el caso**. |
| **Caso** | El expediente de la persona, con código `CAS-…`. Agrupa todas sus atenciones. |
| **Atención** | Cada encuentro documentado dentro de un caso. |
| **VBG** | Violencia basada en género. |
| **Ruta** | Camino institucional que se activa: interna (dentro de la Universidad) o externa (otra entidad). |
| **Remisión** | Envío de la persona a otra instancia para que reciba un servicio. |

### Estados de una solicitud

```mermaid
flowchart LR
    A([Se registra]) --> B[Esperando reparto]
    B -- Coordinación reparte --> C[Repartida]
    C -- Se reparte de nuevo --> C
    C -- La decide el servidor --> D[Cerrado]
```

| Estado en pantalla | Qué significa | Dónde aparece |
|---|---|---|
| **Esperando reparto** | Nadie la tiene asignada todavía. | Bandeja de reparto |
| **Repartida** | Tiene profesional o dupla. Ya está en la Bandeja de contacto. | Bandeja de reparto y Bandeja de contacto |
| **Cerrado** | El proceso terminó. La pantalla solo lo muestra: no hay un botón para cerrar una solicitud. | Bandeja de reparto |

### Estados de una cita

| Estado | Qué significa | Qué se puede hacer |
|---|---|---|
| **Programada** | Tiene fecha y hora vigentes. | Reprogramar, cancelar y, desde la hora de la cita, atender o registrar inasistencia. |
| **Reprogramada** | Se cambió su fecha. Se comporta igual que la programada. | Lo mismo. |
| **Atendida** | La persona asistió. | Registrar la atención. |
| **Inasistencia** | La persona no asistió. | Volver a contactarla y agendar otra cita. |
| **Cancelada** | Se canceló con un motivo. | Nada más. |

---

## 6. Nueva solicitud

**Para qué sirve:** dejar registrado un pedido de acompañamiento, con los datos mínimos para poder contactar a la persona.

Entre por **Equipo de atención → Nueva solicitud**. La pantalla se titula «Solicitud de acompañamiento» y se va desplegando a medida que usted responde.

### Paso 1. Tipo y medio de la solicitud

![Captura 2. Tipo y medio de la solicitud](img/02-solicitud-inicio.png)

*Captura 2. Tipo y medio de la solicitud.*

| # | Qué hacer |
|:--:|---|
| **1** | Elija **Solicitud directa** si quien pide es la persona que requiere el acompañamiento, o **Solicitud indirecta** si un tercero reporta el caso de otra persona. |
| **2** | Elija el medio por el que llegó: **Presencial** o **Virtual**. |

Hasta que no elija el tipo, el resto del formulario no aparece.

### Paso 2. Datos del solicitante

![Captura 3. Datos del solicitante, correos y teléfonos](img/03-solicitud-solicitante.png)

*Captura 3. Datos del solicitante, correos y teléfonos.*

| # | Qué hacer |
|:--:|---|
| **1** | Elija el tipo de documento, escriba el número y haga clic en la **lupa** (o presione Enter). Si la persona ya existe, el sistema llena nombres, fecha de nacimiento, correos y teléfonos. |
| **2** | **Identidad de género** es obligatoria. Pregúntela; no la suponga. |
| **3** | **Correos electrónicos**: use el botón **+** para agregar. Debe haber al menos uno. |
| **4** | **Teléfonos**: use el botón **+**. Debe haber al menos uno. |

**Reglas de los campos**

| Campo | Obligatorio | Regla |
|---|:--:|---|
| Tipo de documento | Sí | Una persona mayor de edad no puede registrarse con tarjeta de identidad. |
| Número de documento | Sí | Sin puntos ni espacios. La longitud máxima depende del tipo (cédula 10, tarjeta de identidad 11, pasaporte 16). |
| Fecha de nacimiento | No | Debe ser anterior a hoy. Se elige en el calendario. |
| Primer nombre y primer apellido | Sí | |
| Segundo nombre y segundo apellido | No | |
| Identidad de género | Sí | |
| Vínculo con la universidad | No | |
| Correos electrónicos | Sí, al menos uno | El correo institucional debe terminar en `@udea.edu.co`. |
| Teléfonos | Sí, al menos uno | Exactamente 10 dígitos. |
| Observaciones de correo y de teléfono | No | Útiles para anotar horarios o preferencias de contacto. |

![Captura 4. Ventana para agregar un correo](img/05-modal-correo.png)

*Captura 4. Ventana para agregar un correo.*

Elija el tipo, escriba el correo y haga clic en **Agregar a la lista**. La ventana de teléfonos funciona igual, con el botón **Agregar**.

### Si la solicitud es indirecta

Aparecen dos pestañas. Complete primero la del remitente y después la del solicitante.

![Captura 5. Solicitud indirecta: información del remitente](img/04-solicitud-indirecta.png)

*Captura 5. Solicitud indirecta: información del remitente.*

| # | Qué hacer |
|:--:|---|
| **1** | **Información del remitente**: quién reporta. Son obligatorios primer nombre, primer apellido, cargo, campus, unidad administrativa y unidad académica. |
| **2** | **Información del solicitante**: la persona que necesita el acompañamiento. Tiene los mismos campos del paso 2. |
| **3** | La lupa busca al funcionario por documento y llena sus nombres. |

### Paso 3. Información de los hechos

![Captura 6. Lugar y descripción de los hechos](img/06-solicitud-hechos.png)

*Captura 6. Lugar y descripción de los hechos.*

| # | Qué hacer |
|:--:|---|
| **1** | **Lugar de ocurrencia (opcional)**. Elija *Dentro de la universidad* (campus, facultad, bloque y espacio) o *Fuera de la universidad* (una descripción del lugar). |
| **2** | **Descripción de los hechos**. Es obligatoria. Escriba lo que la persona cuenta, en sus palabras, sin pedirle más detalle del necesario. |

### Paso 4. Presunta persona agresora y evidencias

![Captura 7. Presunta persona agresora, UAD y evidencias](img/07-solicitud-agresor-evidencias.png)

*Captura 7. Presunta persona agresora, UAD y evidencias.*

| # | Qué hacer |
|:--:|---|
| **1** | **Presunta persona agresora (opcional)**. Registre solo lo que la persona conozca. Si elige el vínculo «Otro», aparece un campo «¿Cuál…?». |
| **2** | **Atención disciplinaria por la UAD**. Aparece solo si la persona señalada pertenece a la comunidad universitaria. Pregunte si la persona solicita que la Unidad de Asuntos Disciplinarios conozca el caso. Por defecto queda en **No**. |
| **3** | **Evidencias (opcional)**. Haga clic en la zona para elegir archivos. Puede elegir varios. |
| **4** | **Enviar solicitud**. |

### Paso 5. Enviar

Si falta algún dato obligatorio, la solicitud no se envía y aparece un resumen arriba del formulario.

![Captura 8. Resumen de campos por revisar](img/08-solicitud-errores.png)

*Captura 8. Resumen de campos por revisar.*

| # | Qué hacer |
|:--:|---|
| **1** | Lea el resumen. Cada nombre de campo es un enlace que lo lleva directo a él. |

Cuando todo está completo, el sistema confirma el registro.

![Captura 9. Confirmación de solicitud creada](img/09-modal-solicitud-creada.png)

*Captura 9. Confirmación de solicitud creada.*

Al hacer clic en **Entendido** el sistema lo lleva a la Bandeja de reparto.

> ℹ️ **Lo que conviene saber.**
> - **No hay borrador.** Si recarga la página antes de enviar, pierde lo escrito.
> - El botón **Limpiar** vacía todo el formulario después de pedir confirmación.
> - Si su rol es Profesional o Revisión, al hacer clic en «Entendido» verá «Acceso denegado», porque la Bandeja de reparto es solo de Coordinación. **La solicitud sí quedó registrada.**
> - Si los archivos no se pudieron adjuntar, el mensaje lo dice: «El requerimiento fue registrado, pero las evidencias no pudieron adjuntarse». La solicitud queda creada sin ellos.

---

## 7. Bandeja de reparto

**Para qué sirve:** que Coordinación vea todas las solicitudes y decida quién atiende cada una.

Entre por **Equipo de atención → Bandeja de reparto**. Solo la ven Coordinación y Administración. El servidor entrega la lista ya ordenada para el reparto.

![Captura 10. Bandeja de reparto](img/10-reparto-bandeja.png)

*Captura 10. Bandeja de reparto.*

| # | Qué es |
|:--:|---|
| **1** | **Filtros**, uno por columna: nombre, documento, estado, profesional o dupla, tipo de reparto y fecha. |
| **2** | **Estado**: «Esperando reparto», «Repartida» o «Cerrado». Siempre con texto, no solo con color. |
| **3** | **Detalle**: despliega la descripción del caso, los datos de contacto y la presunta persona agresora. |
| **4** | **Repartir caso**: abre la ventana de reparto. También sirve para **reasignar** una solicitud ya repartida. |
| **5** | **Visualizar detalle**: abre la solicitud completa en modo lectura. |
| **6** | **Editar solicitud**: abre la misma ventana para corregir datos. |
| **7** | **Paginación**: 5, 10 o 20 registros por página. |

A la derecha de «Editar» hay un cuarto botón, **Eliminar solicitud**. Pide confirmación y no se puede deshacer. No lo use sobre solicitudes que ya tengan citas o atenciones (ver la sección 22).

> ℹ️ **Los filtros buscan en la página que está viendo**, no en todas las solicitudes. Si no encuentra una, aumente los registros por página o pase a la siguiente.

### Ver el detalle sin abrir la solicitud

![Captura 11. Detalle desplegado de una solicitud](img/11-reparto-detalle.png)

*Captura 11. Detalle desplegado de una solicitud.*

| # | Qué muestra |
|:--:|---|
| **1** | Descripción del caso, tipo de solicitud, teléfono, correo y lo que se registró de la presunta persona agresora. Sirve para decidir el reparto sin abrir otra ventana. |

### Repartir una solicitud

1. Haga clic en **Repartir caso** en la fila de la solicitud.
2. Complete los cuatro campos.
3. Haga clic en **Confirmar reparto**.

![Captura 12. Ventana de reparto](img/12-modal-reparto.png)

*Captura 12. Ventana de reparto.*

| # | Campo | Cómo diligenciarlo |
|:--:|---|---|
| **1** | **Tipo de reparto** | Prioritaria, Ordinaria o Seguimiento. |
| **2** | **Servicio** | El servicio que requiere la persona. |
| **3** | **Profesional o dupla** | Se habilita después de elegir el servicio y solo muestra los profesionales activos de ese servicio. |
| **4** | **Observaciones del reparto** | Obligatorias. Máximo 500 caracteres. Escriba lo que la persona asignada debe saber antes de llamar. |
| **5** | **Confirmar reparto** | Guarda y procesa la notificación. Puede tardar unos segundos. |

![Captura 13. Confirmación del reparto](img/13-modal-reparto-realizado.png)

*Captura 13. Confirmación del reparto.*

El mensaje final le dice qué pasó con el correo de notificación:

| Mensaje | Qué significa |
|---|---|
| «El reparto se guardó y se enviaron los correos de notificación.» | Todo salió bien. |
| «El reparto se guardó, pero no se pudo enviar el correo a todos los destinatarios. Comuníquese con soporte.» | **El reparto sí quedó guardado.** Avise usted a la persona asignada. |
| «El reparto se guardó correctamente. La notificación de correo no está activada.» | El entorno no envía correos. Avise por otro medio. |
| «El reparto se guardó correctamente. No se recibió el estado de la notificación de correo.» | No se sabe si el correo salió. Confirme con la persona asignada. |

> ℹ️ Al reasignar, la ventana abre vacía: no trae el tipo, el servicio ni las observaciones del reparto anterior.

### Visualizar o editar una solicitud

![Captura 14. Solicitud completa en modo lectura](img/14-modal-detalle-solicitud.png)

*Captura 14. Solicitud completa en modo lectura.*

| # | Pestaña | Qué contiene |
|:--:|---|---|
| **1** | **Solicitante** | Identificación, nombres, identidad de género, vínculo, correos y teléfonos. |
| **2** | **Hechos y situación** | Descripción, lugar de los hechos y evidencias. |
| **3** | **Presunta persona agresora** | Identificación, nombre, vínculos, información adicional y remisión a UAD. |

Si la solicitud es indirecta, hay una pestaña más al inicio: **Remitente**.

En modo **Editar**, cambie lo necesario y haga clic en **Guardar**. La solicitud debe conservar al menos un correo, un teléfono y la descripción de los hechos.

---

## 8. Bandeja de contacto

**Para qué sirve:** llamar a la persona, dejar constancia de cada intento y agendar la primera cita.

Entre por **Equipo de atención → Bandeja de contacto**. Aparecen las solicitudes ya repartidas.

![Captura 15. Bandeja de contacto](img/15-contacto-bandeja.png)

*Captura 15. Bandeja de contacto.*

| # | Qué es |
|:--:|---|
| **1** | Filtro **Última cita**. Elija «Sin agendar» para ver a quién falta citar. |
| **2** | **Sin agendar**: la solicitud no tiene una cita vigente. Si ya la tiene, se ve la fecha, la hora y el estado. |
| **3** | **Registrar intento de contacto**. Se apaga cuando la solicitud ya tiene dos intentos. |
| **4** | **Ver historial** de los contactos anteriores. |
| **5** | **Registrar desistimiento**. |

Las columnas muestran además a quién está asignada, el tipo de asignación y la fecha y hora del reparto.

### Registrar un intento de contacto

1. Haga clic en el ícono del teléfono.
2. Revise la fecha y la hora. Vienen con el momento actual.
3. Elija el **Resultado** y escriba las observaciones.
4. Haga clic en **Guardar registro**.

![Captura 16. Registro de un intento de contacto](img/16-modal-contacto.png)

*Captura 16. Registro de un intento de contacto.*

| # | Campo | Cómo diligenciarlo |
|:--:|---|---|
| **1** | **Resultado** | Qué pasó en la llamada. La jornada (Mañana o Tarde) la calcula el sistema con la hora. |
| **2** | **Observaciones detalladas** | Obligatorias. Escriba lo necesario para que otra persona entienda el intento. |
| **3** | **Fecha de cita** y **Hora de cita** | Aparecen **solo** con el resultado «Contesta y se concerta cita». Deben ser actuales o futuras. |
| **4** | **Guardar registro** | Guarda el intento. Si se concertó cita, el sistema la crea y confirma con «Cita agendada». |

> ⚠️ **La primera cita solo se agenda aquí.** Elija el resultado «Contesta y se concerta cita» y complete fecha y hora. No hay otro lugar para crear la primera cita.

**Reglas**

- Cada solicitud admite **dos intentos**. Al llegar al tope, el botón muestra «Máximo de intentos alcanzado». El historial y el desistimiento siguen disponibles.
- Un desistimiento también cuenta como intento.
- Si la solicitud aparece como «Sin asignar», las tres acciones quedan apagadas hasta que Coordinación la reparta.

### Consultar el historial

![Captura 17. Historial de contactos](img/17-modal-historial-contacto.png)

*Captura 17. Historial de contactos.*

Muestra fecha, hora, resultado y observación de cada intento. Es solo de lectura.

### Registrar un desistimiento

Úselo cuando la persona contesta y decide no continuar.

![Captura 18. Registro de desistimiento](img/18-modal-desistimiento.png)

*Captura 18. Registro de desistimiento.*

El resultado queda fijo en «Contesta y desiste». Escriba el **Motivo del desistimiento** con las palabras de la persona, sin juicios, y haga clic en **Registrar desistimiento**.

---

## 9. Citas y agendamiento

**Para qué sirve:** ver todas las citas, cambiar su fecha, registrar si la persona asistió y abrir el registro de la atención.

Entre por **Equipo de atención → Citas y agendamiento**.

![Captura 19. Lista de citas y sus acciones](img/19-citas.png)

*Captura 19. Lista de citas y sus acciones.*

| # | Acción | Cuándo aparece |
|:--:|---|---|
| **1** | **Reprogramar cita** | En citas programadas o reprogramadas. |
| **2** | **Cancelar** | En citas programadas o reprogramadas. |
| **3** | **Registrar primera atención y crear caso** | En primeras citas que todavía no tienen caso. |
| **4** | **Registrar inasistencia** | En citas programadas o reprogramadas. |
| **5** | **Marcar cita como atendida** | En citas de seguimiento. |
| **6** | **Agregar atención al caso existente** | En citas de seguimiento ya atendidas. |

La columna **Tipo** distingue «Primera cita» de «Seguimiento». Cuando la solicitud ya tiene caso, debajo se lee su código.

> ⏱️ **Las acciones de atención e inasistencia se encienden cuando llega la fecha y hora de la cita.** Antes aparecen apagadas, con el aviso «Disponible a partir de la fecha y hora de la cita». En la captura, la cita #21 es futura y por eso solo permite reprogramar y cancelar.

### Reprogramar una cita

![Captura 20. Reprogramar una cita](img/20-modal-reprogramar.png)

*Captura 20. Reprogramar una cita.*

Elija la nueva **Fecha de cita** y **Hora de cita**, el **Motivo** y, si quiere, una observación. La fecha y hora deben ser futuras. Revise la hora: la ventana propone las 08:00, no la hora que tenía la cita. Confirme con **Confirmar Reprogramación**.

### Cancelar una cita

![Captura 21. Cancelar una cita](img/21-modal-cancelar.png)

*Captura 21. Cancelar una cita.*

Elija el **Motivo**, escriba la justificación y confirme con **Confirmar Cancelación**. Para darle otra cita a la persona, vuelva a la Bandeja de contacto.

### Marcar una cita como atendida

![Captura 22. Confirmación de cita atendida](img/22-modal-cita-atendida.png)

*Captura 22. Confirmación de cita atendida.*

Aplica a las citas de seguimiento. Después de confirmar, en la misma fila aparece el botón para **agregar la atención al caso**.

### Registrar una inasistencia

![Captura 23. Confirmación de inasistencia](img/23-modal-inasistencia.png)

*Captura 23. Confirmación de inasistencia.*

La cita queda como inasistencia y **no se crea un caso**. Contacte de nuevo a la persona y programe otra cita.

> ℹ️ Reprogramar, cancelar, marcar atendida y registrar inasistencia **no muestran un mensaje de éxito**: la lista se recarga y la fila cambia de estado. Verifíquelo en la columna «Estado de cita».

---

## 10. Primera atención: cómo se crea el caso

**Para qué sirve:** documentar el primer encuentro con la persona. Al guardar la documentación, la solicitud se convierte en un **caso** con código propio.

**Cómo se entra.** Solo desde **Citas y agendamiento**, con el botón **Registrar primera atención y crear caso** (número 3 de la captura 19). Si abre la dirección directamente, verá «No hay una cita seleccionada» y el botón «Ir a citas».

> ⚠️ **Lea esto antes de empezar.** Mientras el caso no exista, **nada se guarda**. El aviso de la pantalla lo dice: «Los datos se guardarán al completar la documentación del caso y cargar el consentimiento. Si sale antes, deberá ingresarlos nuevamente». No cierre ni recargue la página a mitad del registro.

### El orden que funciona

| Orden | Pestaña | Qué hacer | ¿Bloquea la creación del caso? |
|:--:|---|---|:--:|
| 1 | **Datos de la persona** | Revisar y completar. | No |
| 2 | **Datos complementarios** | Revisar y completar. | No |
| 3 | **Registro de atención** | Elegir el **Servicio** y cargar el **consentimiento** en PDF. | **Sí** |
| 4 | **Documentación del caso** | Responder si es **VBG** y, si lo es, la **forma de ocurrencia**. Hacer clic en **Guardar**. | **Sí** |
| 5 | Las demás | Completar y guardar **cada pestaña por separado**. | Solo después de creado el caso |

El botón **Guardar** guarda **solo la pestaña que está viendo**. Antes de crear el caso, en las tres primeras pestañas responde que los datos «permanecen en el formulario». El caso nace cuando hace clic en **Guardar** estando en **Documentación del caso**.

### Datos de la persona

![Captura 24. Primera atención: datos de la persona](img/24-primera-atencion-persona.png)

*Captura 24. Primera atención: datos de la persona.*

| # | Qué es |
|:--:|---|
| **1** | **Volver a citas**. Si sale ahora, pierde lo escrito. |
| **2** | **Pestañas** del registro. Use las flechas de los extremos para ver las que no caben. |
| **3** | **Agregar discapacidad**, si aplica. |
| **4** | **Guardar**: guarda la pestaña activa. |

El documento, el tipo de documento, la fecha de nacimiento y los nombres vienen de la solicitud y no se editan aquí. Usted completa régimen de salud, EPS, lugar de nacimiento y de residencia, sexo, identidad de género, orientación sexual, pertenencia étnica y dirección (con el botón **Capturar dirección**).

La pestaña **Datos complementarios** pide el vínculo con la UdeA, la unidad académica, el programa (solo para estudiantes y egresados), la unidad administrativa, el campus y los correos y teléfonos.

### Registro de atención: servicio y consentimiento

![Captura 25. Servicio, forma de la entrevista y consentimiento](img/25-primera-atencion-registro.png)

*Captura 25. Servicio, forma de la entrevista y consentimiento.*

| # | Campo | Cómo diligenciarlo |
|:--:|---|---|
| **1** | **Servicio** | **Obligatorio.** Define además qué apreciaciones podrá registrar (ver la sección 11). |
| **2** | **Forma de la entrevista** | Dónde o cómo se hizo: oficina, virtual u otra. |
| **3** | **Consentimiento de atención inicial** | **Obligatorio.** Haga clic en el botón y elija el archivo. Solo PDF, máximo 10 MB. Debajo debe leerse «Consentimiento cargado». |

El tipo de solicitud, el profesional que atiende, la fecha y hora de la cita y la persona que registra los pone el sistema.

### Documentación del caso

![Captura 26. Documentación del caso](img/26-primera-atencion-documentacion.png)

*Captura 26. Documentación del caso.*

| # | Campo | Cómo diligenciarlo |
|:--:|---|---|
| **1** | **Violencia Basada en Género** | **Obligatorio.** Con «Sí» aparecen la temporalidad del hecho y la pestaña **VBG**. |
| **2** | **¿En qué forma ocurrió el hecho?** | **Obligatorio si respondió «Sí».** Presencial, virtual o mixta. |
| **3** | **Agregar hecho** | Abre una ventana para registrar cada hecho. Puede agregar varios. |
| **4** | **Guardar** | **Crea el caso.** |

También puede registrar hace cuánto ocurrió, el ámbito de ocurrencia, el departamento y la ciudad, el lugar de ocurrencia y la relación misional o institucional.

![Captura 27. Ventana para agregar un hecho](img/29-modal-hecho.png)

*Captura 27. Ventana para agregar un hecho.*

Cada hecho pide el mes y el año, un lugar específico opcional y una descripción de máximo 255 caracteres.

Si falta algo, el sistema lo dice con un mensaje:

| Mensaje | Qué falta |
|---|---|
| «Cargue el consentimiento de atención antes de crear el caso.» | El PDF de la pestaña Registro de atención. |
| «Seleccione el servicio de la atención.» | El servicio. |
| «Indique si el hecho corresponde a violencia basada en género.» | Responder Sí o No. |
| «Seleccione la forma de ocurrencia en la documentación del caso.» | La forma, cuando respondió Sí. |

Cuando todo está, el sistema crea el caso y muestra su código.

![Captura 28. Caso registrado](img/27-modal-caso-registrado.png)

*Captura 28. Caso registrado.*

Anote el código. Desde este momento el caso aparece en **Casos** y cada pestaña se puede guardar por separado.

### Pestaña VBG

Aparece solo si respondió «Sí» a violencia basada en género.

![Captura 29. Tipos de violencia](img/28-primera-atencion-vbg.png)

*Captura 29. Tipos de violencia.*

| # | Qué hacer |
|:--:|---|
| **1** | En cada tipo de violencia marque **Sí** o **No**. Con «Sí» se despliegan las modalidades para marcar las que apliquen. |
| **2** | La violencia sexual incluye además la **violencia facilitada por nuevas tecnologías**. |

Hay seis tarjetas: psicológica, física, sexual, institucional, patrimonial y por prejuicio.

### Presunto agresor

![Captura 30. Datos del presunto agresor](img/30-modal-presunto-agresor.png)

*Captura 30. Datos del presunto agresor.*

En la pestaña **Presunto agresor (opcional)** use el botón **+** para registrar cada persona señalada: nombres, vínculo con la universidad y vínculo con la víctima. Si elige «Otro», debe escribir cuál. Puede registrar varias personas. Si no se conoce el nombre, la tabla muestra «Desconocido».

Las pestañas **Apreciaciones psicojurídicas**, **Acuerdos**, **Compromisos**, **Seguimientos** y **Estado del Caso** son las mismas de una atención de seguimiento y se explican en la sección siguiente.

---

## 11. Atención de seguimiento

**Para qué sirve:** documentar cada nuevo encuentro sobre un caso que ya existe.

**Cómo se entra.** Desde **Citas y agendamiento**, en una cita de seguimiento ya atendida, con el botón **Agregar atención al caso existente** (número 6 de la captura 19).

![Captura 31. Registro de seguimiento](img/31-seguimiento-registro.png)

*Captura 31. Registro de seguimiento.*

| # | Qué es |
|:--:|---|
| **1** | El título indica que es un **Registro de seguimiento**. «Volver a casos» lo lleva a la lista. |
| **2** | Pestañas del seguimiento. «Datos de la persona» es solo de lectura. |
| **3** | **Guardar seguimiento**: guarda la pestaña activa. |

> ℹ️ **Guarde primero «Registro de atención».** Las pestañas de apreciaciones, acuerdos y compromisos se habilitan después. Si intenta guardar otra antes, verá «Guarde primero Registro de atención para habilitar las demás pestañas».

### Apreciaciones psicojurídicas

![Captura 32. Apreciaciones jurídicas y psicológicas](img/32-apreciaciones.png)

*Captura 32. Apreciaciones jurídicas y psicológicas.*

| # | Qué hacer |
|:--:|---|
| **1** | **Agregar apreciación jurídica** (máximo 255 caracteres). |
| **2** | **Agregar apreciación psicológica** (máximo 255 caracteres). |

Lo que puede registrar depende del **Servicio** elegido en «Registro de atención»:

| Servicio | Apreciaciones jurídicas | Apreciaciones psicológicas |
|---|:--:|:--:|
| Jurídico | ✅ | No |
| Psicología | No | ✅ |
| Dupla psicojurídica | ✅ | ✅ |

### Acuerdos, rutas y remisiones

![Captura 33. Acuerdos, rutas, remisiones y consentimiento](img/33-acuerdos.png)

*Captura 33. Acuerdos, rutas, remisiones y consentimiento.*

| # | Qué hacer |
|:--:|---|
| **1** | **¿Logró llegar a un acuerdo con la persona?** Con «No», el resto de la pestaña no se muestra. |
| **2** | **Rutas internas**: marque las que se activan dentro de la Universidad. Con «Otras» debe escribir cuál. |
| **3** | **Rutas externas**: marque las entidades a las que se acude. |
| **4** | **Remisiones**: use el botón **+** para registrar tipo, fecha e instancia. |
| **5** | **Consentimiento de acuerdos**: cargue el PDF (máximo 10 MB). Queda guardado al guardar la pestaña. |

> ⚠️ Si ya registró rutas o remisiones y cambia la respuesta a «No», el sistema pregunta **«¿Vaciar rutas y remisiones?»**. Si confirma, se eliminan de este caso.

### Compromisos

![Captura 34. Compromisos de la persona y del profesional](img/34-compromisos.png)

*Captura 34. Compromisos de la persona y del profesional.*

| # | Qué hacer |
|:--:|---|
| **1** | **Compromisos adquiridos por la persona atendida**: fecha de cumplimiento y compromiso. |
| **2** | **Compromisos adquiridos por el profesional o dupla**: fecha, profesional y compromiso. |

La **fecha de cumplimiento** es el día en que se cumplirá el compromiso, no el día en que se registra. Revise antes de agregar: un compromiso no se puede quitar desde la tabla.

### Seguimientos

![Captura 35. Agendar la próxima cita desde el registro](img/35-seguimientos.png)

*Captura 35. Agendar la próxima cita desde el registro.*

Esta pestaña tiene un solo botón, **Agendar seguimiento**, que programa la próxima cita del caso. No tiene nada para guardar.

### Estado del caso

![Captura 36. Estado del caso y grupo de atención](img/36-estado-caso.png)

*Captura 36. Estado del caso y grupo de atención.*

| # | Qué hacer |
|:--:|---|
| **1** | **Estado del caso**: abierto, en seguimiento o cerrado. Lo decide el equipo; el sistema no lo calcula. |

Para **cerrar un caso**, elija «Cerrado» y guarde. El sistema no pide motivo ni confirmación: verifique antes de guardar.

El **Grupo de atención** es de solo lectura. Muestra «Sin calcular» mientras el servidor no lo envíe.

---

## 12. Casos

**Para qué sirve:** ver todos los casos, consultar su historial y programar seguimientos.

Entre por **Equipo de atención → Casos**. Un caso aparece aquí después de registrar su primera atención.

![Captura 37. Lista de casos](img/37-casos.png)

*Captura 37. Lista de casos.*

| # | Qué es |
|:--:|---|
| **1** | **Filtros rápidos** por etapa (Todos, En seguimiento) y por estado (Todos, Sin asignar, Abierto activo, Cerrado). |
| **2** | **Estado de atención** del caso. La columna «Atenciones» dice cuántas tiene. |
| **3** | **Ver caso**: abre el historial de atenciones. |
| **4** | **Agendar seguimiento**: programa una nueva cita para el caso. |
| **5** | **Visualizar solicitud**: la solicitud original, en modo lectura. Solo Coordinación y Administración. |
| **6** | **Editar solicitud**. Solo Coordinación y Administración. |

Cada columna tiene además su propio filtro. Como en las bandejas, los filtros actúan sobre la página que está viendo.

> ⚠️ **Desde esta lista no se registra una atención.** Para documentar un seguimiento: agende la cita aquí, y cuando ocurra márquela como atendida en **Citas y agendamiento**. Allí aparece el botón para registrar la atención.

### Ver el historial de un caso

![Captura 38. Historial de atenciones de un caso](img/38-modal-historial-caso.png)

*Captura 38. Historial de atenciones de un caso.*

Muestra cada cita del caso con su tipo (primera atención o seguimiento), fecha, estado, profesional y observaciones.

### Agendar un seguimiento

![Captura 39. Agendar una cita de seguimiento](img/39-modal-agendar-seguimiento.png)

*Captura 39. Agendar una cita de seguimiento.*

Elija la fecha (desde mañana) y la hora, y haga clic en **Agendar seguimiento**. El sistema confirma con «¡Cita agendada!» y la cita aparece en **Citas y agendamiento** como «Seguimiento».

### Cómo ve la lista el rol de Revisión

![Captura 40. Lista de casos para el rol de Revisión](img/40-casos-revisor.png)

*Captura 40. Lista de casos para el rol de Revisión.*

La Revisión ve los casos y puede filtrarlos y desplegar el detalle, pero no tiene columna de acciones.

---

## 13. Mensajes y problemas frecuentes

| Lo que ve | Qué significa | Qué hacer |
|---|---|---|
| «Hay N campos por revisar antes de continuar» | Faltan datos obligatorios en la solicitud. | Use los enlaces del resumen para ir a cada campo. |
| «Agregue al menos un correo electrónico» o «un teléfono» | La solicitud necesita un medio de contacto de cada tipo. | Agréguelos con el botón **+**. |
| «Una persona mayor de edad no puede registrarse con tarjeta de identidad» | El tipo de documento no coincide con la edad. | Corrija el tipo de documento o la fecha de nacimiento. |
| «No se encontró solicitante con ese documento» | La persona no está registrada. | Escriba sus datos a mano. |
| «Acceso denegado» después de crear una solicitud | Su rol no entra a la Bandeja de reparto. | Nada. La solicitud quedó registrada. |
| «El reparto está bloqueado porque faltan catálogos o profesionales activos» | No hay profesionales o listas configuradas. | Pida a Administración que revise los maestros y los grupos profesionales. |
| «Máximo de intentos alcanzado» | La solicitud ya tiene dos intentos. | Registre desistimiento si aplica o consulte a Coordinación. |
| «Recupere el historial de contactos» | El historial no cargó y por seguridad no deja registrar. | Use **Reintentar** en el aviso de la bandeja. |
| «Disponible a partir de la fecha y hora de la cita» | La cita todavía no ocurre. | Espere a la hora de la cita o reprográmela. |
| «La fecha y hora deben ser futuras» | Reprogramó hacia el pasado. | Elija una fecha y hora posteriores. |
| «No hay una cita seleccionada» | Abrió la primera atención sin pasar por una cita. | Vaya a **Citas y agendamiento** y use el botón de la fila. |
| «Guarde primero la documentación del caso para crear el caso» | Intentó guardar otra pestaña antes de crear el caso. | Complete «Registro de atención» y guarde «Documentación del caso». |
| «El consentimiento de atención solo admite archivos en formato PDF» | El archivo no es PDF. | Conviértalo a PDF. Máximo 10 MB. |
| «No fue posible cargar «…» desde el servidor. Se muestran datos de respaldo.» | Una lista no llegó del servidor. | Recargue la página. Si persiste, avise a soporte antes de guardar. |
| «No fue posible guardar el registro de atención. Los datos siguen en el formulario; intente de nuevo.» | Falló la conexión o el servidor. | No cierre la página. Intente de nuevo en unos segundos. |
| Busqué un caso con el filtro y no aparece | El filtro solo mira la página cargada. | Aumente los registros por página o cambie de página. |

---

## 14. Recomendaciones de uso

- **Escriba lo necesario, con las palabras de la persona.** No le pida repetir su relato: lo que ya está en la solicitud se ve en la primera atención.
- **No suponga datos.** Identidad de género, orientación sexual y pertenencia étnica se preguntan; si la persona no quiere responder, déjelos sin diligenciar.
- **Complete el registro de la primera atención de una sola vez.** Antes de crear el caso no se guarda nada.
- **Guarde cada pestaña** antes de pasar a la siguiente cuando el caso ya existe.
- **Verifique el estado después de cada acción** sobre una cita: varias no muestran mensaje de éxito.
- **Use datos ficticios evidentes** en el ambiente de pruebas («Ejemplo Uno», documento 1000000001).
- **Cierre la sesión** al terminar, y use la Salida rápida si atiende en un espacio compartido.

---

## 15. Cómo está construido (para desarrollo)

El módulo vive en el frontend (`casilda-frontend`, Angular 21, componentes standalone con carga diferida por ruta) y consume el backend (`casilda-backend`, Spring Boot). **No tiene servidor simulado activo**: `environment.datosDemostracion` está en `false` en los tres entornos.

### Rutas

| Ruta | Título | Componente | Roles |
|---|---|---|---|
| `/solicitud-acompanamiento` | Nueva solicitud | `FormularioAcompanamientoComponent` | ADMIN, COORDINADOR, PROFESIONAL, REVISOR, USUARIO |
| `/consulta` | Bandeja de reparto | `ConsultaComponent` | ADMIN, COORDINADOR |
| `/mis-asignaciones` | Bandeja de contacto | `DetalleAcompanamientoComponent` | ADMIN, COORDINADOR, PROFESIONAL. Además exige la bandera `assignmentsPrototype`. |
| `/detalle-acompanamiento/:id` | Gestión de contacto | El mismo, con una sola solicitud | ADMIN, COORDINADOR, PROFESIONAL |
| `/cita` | Citas y agendamiento | `CitaComponent` | ADMIN, COORDINADOR, PROFESIONAL, REVISOR |
| `/registro-caso` | Registrar primera atención | `RegistroCasoComponent` | ADMIN, COORDINADOR, PROFESIONAL |
| `/registro-atencion` | Casos | `CasosEquipoComponent`, que envuelve a `RegistroAtencionComponent` | ADMIN, COORDINADOR, PROFESIONAL, REVISOR |
| `/caso` | Redirige a `/registro-atencion` | | |

Todas pasan por `roleGuard`. `ADMIN` entra a todas por la regla general del guard.

### Piezas del frontend

| Pieza | Ubicación | Responsabilidad |
|---|---|---|
| `FormularioAcompanamientoComponent` | `src/app/components/formulario-acompanamiento/` | Formulario de la solicitud, búsqueda por documento, resumen de errores y envío. |
| `ConsultaComponent` | `…/consulta/` | Bandeja de reparto: tabla paginada, filtros locales, detalle desplegable y acciones. |
| `RepartoModalComponent` | `…/modal-reparto/` | Ventana de reparto y lectura del estado del correo. |
| `ModalDetalleSolicitudComponent` | `…/modal-detalle-solicitud/` | Visualizar y editar la solicitud. Lo usan la Bandeja de reparto y Casos. |
| `DetalleAcompanamientoComponent` | `…/gestion-contacto/` | Bandeja de contacto. Consulta contactos y última cita por cada fila. |
| `ModalGestionComponent` | `…/modal-gestion-contacto/` | Intento de contacto, desistimiento e historial. |
| `CitaComponent` | `…/cita/` | Lista de citas y puerta de entrada a los dos formularios de atención. |
| `ReprogramarCitaModalComponent` | `…/modal-reprogramar-cita/` | Reprogramar y cancelar. |
| `RegistroCasoComponent` | `…/registro-caso/` | Primera atención en once pestañas. Crea el caso. |
| `RegistroAtencionComponent` | `…/registro-atencion/` | Lista de casos y formulario de seguimiento en ocho pestañas. |
| `TablaCasosComponent` | `…/tabla-casos/` | Tabla de casos con acciones por rol. |
| `ModalPresuntoAgresorComponent`, `SeccionPresuntoAgresorComponent`, `SeccionApreciacionesComponent` | `…/modal-presunto-agresor/`, `…/seccion-*/` | Bloques compartidos entre primera atención y seguimiento. |
| `SolicitudService` | `src/app/services/solicitud.service.ts` | Solicitudes, reparto, citas y sus DTO. |
| `AsignacionesService` | `src/app/services/asignaciones.service.ts` | Bandeja de contacto: solicitudes asignadas, contactos y última cita. |
| `RegistroVbgDatosService` | `src/app/services/registro-vbg-datos.service.ts` | Citas, casos y guardado por pestaña. |
| `AgendamientoSeguimientoService` | `src/app/services/agendamiento-seguimiento.service.ts` | Citas de seguimiento de un caso. |
| `MaestrosVbgService` | `src/app/services/maestros-vbg.service.ts` | Los 33 catálogos de los formularios de atención, con respaldo local. |
| `ListasService` | `src/app/services/listas.service.ts` | Catálogos generales de la solicitud. |
| `catalogo-vbg.ts` | `src/app/core/catalogos/` | Único catálogo de códigos y etiquetas de la matriz VBG. |
| `servicios-atencion.ts` | `src/app/core/vbg/` | Regla que decide qué apreciaciones permite cada servicio. |
| `ResumenErroresComponent`, `NotificacionService`, `DialogoService`, `FiltroColumnaDirective` | `src/app/core/a11y/` | Piezas transversales de accesibilidad que usa todo el módulo. |

### Documentos de referencia

| Documento | Para qué sirve |
|---|---|
| `docs/contratos/MATRIZ_MODULO_ATENCION_VBG.md` | Campos, etiquetas y validaciones de la atención. Prevalece en contenido de formularios. |
| `docs/contratos/CONTRATO_SOLICITUDES_Y_REPARTO.md` | Contrato de solicitudes, reparto y dependencias de la primera atención. |
| `docs/contratos/GLOSARIO_VBG.md` | Términos del módulo. |
| `docs/contratos/DECISIONES_PROVISIONALES_VBG.md` | 19 decisiones de contenido pendientes de validar con el equipo clínico y legal. |
| `docs/evidencias/estandarizacion-vbg/` | Diagnóstico y reportes de las subfases M1 a M5. |

---

## 16. Cómo viaja la información

```mermaid
flowchart TD
    A[Formulario de solicitud] -->|POST solicitud<br/>y evidencias| S[(Backend CASILDA<br/>y base de datos)]
    S -->|Lista paginada| B[Bandeja de reparto]
    B -->|POST asignar| S
    S -.->|Correo de notificación| M([Destinatarios configurados])
    S -->|Solicitudes asignadas,<br/>contactos y última cita| C[Bandeja de contacto]
    C -->|POST contacto<br/>crea la cita| S
    S -->|Lista de citas| D[Citas y agendamiento]
    D -->|PUT reprogramar,<br/>cancelar o resultado| S
    D -->|Cita elegida| E[Primera atención]
    E -->|POST único:<br/>consentimiento, persona<br/>y documentación| S
    S -->|Código del caso| E
    E -->|POST por pestaña| S
    S -->|Lista de casos<br/>e historial| F[Casos]
    F -->|POST cita de seguimiento| S
```

**1. Solicitud.** El formulario valida en el navegador y envía `POST /solicitudes/acompanamiento`. Si hay archivos y la respuesta trae `id`, hace una segunda llamada `POST /solicitudes/acompanamiento/{id}/evidencias` en `multipart/form-data`. El código `SOL-N` lo asigna el servidor.

**2. Reparto.** La bandeja pide `GET /solicitudes/acompanamiento/paginado` con `ordenReparto=true`. La paginación es del servidor y los filtros son del navegador. El reparto es `POST …/{id}/asignar`; la respuesta trae `estadoCorreoReparto` (`ENVIADO`, `ERROR`, `DESACTIVADO` o ausente) y de ahí sale el mensaje final. Un fallo del correo no revierte el reparto.

**3. Contacto.** La bandeja pide las solicitudes con `idEstadoSolicitud=2` y, **por cada fila**, dos consultas más: `…/{id}/contactos` y `…/{id}/ultima-cita`. Con diez filas son veintiuna peticiones al abrir la pantalla. El intento se guarda con `POST …/{id}/contacto`; si el resultado es «Contesta y se concerta cita», el mismo servicio crea la cita y responde `citaCreada: true`.

**4. Citas.** `GET /citas/paginado` trae la lista. Cada acción es un `PUT` sobre la cita (`/reprogramar`, `/cancelar`, `/resultado`). La cita elegida viaja a `/registro-caso` en el estado del enrutador, no en la dirección: por eso la pantalla no funciona si se abre directamente.

**5. Primera atención.** Al abrir, el formulario pide 33 catálogos en paralelo. Mientras no hay caso, todo vive en memoria. Al guardar «Documentación del caso» se envía **una sola** llamada `POST /atenciones/pestana/5` con el consentimiento en base64, `datosPersona`, `datosComplementarios` y `documentacionCaso`. El servidor crea el caso y la atención en la misma operación y devuelve `codigoCaso`. Desde ahí cada pestaña tiene su propio servicio.

**6. Seguimiento.** `/registro-atencion?casoId=&citaId=` carga el caso, la solicitud y la atención de esa cita. Un `404` en la atención significa que es nueva. Si existe, se piden además el detalle de pestañas y los compromisos.

**Qué queda en el navegador.** La sesión (`userSession`) y, tras crear o editar una solicitud, una copia auxiliar de los datos del caso en `localStorage` con las llaves `casilda_caso_{id}`, `casilda_caso_{codigo}` y `casilda_doc_{documento}`. La ventana de detalle la lee como respaldo. La **Salida rápida** borra todas las llaves `casilda_*` (ver la sección 22).

---

## 17. Servicios que utiliza

Todos cuelgan de `{apiBaseUrl}`: `/api-casilda` en desarrollo (pasa por el proxy local hacia QA) y la dirección completa del servidor en los demás entornos.

### Solicitudes, reparto y contacto

| Método | Ruta | Para qué |
|---|---|---|
| `POST` | `/solicitudes/acompanamiento` | Crear la solicitud. |
| `POST` | `/solicitudes/acompanamiento/{id}/evidencias` | Adjuntar archivos (`multipart`, parte `archivos`). |
| `GET` | `/solicitudes/acompanamiento/paginado?page&size&ordenReparto=true` | Bandeja de reparto. |
| `GET` | `/solicitudes/acompanamiento/paginado?page&size&idEstadoSolicitud=2` | Bandeja de contacto. |
| `GET` | `/solicitudes/acompanamiento/{id}` | Una solicitud. |
| `PUT` | `/solicitudes/acompanamiento/{id}` | Editar. |
| `DELETE` | `/solicitudes/acompanamiento/{id}` | Eliminar. |
| `POST` | `/solicitudes/acompanamiento/{id}/asignar` | Repartir: `idTipoAsignacion`, `fechaReparto`, `idTipoServicio`, `grupoProfesionalId`, `observaciones`. |
| `GET` | `/solicitudes/grupos-profesionales` | Profesionales y duplas. |
| `GET` | `/solicitudes/acompanamiento/{id}/contactos` | Historial de contactos. |
| `GET` | `/solicitudes/acompanamiento/{id}/ultima-cita` | Última cita y si hay una vigente. |
| `POST` | `/solicitudes/acompanamiento/{id}/contacto` | Intento o desistimiento: `fecha`, `resultado`, `observacion`, `fechaCita`, `horaCita`. |
| `GET` | `/personas/documento/{documento}` | Buscar a la persona por documento. |

### Citas, casos y atenciones

| Método | Ruta | Para qué |
|---|---|---|
| `GET` | `/citas/paginado?page&size` | Lista de citas. |
| `PUT` | `/citas/{id}/reprogramar` | `fechaCita`, `horaCita`, `idMotivoEstadoCita`, `observaciones`. |
| `PUT` | `/citas/{id}/cancelar` | `idMotivoEstadoCita`, `observaciones`. |
| `PUT` | `/citas/{id}/resultado` | `ATENDIDA` o `INASISTENCIA`. |
| `POST` | `/citas/caso/{casoId}/seguimientos` | Agendar seguimiento. |
| `GET` | `/citas/caso/{casoId}/historial` | Historial del caso. |
| `GET` | `/casos/paginado?page&size` | Lista de casos. |
| `GET` | `/casos/{id}` | Un caso con sus presuntos agresores. |
| `POST` | `/casos/pestana/0` a `/4` | Datos de la persona, complementarios, documentación, VBG y presunto agresor. |
| `POST` | `/atenciones/pestana/5` | Registro de atención. En la primera atención, además **crea el caso**. |
| `POST` | `/atenciones/pestana/6`, `/7`, `/9`, `/11` | Apreciaciones, acuerdos, compromisos y estado del caso. |
| `GET` | `/atenciones/cita/{citaId}` | Atención de una cita. `404` si no existe. |
| `GET` | `/atenciones/{id}/detalle-pestanas` y `/compromisos` | Lo ya registrado en la atención. |
| `GET` | `/atenciones/{id}/consentimiento-acuerdos` | Descargar el PDF de acuerdos. |

### Catálogos

Salen de `GET /maestros/{nombre}`. La solicitud usa `tipos-identificacion`, `identidades-genero`, `cargos`, `campus`, `unidades-administrativas`, `unidades-academicas`, `vinculos-udea`, `vinculos-agresor-victima`, `tipos-correo` y `tipos-telefono`. El reparto usa `tipos-asignacion` y `tipos-servicio`. El contacto y las citas usan `resultados-contacto-telefonico` y `motivos-estado-cita`. Los formularios de atención piden 33 catálogos, entre ellos `formas-ocurrencia`, `lugares-ocurrencia`, `actividades-misionales`, `estados-caso`, `rutas-internas`, `rutas-externas`, `lugares-entrevista` y los siete de `modalidades-violencia/tipo/{n}`.

**Si un catálogo falla.** `MaestrosVbgService` usa el respaldo local y avisa. Seis catálogos **no tienen respaldo a propósito** (`rutas-internas`, `rutas-externas`, `tipos-servicio`, `actividades-misionales`, `formas-ocurrencia` y `lugares-ocurrencia`): quedan vacíos para no enviar identificadores inventados. Sin `tipos-servicio` no se puede crear un caso.

---

## 18. Validaciones y reglas de negocio

| Regla | Dónde se aplica |
|---|---|
| Solicitud: tipo, medio, documento, primer nombre, primer apellido, identidad de género, un correo, un teléfono y descripción de los hechos | Navegador y servidor |
| Remitente obligatorio solo en solicitud indirecta | Navegador |
| Tarjeta de identidad solo para menores de edad | Navegador |
| Bloque UAD solo si la persona señalada pertenece a la comunidad universitaria | Navegador |
| Reparto: tipo, servicio, profesional y observación de máximo 500 caracteres | Navegador y servidor |
| «Trabajo social» no se ofrece como servicio | Navegador |
| Máximo dos intentos de contacto por solicitud (`maxLlamadas = 2`) | Navegador |
| La cita solo se crea con el resultado «Contesta y se concerta cita» | Navegador y servidor |
| Atendida e inasistencia solo desde la fecha y hora de la cita | Navegador |
| Reprogramación con fecha y hora futuras | Navegador |
| Primera atención solo desde una cita inicial sin caso, programada, reprogramada o atendida | Navegador |
| Crear el caso exige consentimiento en PDF (máximo 10 MB), servicio, respuesta de VBG y forma de ocurrencia si es VBG | Navegador y servidor |
| Apreciaciones según el servicio elegido | Navegador |
| Confirmación antes de vaciar rutas y remisiones | Navegador |
| Permiso por rol | Menú y `roleGuard` en el navegador. La que protege de verdad es la del servidor. |

**Sobre los asteriscos.** En los formularios de atención, varios títulos llevan asterisco pero **no bloquean el guardado**. Lo único que impide crear un caso es lo que aparece en esta tabla.

---

## 19. Seguridad y privacidad

- **Datos sensibles.** El módulo trata relatos de violencia, identificación, salud, orientación sexual y pertenencia étnica.
- **Autenticación.** El interceptor agrega el token de la sesión a cada petición. Un `401` cierra la sesión.
- **Autorización.** El menú y `roleGuard` ocultan lo que el rol no puede usar. La autorización efectiva es del backend.
- **Salida rápida.** Botón global, también con `Alt + Q` o doble `Escape`. Borra la sesión y las llaves `casilda_*` y lleva a un sitio neutral. No se debe ocultar ni degradar.
- **Formularios sobre terceros.** Usan `autocomplete="off"` para que el navegador no recuerde datos de otras personas.
- **Consentimiento.** El PDF viaja dentro del cuerpo de la petición y lo guarda el servidor. No queda copia en el navegador.
- **Trazabilidad.** El reparto y cada intento de contacto quedan registrados con su fecha y hora, y las citas conservan su estado y motivo.
- **Capturas de este manual.** Se tomaron con respuestas simuladas por el propio script. Ninguna petición llegó a QA y no contienen datos reales.

---

## 20. Configuración y despliegue (para infraestructura)

| Qué | Dónde | Valor o nota |
|---|---|---|
| Dirección de la API | `src/environments/environment*.ts`, `apiBaseUrl` | En desarrollo `/api-casilda`, que `proxy.conf.js` envía a QA. |
| Bandera de la Bandeja de contacto | `environment.features.assignmentsPrototype` | `true` en desarrollo y producción. En `false` la opción desaparece del menú y la ruta lleva a «Funcionalidad no disponible». |
| Modo de demostración | `environment.datosDemostracion` | `false` en todos los entornos. **Nunca desplegar en `true`:** habilita cuentas de prueba con sesión de administración. |
| Correo de reparto | Backend | Si está apagado, la interfaz lo dice en el mensaje de reparto. |
| Roles | Base de datos | `ADMIN`, `COORDINADOR`, `PROFESIONAL` y `REVISOR`. |
| Grupos profesionales | Base de datos | Cada profesional o dupla debe estar activo y asociado a un servicio, o el reparto queda bloqueado. |
| Catálogos | Base de datos y módulo «Maestros del sistema» | Sin `tipos-asignacion`, `tipos-servicio` o grupos activos no se puede repartir. |
| CORS | Backend, `app.cors.allowed-origins` | Debe incluir el dominio del frontend. |

> ⚠️ **Despliegue coordinado.** La creación del caso en una sola operación exige el backend que acepta el bloque `documentacionCaso` en `POST /atenciones/pestana/5`, con sus scripts SQL. Frontend y backend deben salir juntos: un frontend anterior no puede crear primeras atenciones contra el backend nuevo, y este frontend no funciona contra un backend anterior. Detalle en `docs/contratos/CONTRATO_SOLICITUDES_Y_REPARTO.md`.

**Para verificar un entorno nuevo:** crear una solicitud, repartirla, registrar un contacto con cita, marcar el resultado, registrar la primera atención con un PDF y confirmar que el caso aparece en «Casos».

---

## 21. Cómo se implementó

| Fecha | Paso | Resultado |
|---|---|---|
| Marzo a julio de 2026 | Primera versión | Solicitud, atención, gestión de contacto, citas y flujo de cita, caso y atención. |
| Agosto de 2026 | Migración Angular 17 a 21 | Componentes standalone, carga diferida por ruta y pruebas reparadas. |
| Septiembre de 2026 | Sistema de diseño y accesibilidad | Tokens de la marca UdeA, nombres accesibles en los botones, filtros etiquetados, títulos por ruta y retiro de SweetAlert2. |
| 23 sep 2026 | Estandarización de campos | Campos, ayudas y catálogo de países según la matriz técnica. |
| 4 y 5 oct 2026 | Estandarización contra la matriz VBG (M1 a M5) | Catálogo central `catalogo-vbg.ts`, modo de demostración, filtro VBG, presunto agresor y apreciaciones como bloques compartidos, rutas internas y externas, grupo de atención de solo lectura. |
| 20 oct 2026 | Conexión al backend de QA | El modo de demostración queda apagado: todo sale del servidor. |
| 28 y 29 oct 2026 | Bandejas | Ajustes del formulario y de la Bandeja de reparto. «Mis asignaciones» pasa a ser la Bandeja de contacto. |
| 14 y 23 nov 2026 | Reparto | Profesionales filtrados por servicio, orden de la bandeja, fecha y observaciones. |
| 24 nov 2026 | Copia para SPyB | El registro de solicitud de Seguridad a Personas y Bienes nace como copia de este formulario. |
| 26 nov 2026 | Integración | Casos, citas y atenciones del equipo en un mismo recorrido. |
| 30 nov 2026 | Ajustes de revisión | El caso se crea al guardar la documentación. La pestaña Seguimientos reutiliza el agendamiento. Mensajes de reparto que separan el guardado del correo. |
| 2 y 3 dic 2026 | Ajustes finales | Apreciaciones por servicio, formularios de primera atención y seguimiento, Bandeja de contacto y consentimientos. |

**Decisiones de diseño que explican cómo funciona**

- **El menú sigue el recorrido.** Las cinco opciones están en el orden en que se trabaja una solicitud.
- **El caso nace con la documentación.** Así no quedan casos vacíos ni atenciones sin consentimiento.
- **La atención se abre desde la cita.** Toda atención queda atada a un encuentro con fecha y profesional.
- **El reparto y el correo se informan por separado.** Un correo que falla no debe hacer creer que el reparto se perdió.
- **Los catálogos sin respaldo quedan vacíos.** Es preferible no poder guardar que guardar un identificador inventado.
- **Bloques compartidos.** Presunto agresor y apreciaciones son un mismo componente en la primera atención y en el seguimiento.

### Pruebas

`npm run test:ci` ejecuta las pruebas unitarias. Las del módulo están junto a cada archivo (`*.spec.ts`). Cubren reglas y contratos, no el servidor desplegado. `npm run lint` y `npm run a11y:audit` validan las reglas de accesibilidad.

### Cómo regenerar este manual

```
npm start
node --experimental-websocket tools/capturar-pantallas-atencion.mjs
python tools/compilar-manual-pdf.py atencion
```

El primer script toma las capturas. Responde él mismo todas las peticiones a la API con datos ficticios (`tools/capturas-atencion/`), así que no toca QA ni guarda nada. Admite un filtro para repetir una sola captura, por ejemplo `… http://localhost:4200 19-`. El segundo genera el HTML y el PDF en `docs/manual-equipo-atencion/`.

---

## 22. Limitaciones conocidas y pendientes

**Estado del servidor.** Este manual describe lo que hace el frontend en la rama `main` al 7 de diciembre de 2026. **No se verificó contra QA** qué versión del backend está desplegada.

| Tema | Estado | Responsable |
|---|---|---|
| Despliegue coordinado de backend, scripts SQL y frontend para la primera atención | Pendiente de confirmar en QA | Backend e infraestructura |
| Adjuntar evidencias a la solicitud (`POST …/{id}/evidencias`) | En la revisión del 24 de noviembre el servicio no existía en el backend. Sin él, toda solicitud con archivos termina con el aviso de evidencias no adjuntadas. | Backend |
| Límites de las evidencias | El formulario dice «imágenes, PDF, audios» y «20 MB», pero no valida tipo ni tamaño, y no admite arrastrar aunque el texto lo diga. | Frontend y producto |
| El correo de reparto llega a destinatarios configurados | No necesariamente a la persona usuaria ni al profesional asignado. | Backend |
| Especialidad en el inicio de sesión | El servidor no la envía. | Backend |
| Los filtros de las tablas actúan sobre la página cargada | No buscan en todos los registros. | Producto decide si se necesita búsqueda en servidor |
| Sin borrador en la solicitud ni en la primera atención | Si se recarga, se pierde lo escrito. | Producto |
| Varias acciones no confirman el éxito | Contacto sin cita, desistimiento, reprogramar, cancelar, atendida, inasistencia y eliminar. | Frontend |
| Fechas y horas con controles nativos | Contacto, reprogramación y agendar seguimiento. En Línea Alma y UAD ya se eligen por selección. | Frontend |
| Reasignar no precarga el reparto anterior | La ventana abre vacía. | Frontend y Backend |
| Reprogramar y cancelar muestran «Usuario:» sin nombre | La ventana busca un dato que el servicio de citas no envía con ese nombre. El detalle desplegado de la cita tampoco muestra la facultad. | Frontend |
| Compromisos sin opción de eliminar | | Frontend |
| Cierre del caso sin motivo ni confirmación | | Producto |
| Grupo de atención sin cálculo | Muestra «Sin calcular». Falta la tabla de decisión de los grupos 1 a 6. | Equipo clínico y Backend |
| Textos con errores menores | «Telefonos» sin tilde, columna «Cual», aviso «Hecho agregado» al agregar una remisión o un compromiso. | Frontend |
| 19 decisiones provisionales de contenido | Pendientes de validar. | Equipo clínico y legal |
| Datos de la solicitud en `localStorage` | El contrato pide no depender del navegador. Hoy se guarda una copia con relato y datos de la persona señalada hasta la Salida rápida. | Frontend y Backend |
| «Régimen de salud» y «EPS» en la primera atención | **Supuesto por verificar:** los dos campos parecen estar cruzados en el formulario y podrían no guardarse. | Frontend |

**Inconsistencias entre documentos**

1. **Eliminar solicitudes.** El contrato y la bitácora de `CLAUDE.md` del 30 de noviembre dicen que la eliminación se retiró para proteger los expedientes. Se retiró de la lista de **Casos**, pero la **Bandeja de reparto** conserva el botón «Eliminar solicitud». Conviene decidir si se retira también allí.
2. **Seguimientos por especialidad.** `CLAUDE.md` (§4 y la entrada del 5 de octubre) describe el aislamiento por especialidad y la alerta de última profesional activa. Ese código existe, pero **hoy no está en ninguna pantalla**: la pestaña Seguimientos solo agenda la próxima cita. Este manual documenta lo que se ve.
3. **Quién ve la Bandeja de reparto.** El contrato la da a cuatro roles; la ruta solo admite Administración y Coordinación. El panel de Revisión todavía enlaza a ella.
4. **Decisiones provisionales.** El documento dice que el consentimiento no es obligatorio (#18) y que la relación misional tiene dos niveles (#7). El código exige el consentimiento para crear el caso y usa una lista única.
5. **Nombres de la pantalla.** El menú dice «Nueva solicitud» y el título «Solicitud de acompañamiento». El menú dice «Citas y agendamiento» y el título «Citas». Las bandejas usan «reparto» y «asignación» para lo mismo.

---

## Glosario

| Término | Significado |
|---|---|
| **Solicitud** | Pedido de acompañamiento, con código `SOL-N`. |
| **Caso** | Expediente que nace con la primera atención, con código `CAS-…`. |
| **Atención** | Cada encuentro documentado dentro de un caso. |
| **Reparto** | Asignación de una solicitud a un profesional o dupla. |
| **Dupla** | Equipo de dos profesionales de servicios distintos. |
| **Remitente** | Tercero que presenta una solicitud indirecta. |
| **Desistimiento** | Decisión de la persona de no continuar. |
| **VBG** | Violencias basadas en género. |
| **Ruta interna / externa** | Camino institucional dentro de la Universidad o ante otra entidad. |
| **Remisión** | Envío de la persona a otra instancia. |
| **UAD** | Unidad de Asuntos Disciplinarios. |
| **Consentimiento** | Documento firmado por la persona que autoriza la atención o los acuerdos. |
| **Catálogo o maestro** | Lista de opciones que administra el sistema. |
| **Guard** | Regla del frontend que decide si se puede entrar a una pantalla. |
| **Contrato** | Documento que acuerda entre Frontend y Backend la forma de los datos. |
| **QA** | Ambiente de pruebas. |
