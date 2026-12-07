# Manual de usuario: Contenidos del inicio (gestor de contenidos)

> **Para quién es:** personas que publican en la portada de CASILDA (rol Gestor de contenidos y Administración), y equipos de producto, gestión, desarrollo e infraestructura que necesitan entender qué hace el módulo y cómo está construido.
> **Versión:** 7 de diciembre de 2026 · **Alcance:** módulo «Contenidos del inicio» (`/gestion-contenidos`) y su efecto en la portada pública (`/home`).

> 📖 **Cómo leer este manual.** Las secciones 1 a 12 están escritas para cualquier persona, sin términos técnicos. Las secciones 13 a 20 explican cómo se construyó y cómo viaja la información; están pensadas para desarrollo e infraestructura.

> 🔎 **Cómo leer las capturas.** Los **círculos numerados** de color naranja señalan dónde actuar. Cada captura va seguida de una tabla con el mismo número que dice qué hacer en ese punto. Las capturas usan **contenidos de ejemplo**: no son los que están publicados hoy.

---

## 1. Qué hace este módulo y qué valor aporta

La portada de CASILDA es lo primero que ve una persona que busca ayuda u orientación. Debajo de la presentación muestra **tarjetas**: cada una tiene una imagen, un título, un texto corto y, si se quiere, un enlace a otra página.

El módulo **Contenidos del inicio** permite que una persona del equipo cree, cambie, programe y retire esas tarjetas desde una pantalla, **sin pedir ayuda a desarrollo y sin esperar una nueva versión del sistema**.

Con el módulo usted puede:

1. **Crear** una tarjeta y ver cómo quedará antes de guardarla.
2. **Elegir en qué sección** de la portada aparece y en qué orden.
3. **Programar** una tarjeta para que se publique sola en una fecha.
4. **Ponerle fecha de retiro** para que deje de verse sin tener que acordarse de quitarla.
5. **Editar** el texto, la imagen o el enlace de una tarjeta ya publicada.
6. **Eliminar** una tarjeta que ya no debe verse.
7. **Saber quién hizo el último cambio** y cuándo.

**Antes de este módulo**, los textos de la portada estaban escritos dentro del código: cada cambio exigía a una persona desarrolladora y un despliegue. **Ahora** el cambio lo hace quien conoce el mensaje, en minutos, y queda registrado quién lo hizo.

> 🔒 **Lo que se publica aquí es público.** Las tarjetas las ve cualquier persona que abra la portada, sin iniciar sesión. No escriba datos personales, nombres de personas atendidas ni información de casos.

---

## 2. Quién puede hacer qué

| Acción | Gestor de contenidos | Administración | Otros roles | Visitante sin sesión |
|---|:--:|:--:|:--:|:--:|
| Ver las tarjetas publicadas en la portada | ✅ | ✅ | ✅ | ✅ |
| Entrar al módulo «Contenidos del inicio» | ✅ | ✅ | No | No |
| Crear, editar y programar tarjetas | ✅ | ✅ | No | No |
| Eliminar tarjetas | ✅ | ✅ | No | No |

Los roles son `GESTOR_CONTENIDO` y `ADMIN`. A quien no tiene el rol **no le aparece la opción en el menú**, y si escribe la dirección a mano el sistema lo lleva a la página de acceso denegado.

El Gestor de contenidos solo ve este módulo y su panel de inicio. No ve casos, solicitudes ni indicadores: su trabajo no los necesita.

---

## 3. Cómo entrar

1. Inicie sesión en CASILDA con su cuenta.
2. En el menú lateral abra la sección **Gestión de contenidos** y elija **Contenidos del inicio**.
3. También puede entrar desde el acceso directo que aparece en su **Panel de inicio**.

![Captura 1. Menú lateral con la sección Gestión de contenidos](manual-gestion-contenidos/img/01-menu.png)

*Captura 1. Menú lateral con la sección Gestión de contenidos.*

| # | Qué hacer |
|:--:|---|
| **1** | Abra o cierre la sección **Gestión de contenidos** con un clic. |
| **2** | **Contenidos del inicio** (`/gestion-contenidos`): la pantalla principal del módulo. |

![Captura 2. Panel de inicio del Gestor de contenidos](manual-gestion-contenidos/img/02-panel-inicio.png)

*Captura 2. Panel de inicio del Gestor de contenidos.*

| # | Qué hacer |
|:--:|---|
| **1** | Acceso directo al módulo. Es lo único que muestra el panel de este rol. |

