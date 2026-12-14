# Línea Alma Psicología: pedidos a Backend de los ajustes del 11 de diciembre de 2026

> **Vigencia (2026-12-14):** BE-PP-02 (correo institucional) está implementado en la rama `feat/linea-alma-integracion-frontend` del backend, según lo que Backend reportó; BE-PP-01 y BE-PP-03 siguen pendientes y sus banderas apagadas en producción. Se corrigió una errata: la ruta de creación es `POST /alma/atenciones-aph`. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Fecha:** 11 de diciembre de 2026 · **Rama del front:** `fix/08/25/casilda/mod-postrevisiones-psicologia`.
> **Fuente:** cinco observaciones de producto sobre el submódulo Psicología.
> **Para quién:** quien implemente el backend (persona o agente). Este documento se puede ejecutar sin leer el front: cada pedido trae
> el endpoint, la forma actual, la forma nueva, las validaciones, los errores, un ejemplo y el criterio de aceptación.
> **Estado del front:** todo está construido contra el servidor simulado. En producción nada cambia hasta que Backend entregue cada
> pedido, porque cada uno depende de una bandera de `environment.lineaAlma` que hoy está apagada.

## 0. Resumen

| Pedido | Qué debe hacer Backend | Endpoints | Bandera del front que lo espera |
|---|---|---|---|
| **BE-PP-01** | Discapacidad de selección múltiple: `persona.discapacidades: string[]` reemplaza a `persona.discapacidad: string` | Primer contacto, registro de un control, lecturas con `persona` | `bloques.caracterizacionAmpliada` |
| **BE-PP-02** | Admitir `persona.correoInstitucional` en la lista cerrada de `persona` | Primer contacto, registro de un control, `PATCH .../persona` | `extensiones` o `bloques.caracterizacionAmpliada` |
| **BE-PP-03** | Orden por columna en la bandeja: parámetro `sort` | `GET /bandeja/psicologia` | `bloques.ordenBandeja` (nueva) |
| Sin pedido | Remisiones antes del contacto efectivo y captura de la dirección de residencia | Ninguno | Ninguna |

Convenciones que ya usa el backend y que estos pedidos conservan: errores de validación con `400` y detalle por campo, lista cerrada
de campos en el cuerpo (un campo desconocido es `400`), paginación `{ items, page, size, total }`.

**Orden sugerido:** BE-PP-02 (desbloquea guardar el primer contacto con la caracterización ampliada), BE-PP-01, BE-PP-03.

---

## BE-PP-01. Discapacidad de selección múltiple

### Por qué
Producto pidió que en la caracterización del primer contacto se puedan marcar varias discapacidades. Responde la pregunta abierta P-6
del plan del Formulario Violeta (`plan-formulario-violeta-pendientes-psicologia-2026-12-04.md`).

### Dónde aplica
- `POST /psicologia/novedades/{idAtencion}/primer-contacto`, dentro de `persona`.
- `POST /casos/{numeroCaso}/seguimientos`, dentro de `registro.persona` (bandera `controlesVioleta`).
- Toda respuesta que devuelva esa `persona`: `GET /casos/{numeroCaso}` (`primerContacto.persona` y el `registro` de cada seguimiento).

### Forma actual
```json
"persona": { "discapacidad": "OTRA", "discapacidadOtra": "Condición de ejemplo" }
```

### Forma nueva
```json
"persona": { "discapacidades": ["CIEGA", "OTRA"], "discapacidadOtra": "Condición de ejemplo" }
```

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `persona.discapacidades` | `string[]` | No. El front envía `[]` cuando no se marcó nada; `null` o ausente significan lo mismo | Cada elemento es un código activo del catálogo `discapacidades` (Anexo A.2 del plan, 15 ítems) |
| `persona.discapacidadOtra` | `string` | Solo si `discapacidades` incluye `OTRA` | De 3 a 100 caracteres. Si `OTRA` no está en la lista debe venir `null` |
| `persona.discapacidad` | se retira | | El front ya no lo envía. Con la lista cerrada, si llega es `400` |

### Validaciones y errores (`400`, detalle por campo)

| Caso | Campo del error |
|---|---|
| No es un arreglo, o trae un código que no existe en el catálogo | `persona.discapacidades` |
| Trae un código repetido | `persona.discapacidades` |
| Trae `SIN_DISCAPACIDAD` junto con cualquier otro código | `persona.discapacidades` |
| Incluye `OTRA` y `discapacidadOtra` falta o no mide de 3 a 100 | `persona.discapacidadOtra` |
| No incluye `OTRA` y `discapacidadOtra` trae texto | `persona.discapacidadOtra` |
| Llega la clave antigua `persona.discapacidad` | `persona.discapacidad` (campo no permitido) |

