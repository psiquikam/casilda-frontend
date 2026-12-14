# Línea Alma Psicología: pedido a Backend sobre el protocolo de intentos de contacto (13 de diciembre de 2026)

> **Vigencia (2026-12-14):** BE-PI-01 y BE-PI-02 están implementados en la rama `feat/linea-alma-integracion-frontend` del backend, según lo que Backend reportó (tope de 5 configurable y `maximoIntentos` en la novedad). El frontend retiró la bandera `cierreQuintoIntento`: usa 5 en todos los entornos. Índice de vigencia y contrato vigente: `README.md`, sección 0.

> **Fecha:** 13 de diciembre de 2026.
> **Fuente:** observación de producto sobre «Intentos de contacto» en `/linea-alma/psicologia/novedades/{id}`: el protocolo se
> construyó con 9 intentos, pero lo que el equipo busca es **cerrar en el quinto intento**.
> **Validación:** el equipo de producto lo revisó con el personal operativo de Línea Alma y confirmó que el protocolo real es de
> **5 intentos**. La regla `RN-ALMA-03` y el requisito `RF-ALMA-PSI-002` quedan con ese máximo en el levantamiento, el plan y el manual.
> **Para quién:** quien implemente el backend (persona o agente). Se puede ejecutar sin leer el front.
> **Estado del front:** construido contra el servidor simulado, detrás de la bandera `environment.lineaAlma.bloques.cierreQuintoIntento`
> (encendida en desarrollo y demo, **apagada en producción**). En producción sigue rigiendo el máximo de 9 hasta que Backend entregue
> este pedido.

## 0. Resumen

| Pedido | Qué debe hacer Backend | Endpoint | Bandera del front |
|---|---|---|---|
| **BE-PI-01** | El máximo de intentos pasa de 9 a 5: el quinto intento sin éxito cierra la novedad por «No contacto» | `POST /psicologia/novedades/{idAtencion}/intentos` | `bloques.cierreQuintoIntento` |
| **BE-PI-02** (recomendado, no bloquea) | Devolver el máximo vigente en la novedad y en la bandeja, para que el front deje de tenerlo fijo | `GET /psicologia/novedades/{id}`, `GET /bandeja/psicologia` | Ninguna |

**Por qué va detrás de bandera.** El front y el servidor deben usar el mismo número. Si el front cortara en 5 y el servidor siguiera
cerrando en 9, una novedad con cinco intentos quedaría pendiente y la pantalla no dejaría registrar más. La bandera se enciende en
producción el mismo día en que BE-PI-01 esté desplegado.

---

## BE-PI-01. Cierre por «No contacto» en el quinto intento

### Forma actual
`NovedadPsicologiaService` (en `main` del backend):

- `private static final int MAX_INTENTOS = 9;`
- Si `numero > MAX_INTENTOS`: `422 INTENTOS_AGOTADOS`, mensaje «Ya se registraron los 9 intentos del protocolo.»
- Si `numero == MAX_INTENTOS` y el intento no tuvo éxito: la atención pasa a `CERRADO` con `cierre.motivo = NO_CONTACTO`,
  observación «Cierre automático: se agotaron los 9 intentos de contacto.» y auditoría `CAMBIO_ESTADO`.

### Forma nueva
El máximo es **5**. Todo lo demás del endpoint queda igual.

| Regla | Antes | Ahora |
|---|---|---|
| Intentos admitidos | 1 a 9 | 1 a 5 |
| Intento sin éxito que cierra por `NO_CONTACTO` | El 9.º | El 5.º |
| `422 INTENTOS_AGOTADOS` | Desde el 10.º | Desde el 6.º |
| `protocolo` | 1→`PROTOCOLO_1`, 2→`PROTOCOLO_2`, 3→`PROTOCOLO_3`, 4 a 9→`ADICIONAL` | Igual, con `ADICIONAL` para el 4.º y el 5.º |
| Justificación obligatoria (mínimo 10 caracteres) | Desde el 4.º | Sin cambio: 4.º y 5.º |
| Advertencia de día y horario repetidos | Solo en el front | Sin cambio |

Detalle de lo que cambia:

1. **Constante.** `MAX_INTENTOS = 5`. Recomendación: que sea una propiedad de configuración (por ejemplo
   `casilda.alma.psicologia.max-intentos`, con 5 por defecto), para que un cambio futuro del equipo no exija tocar código.
2. **Textos.** Los mensajes no deben llevar el número fijo. Usar el valor configurado:
   - `INTENTOS_AGOTADOS`: «Ya se registraron los 5 intentos del protocolo.»
   - Observación del cierre: «Cierre automático: se agotaron los 5 intentos de contacto.»
3. **Detalle del error.** En `422 INTENTOS_AGOTADOS` añadir `maximo` a `detalles`: `{ "intentos": 5, "maximo": 5 }`.
4. **Contacto efectivo** (cuando exista en el backend, pedido BE-PR del contrato de ajustes post-revisión): un intento con resultado
   `CONTACTO_EFECTIVO` **nunca** cierra la novedad, aunque sea el quinto. Sí ocupa un número de intento.