---

## 4. Conceptos que conviene conocer

| Concepto | Qué significa |
|---|---|
| **Tarjeta o contenido** | Un bloque de la portada: imagen, título, texto y, si aplica, enlace. |
| **Sección** | La parte de la portada donde va la tarjeta. Hay dos: **Opciones de atención y gestión** (lo que la persona puede hacer) e **Información de interés general** (lo que puede leer). |
| **Posición** | Número que ordena las tarjetas dentro de su sección, de menor a mayor. La posición 0 va primero. |
| **Publicar desde** | Día a partir del cual la tarjeta se ve en la portada. |
| **Retirar después de** | Último día en que la tarjeta se ve. Es opcional: si se deja vacío, sigue publicada hasta que alguien la elimine. |
| **Enlace** | Página a la que lleva la tarjeta al hacer clic. Si no tiene, es una tarjeta informativa. |

### Estados de una tarjeta

El estado no se elige: el sistema lo calcula con las fechas.

| Estado en pantalla | Qué significa | ¿Se ve en la portada? |
|---|---|:--:|
| **Publicado** | Ya llegó su fecha de inicio y no ha pasado su fecha de retiro. | ✅ |
| **Programado** | Su fecha de inicio todavía no llega. Se publicará sola ese día. | No |
| **Vencido** | Ya pasó su fecha de retiro. Se conserva en el listado por si quiere reactivarla. | No |

```mermaid
flowchart LR
    A([Se crea la tarjeta]) --> B{¿Ya llegó la fecha<br/>de Publicar desde?}
    B -- No --> C[Programado]
    C -- Llega la fecha --> D[Publicado]
    B -- Sí --> D
    D -- Pasa la fecha<br/>de retiro --> E[Vencido]
    E -- Se edita y se<br/>amplía la fecha --> D
    C -- Eliminar --> F([Eliminado])
    D -- Eliminar --> F
    E -- Eliminar --> F
```

---

## 5. La pantalla principal

La pantalla ordena las tarjetas **igual que la portada**: un bloque por sección, con los mismos títulos y en el mismo orden. Así lo que ve aquí es un reflejo de lo que ve el público.

![Captura 3. Pantalla principal de Contenidos del inicio](manual-gestion-contenidos/img/03-listado.png)

*Captura 3. Pantalla principal de Contenidos del inicio.*

| # | Qué hacer |
|:--:|---|
| **1** | **Ver portada**: abre la portada pública en otra pestaña para revisar el resultado. |
| **2** | **Nuevo contenido**: abre el formulario para crear una tarjeta. |
| **3** | Aviso permanente: los cambios pueden tardar **hasta 5 minutos** en verse en la portada. |
| **4** | **Filtros por estado**: Todos, Publicados, Programados y Vencidos. El número indica cuántas tarjetas hay en cada uno. |
| **5** | Título de la sección, el mismo que se lee en la portada. |
| **6** | Una tarjeta, con su estado, fechas, enlace, posición y última edición. |
| **7** | **Agregar en esta sección**: crea una tarjeta con la sección ya elegida. |

### Qué dice cada tarjeta del listado

![Captura 4. Detalle de una tarjeta en el listado](manual-gestion-contenidos/img/04-tarjeta-listado.png)

*Captura 4. Detalle de una tarjeta en el listado.*

| # | Qué muestra |
|:--:|---|
| **1** | **Estado**: Publicado, Programado o Vencido. Siempre lleva ícono y texto. |
| **2** | **Fechas** de publicación, **destino** del enlace («Lleva a…» o «Tarjeta informativa, sin enlace») y **posición**. |
| **3** | **Última edición**: fecha, hora y usuario que hizo el último cambio. |
| **4** | **Editar**: abre el formulario con los datos de la tarjeta. |
| **5** | **Eliminar**: retira la tarjeta. Pide confirmación (sección 9). |

### Filtrar por estado

![Captura 5. Filtro de contenidos programados](manual-gestion-contenidos/img/05-filtro-programados.png)

*Captura 5. Filtro de contenidos programados.*

| # | Qué hacer |
|:--:|---|
| **1** | Haga clic en un filtro para ver solo las tarjetas en ese estado. Vuelva a **Todos** para verlas completas. |
| **2** | La tarjeta filtrada conserva su estado visible. |

Si una sección no tiene tarjetas publicadas, **no aparece en la portada**. El listado lo advierte con el mensaje «Esta sección no se mostrará en la portada».

---

## 6. Crear un contenido paso a paso

