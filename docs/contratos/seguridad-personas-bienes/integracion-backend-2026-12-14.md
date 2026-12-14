# SPyB — Integración front ↔ back (`main` de ambos, 2026-12-14)

Rama del front: `feat/12/023/casilda/spyb-integracion-backend`. Backend contrastado en `origin/main` (`44f24ce`) y en el OpenAPI de QA,
que ya publica los 14 endpoints de `/seguridad/**`.

## Qué quedó conectado (interruptor en `false` en `environment.ts`)

| Grupo (`seguridadPyB.mocks`) | Endpoints del backend | Uso en el front |
|---|---|---|
| `registros` | `POST/GET /seguridad/registros`, `GET .../{id}`, `POST .../{id}/evidencias` (multipart `archivos`), `GET .../{id}/evidencias/{idEvidencia}` | «Registro de actuación» de la Central, reporte de vigilancia (ahora sube los archivos), «Mis reportes», ficha con descarga de adjuntos |
| `bandejaAnalista` | `GET /seguridad/analista/conteos` y `/bandeja`, `GET /seguridad/casos/sugerencias-vinculacion`, `POST .../observaciones`, `vincular-caso`, `declarar-independiente`, `solicitar-subsanacion`, `crear-caso` | Consola del analista y detalle |
| `solicitudes` | `POST /solicitudes/acompanamiento` (rol `SPB_*` la marca como SPyB), `GET /seguridad/solicitudes-acompanamiento`, `PATCH .../{id}/asignacion` | «Registro de solicitud» y pestaña «Solicitudes» |

## Cambios de comportamiento que el front tuvo que absorber

- **`crear-caso` ya no devuelve un caso:** deja el registro en `CASO_SOLICITADO` con `idSolicitud`/`codigoSolicitud`; el Equipo de Atención abre el caso
  por su flujo y `idCaso` aparece después. La ficha muestra la solicitud y ya no ofrece crear otro caso ni vincular. El mock se alineó.
- **Evidencias del reporte de vigilancia:** antes solo viajaban los nombres. Ahora `POST /registros` y luego `POST .../evidencias`; si la segunda falla,
  el reporte queda creado y se avisa para adjuntar después (solo lo puede hacer quien lo registró).
- **`/registros/restringido` no existe:** el reporte de vigilancia usa `POST /registros`. El backend solo conoce los roles `SPB_ANALISTA`, `SPB_COORDINACION`,
  `SPB_CENTRAL` y `ADMIN`; **`SPB_VIGILANTE` no está mapeado** y recibiría 403.
- **Motivo de «actuación independiente»** y de la subsanación: el servidor exige 10–4000 caracteres.

## Sigue simulado (no existe en el backend)

`medidas` (`GET /consultas/medida-activa/{documento}`), `ordenes`, `camaras`, `remisiones` (incluye el envío a Línea Alma de la Central e informes de
acompañamiento) e `indicadores`. En producción esos grupos van en `false`, así que sus pantallas muestran error de red hasta que Backend las cree.
El conteo de esas pestañas llega en 0 desde `GET /seguridad/analista/conteos`, como declara el propio backend.

## Para probar con QA

1. Un usuario con rol `SPB_ANALISTA` o `SPB_CENTRAL` (el rol `ADMIN` ve todo pero no cuenta como actor SPyB al radicar solicitudes).
2. Central: registrar una actuación → verla en «Mis reportes» → abrirla desde la consola del analista (la primera apertura pasa a `EN_REVISION`).
3. Analista: observación, sugerencias por documento, vincular / crear caso / cerrar como independiente / pedir subsanación.
4. Solicitudes: radicar desde «Registro de solicitud», verla en la pestaña «Solicitudes» y asignar responsable.