5. **Catálogo `motivos-cierre-psicologia`** (cuando se cree): la etiqueta de `NO_CONTACTO` no debe mencionar «9 intentos». El front usa
   «No fue posible el contacto (se agotaron los intentos)».

### Ejemplo
Novedad tomada, con cuatro intentos sin éxito registrados.

Petición:
```http
POST /psicologia/novedades/ALMA-2026-000005/intentos
```
```json
{
  "version": 7,
  "fechaHora": "2026-12-13T10:35:00-05:00",
  "resultado": "NO_CONTESTA",
  "nota": "No contesta la llamada.",
  "justificacion": "La persona pidió que se le insistiera en la mañana."
}
```

Respuesta `201` (fragmento):
```json
{
  "idAtencion": "ALMA-2026-000005",
  "estado": "CERRADO",
  "cierre": { "motivo": "NO_CONTACTO", "observacion": "Cierre automático: se agotaron los 5 intentos de contacto.", "fecha": "2026-12-13T10:36:02-05:00" },
  "intentos": [ { "numeroIntento": 5, "protocolo": "ADICIONAL", "resultado": "NO_CONTESTA" } ]
}
```

Un intento más sobre esa novedad responde `422 NOVEDAD_CERRADA`, como hoy.

### Novedades en curso al desplegar
Puede haber novedades **pendientes** que ya tengan cinco o más intentos sin éxito bajo la regla anterior. Con el máximo en 5, el
servidor respondería `422 INTENTOS_AGOTADOS` a cualquier intento nuevo y esas novedades no se cerrarían nunca.

- **Supuesto:** hoy no hay datos reales en esa situación. El submódulo Psicología solo lo ve el rol ADMIN y no se ha usado en
  producción. Conviene confirmarlo con una consulta antes de desplegar.
- **Si existen**, recomendación: un script único que las cierre con `cierre.motivo = NO_CONTACTO`, observación «Cierre por ajuste del
  protocolo a 5 intentos» y un evento de auditoría `CAMBIO_ESTADO`. La alternativa es dejarlas y que el equipo las cierre a mano, pero
  hoy la pantalla no ofrece un cierre manual de la novedad.
- Las novedades **ya cerradas** con 9 intentos no se tocan: conservan su historial completo.

### Criterios de aceptación
- [ ] Con cuatro intentos sin éxito, el quinto sin éxito responde `201`, deja la atención en `CERRADO` con `cierre.motivo = NO_CONTACTO`
      y registra auditoría `CAMBIO_ESTADO`.
- [ ] Con tres intentos, el cuarto sin éxito responde `201` y la novedad sigue en `PENDIENTE_PSICOLOGIA`.
- [ ] El cuarto y el quinto sin `justificacion` responden `400` con detalle en `justificacion`.
- [ ] Un sexto intento sobre una novedad pendiente responde `422 INTENTOS_AGOTADOS` con `detalles.maximo = 5`.
- [ ] Ningún mensaje ni observación menciona «9 intentos».
- [ ] No quedan novedades pendientes con cinco o más intentos sin éxito después del despliegue.

---

## BE-PI-02 (recomendado). Devolver el máximo vigente

Hoy el front conoce el máximo por una constante propia. Si el servidor lo entrega, el número vive en un solo lugar y un cambio
futuro no exige desplegar el front.

| Respuesta | Campo nuevo | Tipo |
|---|---|---|
| `NovedadPsicologiaDto` (`GET /psicologia/novedades/{id}` y toda respuesta que la devuelva) | `intentosMaximo` | entero |
| `BandejaPsicologiaItemDto` (`GET /bandeja/psicologia`) | `intentosMaximo` | entero |

Son campos de solo lectura y opcionales para el front: **hoy no los lee**. Cuando existan, el front los usará y la bandera
`cierreQuintoIntento` se podrá retirar.

---

## Pregunta abierta para producto (no bloquea el pedido)

Si el **quinto intento es un contacto efectivo con atención concertada** y la persona no llega a la cita, ya no quedan intentos y la
novedad sigue pendiente. Con 9 intentos el caso era el mismo en el noveno, pero ahora se alcanza antes. Opciones: permitir intentos
adicionales después de un contacto efectivo, o dar a la profesional un cierre manual de la novedad. Hoy no existe ninguna de las dos.

## Qué cambió en el front

- Regla única: `maximoIntentosContacto()` en `src/app/linea-alma/psicologia/dominio/protocolo-intentos.ts` (5 con la bandera, 9 sin
  ella). La usan la pantalla de intentos, la bandeja y el servidor simulado.
- La pantalla muestra el contador `n/5`, el botón «Registrar intento n de 5» y, al abrir el quinto, el aviso de que es el último y
  que sin contacto la novedad se cierra por «No contacto».
- Los textos ya no llevan el número fijo.
- Datos de prueba: la persona `CC 1000000007` queda a un intento del cierre (4 intentos con máximo 5).