1. En la pantalla principal haga clic en **Nuevo contenido** (o en **Agregar en esta sección**).
2. Complete los cuatro grupos del formulario. A la derecha, la **vista previa** cambia mientras escribe.
3. Haga clic en **Guardar contenido**.
4. El sistema vuelve al listado y confirma con un mensaje qué pasó: si ya está publicado, si quedó programado o si no se mostrará porque su fecha de retiro ya pasó.

![Captura 6. Formulario de nuevo contenido](manual-gestion-contenidos/img/06-editor-nuevo.png)

*Captura 6. Formulario de nuevo contenido.*

| # | Grupo | Qué responde |
|:--:|---|---|
| **1** | **Texto de la tarjeta** | Qué dice: título y texto. |
| **2** | **Ubicación en la portada** | Dónde va: sección, enlace y posición. |
| **3** | **Publicación** | Cuándo se ve: fecha de inicio y de retiro. |
| **4** | **Imagen** | Con qué imagen se acompaña. |
| **5** | **Vista previa** | Muestra la tarjeta tal como quedará en la portada y en qué estado quedará al guardar. |
| **6** | **Guardar contenido** | Guarda y vuelve al listado. |

### Detalle de cada campo

![Captura 7. Campos de ubicación, publicación e imagen](manual-gestion-contenidos/img/07-editor-ubicacion.png)

*Captura 7. Campos de ubicación, publicación e imagen.*

| # | Campo | Cómo diligenciarlo |
|:--:|---|---|
| **1** | **¿En qué sección se muestra?** | Elija una de las dos secciones. Cada opción explica qué tipo de tarjeta va allí. |
| **2** | **Al hacer clic, llevar a** | Elija el destino de la lista: Reporte anónimo de VBG, Iniciar sesión, Inicio (portada) o «Ninguno: tarjeta informativa». |
| **3** | **Posición** | Número entero desde 0. El sistema sugiere la siguiente posición libre de la sección; puede cambiarla. |
| **4** | **Publicar desde** | Obligatorio. Viene con la fecha de hoy. Elija una fecha futura para programar. |
| **5** | **Retirar después de (opcional)** | Último día visible. No puede ser anterior a «Publicar desde». |
| **6** | **Imagen** | Arrastre un archivo o use **Elegir imagen**. |

**Reglas de los campos**

| Campo | Obligatorio | Regla |
|---|:--:|---|
| Título | Sí | Máximo 160 caracteres. Se recomienda menos de 80 para que no se parta en muchas líneas. |
| Texto de la tarjeta | Sí | Máximo 300 caracteres. Solo texto, sin formato. |
| Sección | Sí | Una de las dos secciones de la portada. |
| Enlace | No | Solo páginas públicas de CASILDA. Así nadie llega a una página que le pide iniciar sesión. |
| Posición | Sí | Número entero de 0 en adelante. |
| Publicar desde | Sí | La tarjeta se publica a las 00:00 del día elegido. |
| Retirar después de | No | La tarjeta se ve durante **todo** el día elegido, hasta las 23:59. |
| Imagen | No | PNG, WEBP o SVG. Máximo 400 KB. |

> 💡 **Sobre la imagen.** Es decorativa: el mensaje lo llevan el título y el texto. Si no sube una, la tarjeta usa el emblema de Casilda. Por eso el formulario no pide una descripción de la imagen.

### Si falta algo

Al guardar con campos incompletos, el formulario no se envía. Aparece un resumen con los campos por revisar y cada uno queda marcado.

![Captura 8. Resumen de errores al guardar](manual-gestion-contenidos/img/08-editor-errores.png)

*Captura 8. Resumen de errores al guardar.*

| # | Qué hacer |
|:--:|---|
| **1** | Lea el resumen. Cada nombre de campo es un enlace que lo lleva directo a él. |
| **2** | Corrija el campo marcado en rojo. El mensaje debajo dice qué falta. |

---

## 7. Editar un contenido

1. En el listado, haga clic en **Editar** en la tarjeta que quiere cambiar.
2. Cambie lo que necesite. La vista previa se actualiza.
3. Haga clic en **Guardar cambios**.

![Captura 9. Edición de un contenido existente](manual-gestion-contenidos/img/09-editor-editar.png)

*Captura 9. Edición de un contenido existente.*