### Migración de datos
Si ya hay registros con `discapacidad` (un solo código), pasan a `discapacidades` como lista de un elemento. Un registro sin dato queda
con lista vacía. Supuesto: no hay datos reales todavía, porque `caracterizacionAmpliada` nunca se encendió en producción. Conviene
confirmarlo antes de decidir si hace falta el script.

El front lee los dos formatos (`discapacidadesDe()` en `caracterizacion-campos.ts`), así que la lectura no se rompe durante la transición.

### Criterios de aceptación
- [ ] Un primer contacto con `"discapacidades": ["CIEGA", "HIPOACUSIA"]` responde `201` y `GET /casos/{n}` devuelve la misma lista.
- [ ] `"discapacidades": []` responde `201`.
- [ ] `["SIN_DISCAPACIDAD", "CIEGA"]`, `["CIEGA", "CIEGA"]`, `["NO_EXISTE"]` y `"CIEGA"` (texto, no arreglo) responden `400` en `persona.discapacidades`.
- [ ] `["OTRA"]` sin `discapacidadOtra` responde `400` en `persona.discapacidadOtra`.
- [ ] Las mismas reglas aplican al `registro.persona` de `POST /casos/{n}/seguimientos`.
- [ ] La discapacidad sigue sin volver a la atención de APH (`GET /atenciones-aph/{id}` no la trae).

---

## BE-PP-02. Correo institucional en la lista cerrada de `persona`

### Por qué
El 6 de diciembre el front añadió «Correo institucional UdeA» a la caracterización (pedido B-2 de
`pedidos-backend-revision-2026-12-05.md`, pensado para APH). La caracterización es compartida, así que el campo también viaja en el
primer contacto de Psicología. El servidor simulado no lo tenía en su lista cerrada y respondía `400` «Campo no permitido», sin importar
el valor: ningún primer contacto se podía guardar. Ya se corrigió en el simulador. **El backend real tendría el mismo error** el día
que se encienda `caracterizacionAmpliada`, porque en ese caso el front envía la clave.

### Dónde aplica
- `POST /alma/atenciones-aph` (ya pedido en B-2).
- `POST /psicologia/novedades/{idAtencion}/primer-contacto`, en `persona`.
- `POST /casos/{numeroCaso}/seguimientos`, en `registro.persona`.
- `PATCH /psicologia/novedades/{idAtencion}/persona` (este endpoint todavía no existe en el backend; cuando se cree, debe aceptarlo).
- Toda respuesta que devuelva `persona`.

### Forma
```json
"persona": { "correoPersonal": "persona@ejemplo.test", "correoInstitucional": "nombre.apellido@udea.edu.co" }
```

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `persona.correoInstitucional` | `string` o `null` | No | Máximo 150. Formato de correo. Dominio `udea.edu.co` o un subdominio. Sin distinguir mayúsculas |

Expresión que usa el front: `^[^\s@]+@([a-z0-9-]+\.)*udea\.edu\.co$` (sin distinguir mayúsculas).

**El front envía la clave siempre**, con `null` cuando el campo está vacío. La lista cerrada debe aceptar la clave con `null`.

### Errores
`400` en `persona.correoInstitucional` si el dominio no es de la UdeA o supera 150 caracteres.

### Qué hace hoy el front mientras Backend no lo tenga
`almaContratoInterceptor` retira la clave del cuerpo cuando `extensiones` y `caracterizacionAmpliada` están apagadas (producción hoy).
Si se enciende cualquiera de las dos antes de este pedido, el servidor rechazará el cuerpo.

### Criterios de aceptación
- [ ] Un primer contacto con `"correoInstitucional": "nombre.apellido@udea.edu.co"` responde `201` y el expediente lo devuelve.
- [ ] Con `"correoInstitucional": null` responde `201`.
- [ ] Con `"correoInstitucional": "persona@ejemplo.test"` responde `400` en `persona.correoInstitucional`.

---

## BE-PP-03. Orden por columna en la bandeja de Psicología

### Por qué
Producto pidió poder reordenar la tabla de pendientes por cualquiera de sus columnas. La bandeja pagina en el servidor (10 filas por
página), así que ordenar en el navegador solo reordenaría la página visible. El orden tiene que hacerlo el servidor.

