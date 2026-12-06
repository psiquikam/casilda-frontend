# SPyB — Pedidos a Backend de la revisión del 4 de diciembre de 2026

Fuente: `REVISIÓN SEG PYB_04-12-2026.docx` y los mensajes del equipo del mismo día. El front ya implementó todo esto con el servidor simulado
(`environment.seguridadPyB.mocks`); este documento lista lo que Backend debe crear o cambiar para que funcione contra el servicio real.

## 1. Solicitudes de acompañamiento visibles para analista y Central

Hoy `POST /solicitudes/acompanamiento` solo alimenta la bandeja de reparto del Equipo de atención. Se necesita:

| Necesidad | Detalle |
|---|---|
| Listado | `GET /seguridad/solicitudes-acompanamiento` (paginado) para `SPB_ANALISTA`, `SPB_CENTRAL`, `SPB_COORDINACION` y ADMIN. Analista y Central ven **todas**, las de ambos. |
| Actor que la generó | Campo `registradaPor` con `CENTRAL`, `ANALISTA`, `COORDINACION` o `ADMIN` (+ nombre de usuario), tomado de la sesión, no del cuerpo. |
| Asignación | `PATCH /seguridad/solicitudes-acompanamiento/{id}/asignacion` con `nombreCompleto`, `cargo`, `correo`, `celular`. Puede hacerla la Central o el analista. |
| Permisos | Los roles SPyB hoy no pueden crear la solicitud (ya pedido en `contrato-registro-solicitud-canal-virtual.md`). |

## 2. Campos nuevos en la solicitud (`/seguridad/registro-solicitud`)

- `datosRemitente.relacionesConLaSituacion[]`: selección múltiple de 5 opciones (`CATALOGO_RELACION_REPORTANTE`).
- `datosRemitente.vinculoRolInstitucional` (9 opciones, `CATALOGO_VINCULO_ROL_REPORTANTE`) y `vinculoRolInstitucionalOtro` (obligatorio con «Otro»). **Reemplazan a `cargoId`**, que deja de ser obligatorio.
- `datosRemitente.correo` y `datosRemitente.telefono`: el reportante debe dejar al menos uno; ninguno es obligatorio por sí solo.

## 3. Registro de actuación (`POST /registros` y `/registros/restringido`)

- Nuevos `tipoRegistroCodigo`: `RONDA_RUTINARIA` y `ATENCION_SITUACION_REPORTADA`.
- `fechaHoraHechos` la escribe quien reporta; la fecha y hora de **registro** las asigna el servidor.
- `contrapartes`: `{ victima?, presuntoAgresor? }`, cada una con `encontrada` (bool), `datosCapturados` (bool) y datos opcionales. Se piden según el rol de la persona atendida (víctima → agresor; agresor → víctima; otro interviniente → ambas).
- `actuacion`: `descripcion`, `acompanamientoPreventivo`, `apoyoAdicional`, `informoCentral` (SI/NO/NO_APLICA), `tieneEvidencias`, `tiposEvidencia[]`, `camaras` (opciones en `OPCIONES_CAMARAS`) y evidencias adjuntas por `multipart` (máx. 5 archivos, 10 MB c/u, como el reporte de caso).
- `observacionesCentral`: texto libre de la Central.

## 4. Observaciones y creación de caso

- `POST /registros/{id}/observaciones` `{ texto, origen }`: **acumulativas**, nunca sobrescriben; cada una con autor y fecha. `GET /registros/{id}` las devuelve en `observaciones[]`.
- `POST /registros/{id}/crear-caso` `{ esVbg, categoriasViolencia[] }`: guarda la clasificación, crea el caso y deja el registro `VINCULADO_CASO`. Devuelve `idCaso`. `categoriasViolencia` usa `MODALIDADES_VIOLENCIA`, con selección múltiple.
- «Pendiente vinculación» solo debe ofrecerse si `sugerencias` (casos con esa identificación) no está vacía; el front ya lo condiciona.

## 5. Bandejas y consultas

- `GET /registros?pestana=TODOS`: todos los reportes y casos en cualquier estado.
- `GET /registros?propios=true`: lo registrado por el usuario en sesión (pestaña «Mis reportes» de la Central).
- `GET /informes-acompanamiento?idRegistro=`: lectura de los informes que diligencian los vigilantes al ejecutar las órdenes.
- Custodia de cámaras: confirmar que `PATCH` de custodia admite `referenciaArchivoInstitucional`, `estadoGestion`, `ubicacion` y `observaciones` (el front la exige con `EXTRAIDA_CUSTODIADA` y `ENTREGADA_AUTORIDAD`).

## 6. Central de monitoreo

- Debe poder **emitir órdenes de acompañamiento** (hoy solo el analista): permiso sobre `POST /ordenes-acompanamiento`.
- Envío a Línea Alma: `POST /remisiones` con `destino = LINEA_ALMA` permitido a `SPB_CENTRAL`, y que la novedad llegue a Línea Alma.
- Consultar sus propios casos y agregar seguimientos y solicitudes nuevas: ver §1 y §4.