| # | Qué hacer |
|:--:|---|
| **1** | **Cambiar imagen** la reemplaza por otro archivo. **Quitar imagen** la retira y la tarjeta pasa a usar el emblema de Casilda. Si no toca nada, la imagen actual se conserva. |
| **2** | Estado que tendrá la tarjeta al guardar, según las fechas elegidas. |
| **3** | **Guardar cambios**. |

### Si sale sin guardar

Si empezó a escribir y trata de salir del formulario, el sistema pregunta antes de descartar los cambios.

![Captura 10. Aviso de cambios sin guardar](manual-gestion-contenidos/img/11-modal-cambios-sin-guardar.png)

*Captura 10. Aviso de cambios sin guardar.*

**Seguir editando** lo devuelve al formulario con todo lo que había escrito. **Salir sin guardar** descarta los cambios.

---

## 8. Programar y retirar contenidos

Las fechas hacen el trabajo solas. No hay que entrar el día de la publicación ni el día del retiro.

| Quiero… | Qué hago |
|---|---|
| Publicar ya | Dejo «Publicar desde» con la fecha de hoy. |
| Publicar en una fecha futura | Elijo esa fecha en «Publicar desde». La tarjeta queda **Programada** y aparece sola ese día. |
| Que se retire sola | Elijo el último día visible en «Retirar después de». Al día siguiente queda **Vencida**. |
| Que se quede indefinidamente | Dejo «Retirar después de» vacío. |
| Volver a publicar una tarjeta vencida | La edito y amplío o borro la fecha de retiro. |
| Ocultar una tarjeta sin eliminarla | La edito y pongo en «Retirar después de» una fecha que ya pasó. Queda **Vencida** y la puedo reactivar después. |

> ⏱️ **Los cambios no son instantáneos.** La portada guarda una copia durante 5 minutos para cargar más rápido. Después de guardar, espere hasta 5 minutos y use **Ver portada** para comprobar.

---

## 9. Eliminar un contenido

1. En el listado, haga clic en **Eliminar** en la tarjeta.
2. Lea el aviso y confirme con **Eliminar**.

![Captura 11. Confirmación para eliminar](manual-gestion-contenidos/img/10-modal-eliminar.png)

*Captura 11. Confirmación para eliminar.*

La tarjeta deja de verse en la portada y desaparece del listado. El registro se conserva en la base de datos por trazabilidad, pero **no se puede recuperar desde el módulo**. Si solo quiere ocultarla un tiempo, use la fecha de retiro (sección 8).

---

## 10. Cómo se ve en la portada

![Captura 12. Portada pública con las tarjetas publicadas](manual-gestion-contenidos/img/12-portada.png)

*Captura 12. Portada pública con las tarjetas publicadas.*

| # | Qué muestra |
|:--:|---|
| **1** | Sección **Opciones de atención y gestión**, con sus tarjetas en orden de posición. |
| **2** | Tarjeta **con enlace**: toda la tarjeta es un botón que lleva a la página elegida. |
| **3** | Sección **Información de interés general**. |
| **4** | Tarjeta **informativa**: no lleva a ninguna parte, solo se lee. |

En el ejemplo, la portada muestra cinco de las siete tarjetas del listado: la programada y la vencida no aparecen.

Si la portada no logra cargar las tarjetas, muestra un aviso con el botón **Reintentar**. El resto de la página sigue funcionando: la presentación, el botón de reporte y la **Salida rápida**.

---

## 11. Mensajes y problemas frecuentes

| Lo que ve | Qué significa | Qué hacer |
|---|---|---|
| Guardé y no veo el cambio en la portada. | La portada usa una copia de hasta 5 minutos. | Espere y recargue. Revise también que la tarjeta esté **Publicada**. |
| «El archivo … no es una imagen válida.» | El formato no es PNG, WEBP ni SVG. | Convierta la imagen a uno de esos formatos. Los JPG no se aceptan. |
| «La imagen pesa … KB y el máximo es 400 KB.» | El archivo es muy pesado. | Reduzca el tamaño de la imagen y súbala de nuevo. |
| «Debe ser igual o posterior a la fecha de Publicar desde.» | La fecha de retiro es anterior a la de inicio. | Corrija una de las dos fechas. |
| «Este contenido ya no existe. Es posible que otra persona lo haya eliminado.» | Otra persona lo eliminó mientras usted lo tenía abierto. | El sistema lo devuelve al listado actualizado. |
| «Su usuario no tiene permiso para gestionar los contenidos del inicio.» | Su cuenta no tiene el rol. | Pida a Administración que le asigne el rol Gestor de contenidos. |
| «No hay conexión con el servidor.» | Falló la red o el servidor no responde. | Revise su conexión e intente de nuevo. Lo que escribió sigue en el formulario. |
| «No pudimos cargar los contenidos. La portada sigue mostrando lo que ya estaba publicado.» | El listado no cargó. La portada no se afecta. | Use **Intentar de nuevo**. |
| Una sección no aparece en la portada. | No tiene tarjetas publicadas. | Publique al menos una tarjeta en esa sección. |
| Dos tarjetas tienen la misma posición. | El sistema lo permite. | Para controlar el orden, use posiciones distintas. En el listado, las que empatan se ordenan por título. |