### Endpoint
`GET /bandeja/psicologia`

### Parámetro nuevo

| Parámetro | Formato | Obligatorio | Por defecto |
|---|---|---|---|
| `sort` | `columna,direccion`. `direccion` es `asc` o `desc`; si se omite es `asc` | No | Sin `sort` rige el orden actual (en plazo por `venceEn` ascendente, después lo vencido, al final lo cerrado) |

Ejemplo: `GET /bandeja/psicologia?estado=PENDIENTE_PSICOLOGIA&sort=persona,asc&page=0&size=10`

### Columnas y qué se compara

| `columna` | Qué se compara | Nota |
|---|---|---|
| `codigo` | `idAtencion` en una novedad; `control.numeroCaso` en un control | Orden natural: `ALMA-2026-000002` va antes que `ALMA-2026-000010` |
| `tipo` | Novedad antes que control; entre controles, por `control.numeroControl` | Solo tiene sentido con `seguimientosEnBandeja` |
| `persona` | `persona.nombreCompleto` | Sin distinguir tildes ni mayúsculas |
| `triaje` | Gravedad: `BAJO` < `MEDIO` < `ALTO` | No es alfabético |
| `canal` | Etiqueta de `canalIngreso` | Un control no tiene canal: va primero en ascendente |
| `derivada` | `fechaDerivacion` | |
| `plazo` | `sla.venceEn` (en un control es la fecha del control) | |
| `estado` | Etiqueta del estado; un control cuenta como «En seguimiento» | |
| `aCargo` | `tomadaPor`; sin responsable va primero en ascendente | |

### Reglas
1. El orden se aplica **antes de paginar** y sobre **novedades y controles juntos**. `total` no cambia.
2. Empates: se resuelven por `codigo` ascendente, para que el orden sea estable entre páginas.
3. `desc` invierte la comparación de la columna, no el desempate.
4. Los filtros (`triaje`, `semaforo`, `estado`, `documento`, `tipo`) se combinan con `sort` sin cambios.
5. Una columna desconocida, una dirección distinta de `asc` o `desc`, o más de dos partes: `400` con detalle en `sort`.

La referencia ejecutable de estas reglas es `src/app/linea-alma/psicologia/dominio/orden-columna-bandeja.ts` (función
`compararPorColumna`) y sus pruebas. El servidor simulado usa esa misma función.

### Qué hace hoy el front mientras Backend no lo tenga
Con `ordenBandeja` apagada los encabezados no son clicables y `sort` no se envía: la bandeja se ve y se comporta como antes.

### Criterios de aceptación
- [ ] `sort=persona,asc` devuelve la bandeja completa ordenada por nombre; `page=1` continúa donde terminó `page=0`.
- [ ] `sort=persona,desc` devuelve el orden inverso.
- [ ] `sort=triaje,desc` deja primero los de triaje alto.
- [ ] Sin `sort`, la respuesta es idéntica a la de hoy.
- [ ] `sort=inventada,asc` y `sort=persona,arriba` responden `400`.

---

## Sin pedido: cambios del front que no tocan el contrato

Se dejan anotados para que Backend no los busque.

- **Remisiones antes del contacto efectivo.** En la novedad, mientras solo hay intentos de contacto, Psicología ve únicamente las
  remisiones que abrió APH, y solo si existen. Es un filtro en pantalla sobre `perfilOrigen` (una remisión sin origen cuenta como de
  APH). La regla del servidor `422 ATENCION_NO_INICIADA` no cambia.
- **Dirección de residencia.** Psicología la captura con el mismo modal por partes de Equipo de Atención (vía, número, letra, cruce,
  placa y complemento). Sigue viajando como un único texto en `persona.direccion`, máximo 150. El barrio sigue aparte en
  `persona.barrio`, máximo 80.

## Hallazgos del front que quedan abiertos (no son pedidos)

- «Datos de la persona» de la novedad monta la caracterización con el perfil de APH: Psicología no ve ni corrige allí la dirección ni
  la discapacidad. Solo las ve en el primer contacto y en los controles.
- «Ciudad de residencia» es texto libre y convive con departamento y municipio por catálogo.
- El armado del texto de la dirección ya no está copiado: `registro-caso`, `registro-atencion` y `atencion-pr` usan la función
  compartida `construirDireccion()`. El texto que guardan es el mismo de antes.