---

## 12. Recomendaciones para escribir las tarjetas

La portada la leen personas que pueden estar pasando por una situación difícil. Unas pautas sencillas ayudan:

- **Título corto y concreto.** Que diga qué encontrará la persona.
- **Una o dos frases en el texto.** Sin siglas internas ni términos jurídicos.
- **Tono respetuoso y sin alarma.** Evite mayúsculas sostenidas y signos de exclamación.
- **Nada de datos personales** ni referencias a casos.
- **Revise la vista previa** antes de guardar y la portada después de publicar.
- **Ponga fecha de retiro** a todo lo que tenga fecha: jornadas, campañas, convocatorias.

Los textos de ayuda del módulo y la lista de destinos de enlace están pendientes de validar con Comunicaciones y el equipo de atención.

---

## 13. Cómo está construido (para desarrollo)

El módulo vive en el frontend (`casilda-frontend`, Angular 21) y consume el servicio de contenidos del backend (`casilda-backend`, Spring Boot). No tiene datos simulados: siempre consulta el servidor.

### Rutas

| Ruta | Pantalla | Protección |
|---|---|---|
| `/gestion-contenidos` | Listado por sección | `roleGuard`, rol `GESTOR_CONTENIDO`. `ADMIN` entra por la regla general del guard. |
| `/gestion-contenidos/nuevo` | Crear | La anterior, más `cambiosSinGuardarGuard` al salir. |
| `/gestion-contenidos/:id` | Editar | Igual que crear. |
| `/home` | Portada pública | Sin sesión. |

Las tres rutas del módulo se cargan de forma diferida (`loadComponent`) y declaran `title`.

### Piezas del frontend

| Pieza | Ubicación | Responsabilidad |
|---|---|---|
| `GestionContenidosComponent` | `src/app/components/gestion-contenidos/` | Listado por sección, filtro local por estado y eliminación con confirmación. |
| `EditorContenidoComponent` | `…/gestion-contenidos/editor-contenido/` | Formulario de crear y editar, vista previa en vivo, conversión de fechas y errores por campo. |
| `ContenidoItemComponent` | `…/gestion-contenidos/contenido-item/` | Una tarjeta del listado: estado, fechas, destino, posición y auditoría. |
| `EstadoVigenciaComponent` | `…/gestion-contenidos/estado-vigencia/` | Insignia del estado, con ícono y texto. |
| `SelectorImagenComponent` | `src/app/components/selector-imagen/` | Carga de imagen con arrastrar y soltar, y validación de tipo y peso antes de enviar. Es reutilizable. |
| `CasildaCardComponent` | `src/app/components/casilda-card/` | La tarjeta de la portada. El editor usa **la misma** para la vista previa. |
| `ContenidoAdminService` | `src/app/services/contenido-admin.service.ts` | CRUD protegido e `interpretarErrorContenido()`. |
| `ContenidoHomeService` | `src/app/services/contenido-home.service.ts` | Lectura pública de la portada. |
| `catalogo-contenidos.ts` | `src/app/core/contenidos/` | **Único lugar** con secciones, destinos de enlace, límites e imagen de respaldo. |
| `reglas-contenido.ts` | `src/app/core/contenidos/` | Reglas puras: `estadoVigencia()`, `resolverImagenContenido()`, `esEnlaceInterno()`, `inicioDelDia()`, `finDelDia()`. |
| `validadores-contenido.ts` | `src/app/core/contenidos/` | Validadores del formulario: texto con contenido, entero no negativo y fin no anterior al inicio. |
| `cambiosSinGuardarGuard` | `src/app/core/navegacion/` | Confirma antes de abandonar un formulario con cambios. |

La portada y el módulo comparten catálogo y reglas. Por eso el estado que muestra el listado coincide con lo que la portada publica, y un cambio de límite se hace en un solo archivo.

### Piezas del backend

| Pieza | Responsabilidad |
|---|---|
| `ContenidoController` | Expone `/contenidos` y `/contenidos/home`. |
| `ContenidoService` | Reglas de negocio: vigencia, orden y borrado lógico. |
| `ContenidoImagenStorageService` | Valida, sanea y guarda las imágenes. |
| `Contenido` (tabla `contenido`) | `imagen`, `titulo`, `contenido`, `vigencia_inicio`, `vigencia_fin`, `enlace`, `seccion`, `orden`, `eliminado` y campos de auditoría. |

---

## 14. Cómo viaja la información

```mermaid
flowchart TD
    A[Gestor completa<br/>el formulario] --> B[El navegador valida<br/>campos e imagen]
    B --> C[Envío con datos<br/>e imagen al servidor]
    C --> D{El servidor valida<br/>permisos y datos}
    D -- Rechaza --> E[Mensaje junto<br/>al campo]
    E --> A
    D -- Acepta --> F[(Base de datos<br/>y carpeta de imágenes)]
    F --> G[Lista pública de<br/>contenidos vigentes]
    G --> H[Copia temporal<br/>de 5 minutos]
    H --> I([Portada que ve<br/>cualquier visitante])
```

**Al guardar**

1. El formulario valida en el navegador: campos obligatorios, límites de texto, rango de fechas, tipo y peso de la imagen.
2. Las fechas elegidas por día se convierten en instantes: inicio a las 00:00 y fin a las 23:59:59, en la zona horaria del navegador, y se envían en formato ISO 8601. Al editar, si el día no cambia se conserva el instante original para no mover la publicación sin querer.
3. `ContenidoAdminService` arma un `multipart/form-data` con dos partes: `contenido` (JSON con `Content-Type: application/json`) e `imagen` (archivo, opcional).
4. El interceptor de autenticación agrega el token de la sesión.
5. El backend valida permisos y datos, sanea la imagen si es SVG, guarda y devuelve el contenido con su `id` y auditoría.
6. El frontend vuelve al listado y muestra el resultado.

**Al mostrar la portada**

1. `ContenidoHomeService` pide `GET /contenidos/home`, sin token.
2. El backend devuelve **solo los contenidos vigentes**, ya ordenados por posición. Los programados, vencidos y eliminados nunca salen del servidor.
3. El frontend vuelve a aplicar la regla de vigencia como red de seguridad, agrupa por sección y oculta las secciones vacías.
4. Las imágenes subidas llegan como ruta relativa a la API (`/contenidos/imagenes/<uuid>.svg`). `resolverImagenContenido()` las completa con `apiBaseUrl`. Si la imagen falta o no carga, se usa el emblema de Casilda.
5. Un enlace que no sea una ruta interna no navega: la tarjeta se pinta como informativa.

---

## 15. Servicios que utiliza

Todos cuelgan de `{apiBaseUrl}`, que se define por entorno en `src/environments/`.

| Método | Ruta | Quién | Para qué | Respuesta |
|---|---|---|---|---|
| `GET` | `/contenidos/home` | Público | Tarjetas vigentes de la portada. | `200` con un arreglo. Vacío es `[]`. |
| `GET` | `/contenidos?page&size` | Gestor, Admin | Todos los contenidos no eliminados. | `200` con página de Spring (`content`, `totalPages`…). |
| `GET` | `/contenidos/{id}` | Gestor, Admin | Un contenido para editar. | `200` · `404` |
| `POST` | `/contenidos` | Gestor, Admin | Crear. `multipart/form-data`. | `201` · `400` |
| `PUT` | `/contenidos/{id}?eliminarImagen=` | Gestor, Admin | Actualizar. Sin `imagen` ni `eliminarImagen=true` se conserva la imagen. | `200` · `400` · `404` |
| `DELETE` | `/contenidos/{id}` | Gestor, Admin | Borrado lógico. | `204` · `404` |
| `GET` | `/contenidos/imagenes/{archivo}` | Público | Imágenes subidas. | Archivo |

El listado trae el catálogo completo en una sola petición (lotes de 100). El filtro por estado es local: cambiar de filtro no consulta al servidor.

**Errores `400`.** El backend responde de dos formas: `{ message, validationErrors: { campo: mensaje } }` para las validaciones de los campos, y `{ message }` suelto para vigencia e imagen. `interpretarErrorContenido()` traduce ambas y asigna cada mensaje a su campo.

El contrato completo está en `docs/contratos/contrato-contenidos-home.md`. El §8.1 describe lo implementado y prevalece sobre la propuesta original.

---

## 16. Validaciones: navegador y servidor

| Regla | Navegador | Servidor |
|---|:--:|:--:|
| Título obligatorio, máximo 160 | ✅ | ✅ |
| Texto obligatorio | ✅ | ✅ |
| Texto máximo 300 | ✅ | No (lo impone el tamaño de la tarjeta) |
| Sección `acciones` o `informacion` | ✅ | ✅ |
| Enlace de la lista de páginas públicas | ✅ | Solo exige que empiece por `/` |
| Posición entera desde 0 | ✅ | Opcional, `0` por defecto |
| Fin posterior al inicio | ✅ | ✅ |
| Imagen PNG, WEBP o SVG, máximo 400 KB | ✅ | ✅ |
| Saneado del SVG (sin scripts ni manejadores) | No | ✅ |
| Permiso por rol | Menú y guard | ✅ Es la que protege de verdad |

El navegador valida para dar respuesta inmediata. La validación que cuenta es la del servidor.

---

## 17. Seguridad y permisos

- **Lectura pública, escritura protegida.** Solo `GET /contenidos/home` y las imágenes son públicos. El resto exige token y rol `GESTOR_CONTENIDO` o `ADMIN`.
- **Los permisos viven en la base de datos.** El backend autoriza por tabla (`endpoint` y `endpointrole`); `database/initial_data.sql` crea el rol (rol_id 6) y lo asocia a `/contenidos` y `/contenidos/{id}`.
- **La portada nunca recibe borradores.** El filtro de vigencia es del servidor: nadie puede ver contenidos despublicados inspeccionando la red.
- **Texto plano.** Título y texto se muestran escapados. No se puede inyectar HTML.
- **SVG saneado.** Un SVG puede contener código. El servidor elimina etiquetas y atributos peligrosos antes de guardarlo.
- **Enlaces internos.** Solo rutas públicas de la aplicación. No hay enlaces externos.
- **Borrado lógico y auditoría.** Nada se borra físicamente. Cada contenido guarda quién lo creó y quién lo modificó.
- **Sesión.** Un `401` cierra la sesión y pide ingresar de nuevo; un `403` lleva a acceso denegado.

---

## 18. Configuración y despliegue (para infraestructura)

| Qué | Dónde | Valor o nota |
|---|---|---|
| URL de la API | `src/environments/environment.ts` y `environment.prod.ts` | `apiBaseUrl`. En desarrollo es `/api-casilda` y pasa por el proxy local (`proxy.conf.js`). |
| Modo de demostración | `environment.datosDemostracion` | `false` en todos los entornos. El módulo no lo usa: siempre va al backend. |
| Carpeta de imágenes | Backend, `app.contenidos.imagenes.directorio` | Por defecto `uploads/contenidos`. Debe ser **almacenamiento persistente**: si se pierde en un redespliegue, las tarjetas quedan con el emblema de respaldo. |
| URL de imágenes | Backend, `app.contenidos.imagenes.url-base` | Por defecto `/contenidos/imagenes`. |
| CORS | Backend, `app.cors.allowed-origins` | Debe incluir el dominio del frontend y permitir el encabezado `Authorization`. |
| Caché de la portada | Backend | `Cache-Control: public, max-age=300` en `GET /contenidos/home`. Si hay un CDN o proxy delante, debe respetar ese tiempo. |
| HTTPS | Frontend y API | Obligatorio. Una página HTTPS no puede cargar imágenes ni datos por HTTP. |
| Rol | Base de datos | `GESTOR_CONTENIDO` se crea con `database/initial_data.sql`. Hay que asignarlo a cada persona que vaya a publicar. |

**Para habilitar el módulo en un entorno nuevo:** desplegar backend y frontend, ejecutar el script de datos iniciales, confirmar CORS y la carpeta de imágenes, asignar el rol a una persona y crear la primera tarjeta. Mientras no haya tarjetas, la portada solo muestra la presentación y el acceso al reporte.

---

## 19. Cómo se implementó

| Fecha | Paso | Resultado |
|---|---|---|
| 2 sep 2026 | Portada sin textos en el código | `ContenidoHomeService` con datos de ejemplo y `CasildaCardComponent`. La portada ya se pinta desde una lista. |
| 21 sep 2026 | Contrato con Backend | `docs/contratos/contrato-contenidos-home.md`: forma de la respuesta, vigencia, validaciones y propuesta del CRUD. |
| 23 y 24 sep 2026 | Backend | Endpoint público, CRUD de administración y carga de imagen. |
| 20 oct 2026 | Conexión a QA | La portada deja los datos de ejemplo y consulta `GET /contenidos/home`. |
| 27 oct 2026 | Módulo de gestión | Rol `GESTOR_CONTENIDO` en el frontend, rutas, listado, editor con vista previa, selector de imagen y guard de cambios sin guardar. Se corrige que las imágenes subidas no se veían en la portada. |
| 24 nov 2026 | Marca | El emblema oficial de Casilda pasa a ser la imagen de respaldo de las tarjetas. |

**Decisiones de diseño que explican cómo funciona**

- **El listado imita la portada**, para que quien administra no tenga que traducir entre una tabla y la página pública.
- **El formulario se organiza en cuatro preguntas**: qué dice, dónde va, cuándo se ve y con qué imagen.
- **La vista previa usa el mismo componente de la portada.** Lo que se ve es lo que se publica.
- **Las fechas se piden por día**, sin hora. Es como piensa quien publica.
- **El enlace es una lista cerrada**, no texto libre, para que ninguna tarjeta lleve a una página que no existe o que pide sesión.
- **La posición se sugiere** con el siguiente número libre de la sección.

### Pruebas

`npm run test:ci` ejecuta las pruebas unitarias. Las de este módulo están junto a cada archivo: `reglas-contenido.spec.ts`, `validadores-contenido.spec.ts`, `contenido-admin.service.spec.ts`, `contenido-home.service.spec.ts`, las de los tres componentes del módulo, `selector-imagen.component.spec.ts`, `casilda-card.component.spec.ts`, `casilda-home.component.spec.ts` y `cambios-sin-guardar.guard.spec.ts`. El backend tiene pruebas de autorización, carga de imagen, UTF-8 y del endpoint público.

Estas pruebas cubren el contrato, no el servidor desplegado.

### Cómo regenerar este manual

```
npm start
node --experimental-websocket tools/capturar-pantallas-contenidos.mjs
python tools/compilar-manual-pdf.py contenidos
```

El primer script toma las capturas con contenidos de ejemplo (responde él mismo las peticiones a la API, sin tocar QA). El segundo genera el HTML y el PDF.

---

## 20. Limitaciones conocidas y pendientes

| Tema | Estado | Responsable |
|---|---|---|
| Prueba de punta a punta con un usuario `GESTOR_CONTENIDO` real en QA (crear con imagen, editar, quitar imagen, eliminar) | Pendiente | Frontend y Backend |
| CORS de QA: el 27 de octubre de 2026 la petición de verificación respondía `403` desde `http://localhost:4200` | Por confirmar | Backend |
| Tres registros de prueba en QA («Asesoría», «Linea», «test_put») | Depurar antes de mostrar la portada | Gestor de contenidos |
| Textos de ayuda y lista de destinos de enlace | Pendientes de validar | Comunicaciones y equipo de atención |
| Reordenar varias tarjetas a la vez | No existe. La posición se edita en cada tarjeta. | Producto decide si se necesita |
| Enlaces a sitios externos | No se admiten. Requiere cambio de contrato. | Producto decide si se necesita |
| Recuperar un contenido eliminado | No se puede desde el módulo. | Producto decide si se necesita |
| Modo de demostración | El módulo no tiene datos simulados ni cuenta de prueba del rol. | Frontend |
| `PagedResponseDto<T>` declarado en tres servicios | Deuda técnica menor | Frontend |

**Inconsistencia entre documentos.** El contrato (§1 y §5.3) nombra la primera sección «¿Qué necesitas hacer hoy?». El código y la portada dicen «Opciones de atención y gestión». Este manual usa el nombre del código. Conviene actualizar el contrato.

---

## Glosario

| Término | Significado |
|---|---|
| **Portada o home** | Página pública de inicio de CASILDA (`/home`). |
| **Vigencia** | Periodo entre «Publicar desde» y «Retirar después de». |
| **Borrado lógico** | El registro se marca como eliminado y deja de mostrarse, pero no se borra de la base de datos. |
| **Caché** | Copia temporal que acelera la carga. Aquí dura 5 minutos. |
| **CRUD** | Crear, leer, actualizar y eliminar. |
| **Guard** | Regla del frontend que decide si se puede entrar a una pantalla o salir de ella. |
| **Contrato** | Documento que acuerda entre Frontend y Backend la forma de los datos. |
| **VBG** | Violencias basadas en género. |
