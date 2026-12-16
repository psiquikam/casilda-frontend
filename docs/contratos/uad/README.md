# Módulo UAD Equipos 3 y 4: contratos y guía técnica

**Estado (2026-12-15):**

- **Backend:** Entregas 1 a 3 en `main` (la 3 entró con el PR #24 del 2026-11-23). La Entrega 4 está en la rama `feat/12/023/casilda/uad-integracion`: roles de ADMIN y coordinación (P2), `estadoGestion` en la bandeja de casos, decisión y remisión registradas (P3), remisión a la Ruta (P5), límite de envíos de la NDA (429), `codigo: VALIDACION` en los 400, `nombreCompleto` y evento `EVIDENCIA_DESCARGADA`. Guías: `casilda-backend/docs/UAD_BACKEND_ENTREGA{1,2,3,4}.md`.
- **Frontend (misma rama):** un adaptador por puerto (`uad.adaptadores.{bandejas,radicacion,misReportes}`) y flag `uadBandejas` para `/uad`. Las pantallas ya consumen la Entrega 4 con HTTP y con mock.
- **Producción (decisión T8):** los tres puertos en `'http'`; `uadBandejas` encendido (se conserva lo que ya se veía); `uadQuejaAnonima` y `uadMisReportes` apagados hasta probarlos en QA. La demo sigue en mock.
- **Nada se ha probado de punta a punta** contra un servidor desplegado.
- **Sin implementar:** carga de evidencias (D-UAD-09) y recepción de las remisiones a la Ruta en los módulos destino.

| Documento | Para qué |
|---|---|
| [`openapi-uad.yaml`](openapi-uad.yaml) | **Fuente de verdad** de los contratos (OpenAPI 3.0.3). Cada operación lleva `x-estado` y `x-entrega`. |
| [`AUDITORIA_UAD.md`](AUDITORIA_UAD.md) | **Histórico.** Diagnóstico de los dos repositorios al 2026-11-14, antes de que existiera el backend UAD. No describe el estado actual. |
| [`MATRIZ_CONTRATOS_UAD.md`](MATRIZ_CONTRATOS_UAD.md) | Requisito → UI → tipo/schema → endpoint → estado, y mapeo contrato → TS → puerto → adaptadores. |
| [`DECISIONES_PENDIENTES_UAD.md`](DECISIONES_PENDIENTES_UAD.md) | D-UAD-01…32: impacto, fuente, decisión provisional y quién valida. |

## 1. Arquitectura

```text
Página / componentes (src/app/uad/paginas, componentes)
  → UadFacade (servicios/uad.facade.ts)            orquesta; sin reglas de negocio
  → UadApiPort (contratos/uad-api.port.ts)         una función por operationId
      ├─ UadHttpAdapter (infraestructura/uad-http.adapter.ts)   {apiBaseUrl}/uad/...
      └─ UadMockAdapter (infraestructura/mock/)                 servidor simulado en memoria
```

Fuera de las rutas `/uad` hay dos puertos más, cada uno con su adaptador HTTP y mock y su propio proveedor:

| Puerto | Ruta | Quién lo usa | Proveedor |
|---|---|---|---|
| `UadRadicacionPort` | `/uad/queja-anonima` (pública) | Cualquier persona, sin sesión | `provideUadRadicacion()` |
| `UadMisReportesPort` | `/mis-reportes` («Mis reportes disciplinarios») | Quien radicó un reporte (rol USUARIO) | `provideUadMisReportes()` |

Los tres mocks comparten `UadMockStore`: la queja anónima llega a la bandeja NDA, y la solicitud de información y su respuesta viajan entre la evaluación y «Mis reportes».

- `contratos/uad-api.types.ts` es el espejo del OpenAPI. Si cambia uno, cambia el otro en el mismo commit.
- `dominio/` tiene reglas puras: competencia por equipo y validación de la decisión. Las usan la UI y el mock. **El servidor las aplica por su cuenta** (`UadCompetencia`, `UadDecisionValidator`, `UadCatalogoActuaciones`); si cambia una regla, cambia en los dos lados.
- Ambos adaptadores entregan los errores como `ErrorUad` (`infraestructura/uad-error.ts`), leído del `ErrorResponse` real del backend.
- El puerto se provee en las rutas `/uad` (`provideUadApi()` en `routes.ts`), no en la raíz.
- `dominio/contexto-uad.ts` lee `GET /uad/contexto` para decidir qué se muestra: lectura global (coordinación o ambos equipos) y solo consulta (coordinación). No autoriza: el servidor responde 403 `SIN_PERMISO` a toda escritura de la coordinación.

## 2. Ejecutar la interfaz

```powershell
npm start          # http://localhost:4200
```

1. Inicie sesión con un usuario **ADMIN** (QA) o, en modo demostración, con la cuenta de prueba ADMIN.
   Los roles `UAD_*` los crea `database/uad_modulo_entrega1.sql` en el backend, pero el script no los asigna a nadie: cada usuario real se asigna aparte en `usuariorol`.
2. Abra el menú **UAD Equipos 3 y 4 → Noticias disciplinarias** (`/uad/noticias`).
3. En la franja **"Datos de demostración"**:
   - **Actuar como**: por defecto ADMIN actúa con ambos equipos, como en el servidor. Elija «Solo Equipo 3» o «Solo Equipo 4» para ver la bandeja de cada uno.
   - Para ver la coordinación en solo lectura, entre con una cuenta con el rol `UAD_COORDINACION`.
   - **Simular fallo del servidor** fuerza un error 500 en la próxima consulta.
4. Escenarios sembrados (todos ficticios):

| Consecutivo | Escenario |
|---|---|
| `NDI-2026-000141` | Docente (Equipo 3). Tiene casos en otros actores: sirve para probar la vinculación. |
| `NDI-2026-000142` | Estudiante (Equipo 4). |
| `NDI-2026-000143` | "No sé": visible a ambos equipos. Clasifíquela para ver cómo sale de la bandeja del otro equipo. |
| `NDI-2026-000144` | Remitida por el Equipo de Atención con ID de caso: se conserva. |
| `NDI-2026-000145` | Subsanación vencida: no se cierra sola. Pruebe "Simular respuesta del reportante". |
| `NDI-2026-000146` | Revisión concurrente. |
| `NDI-2026-000147` | "No tiene vínculo". |
| `NDI-2026-000140` | Inhibitoria: muestra la decisión registrada con causal y justificación (P3). |
| `NDI-2026-000139` | Admitida. |
| `NDA-2026-000020` a `000022` | Anónimas, visibles a ambos equipos. `000020` muestra una remisión por competencia registrada. |

5. En la evaluación, **"Simular que otra persona modifica la noticia"** hace que la siguiente acción reciba el aviso de conflicto (409).
6. Casos sembrados (menú **Casos UAD**, `/uad/casos`):

| ID de caso | Escenario |
|---|---|
| `CAS-2026-000301` | Docente, instrucción con Equipo 3, sin expediente UAD: pruebe registrarlo, guardar actuaciones y "Finalizar etapa de instrucción". |
| `CAS-2026-000248` | Estudiante, instrucción con Equipo 4. |
| `CAS-2026-000302` | Administrativo, ya trasladado: decisión con Equipo 4. Su historial conserva lo hecho por Equipo 3. |
| `CAS-2026-000303` | Estudiante, ya trasladado: decisión con Equipo 3. |
| `CAS-2026-000304` | Gestión finalizada por remisión: no aparece en la bandeja activa. Con lectura global, filtre «Finalizados» para verla con su remisión registrada. |

   Para ver el traslado completo: con «Solo Equipo 3» finalice la instrucción de `CAS-2026-000301`, que sale de su bandeja; cambie a «Solo Equipo 4» y aparece en decisión.
   Para la remisión a la Ruta: en «Gestionar caso», «Acciones permanentes» → «Remisión a otro actor de la Ruta». El caso sigue activo y la remisión aparece en la lista con «Pendiente de recepción».
7. «Mis reportes disciplinarios» (`/mis-reportes`, rol USUARIO; un ADMIN entra por la URL). En el menú aparece en «Mis solicitudes», después de «Seguimiento de trámite» (decisión P1).
   - El mock trata como propias las NDI del formulario web con reportante; las NDA y `NDI-2026-000144` (remitida) no aparecen.
   - `CAS-DEMO-000145` tiene una solicitud de información vencida: se puede responder igual.
   - Para ver el ciclo completo: en la evaluación de una NDI use «Solicitar información adicional»; abra «Responder como reportante en "Mis reportes disciplinarios"» en la franja de demostración, responda y vuelva a la evaluación: la respuesta aparece en la tarjeta de la solicitud. El atajo solo aparece si `misReportes` también está en mock.
8. Queja anónima (`/uad/queja-anonima`, **sin iniciar sesión**). También se llega desde el formulario general, paso del presunto agresor, junto a la selección de ruta. Al enviarla aparece un consecutivo `NDA-…`; inicie sesión como ADMIN y la verá en la pestaña NDA de la bandeja. El store del mock es único en la aplicación para que esto funcione. Se reinicia al recargar.

## 3. Alternar mock ↔ HTTP

Un adaptador por puerto en `src/environments/environment*.ts` (decisión T8), para retirar los mocks flujo por flujo:

```ts
uad: {
  adaptadores: {
    bandejas: 'http',      // UadApiPort: contexto, noticias, evaluación, maestros y casos (/uad)
    radicacion: 'http',    // UadRadicacionPort: queja anónima NDA (/uad/queja-anonima)
    misReportes: 'http'    // UadMisReportesPort: «Mis reportes disciplinarios» (/mis-reportes)
  }
}
```

Lo que se ve lo deciden los flags `features.uadBandejas` (ruta `/uad` y menú), `uadQuejaAnonima` y `uadMisReportes`.

| Entorno | Adaptadores | `uadBandejas` | `uadQuejaAnonima` | `uadMisReportes` |
|---|---|---|---|---|
| Desarrollo (`environment.ts`) | mock | sí | sí | sí |
| Producción (`environment.prod.ts`) | http | sí | no | no |
| Demo (`environment.demo.ts`) | mock | sí | sí | sí |

**Vista previa de demostración en Vercel:** `npm run deploy:vercel:demo` compila con `--configuration production,demo`
(`environment.demo.ts`, que hereda de producción y solo simula la UAD, Línea Alma y Seguridad) y sube una vista previa al proyecto
`casilda-preview`. Se entra con un usuario ADMIN real de QA. `npm run build`, `deploy:vercel:preview` y `deploy:vercel` no cambian.

No hay que tocar componentes. **Nunca desplegar con `'mock'`**: `environments.spec.ts` falla si producción simula algún puerto.

Para que `'http'` responda, el servidor de ese entorno necesita:

1. El WAR con el módulo UAD desplegado (Entregas 1 a 3 en `main`; la 4 en la rama de integración).
2. Los SQL `database/uad_modulo_entrega{1,2,3,4}.sql`: crean los roles y registran las rutas en `endpoint` / `endpointrole`.
3. Usuarios con `UAD_EQUIPO_3`, `UAD_EQUIPO_4` o `UAD_COORDINACION` (los scripts no asignan roles a nadie). Con la Entrega 4, ADMIN ve ambas bandejas y actúa con los dos equipos, y la coordinación consulta todo sin escribir.

Si falta alguno, el servidor responde 403 o 404 y la UI muestra sus estados de error. La franja «Datos de demostración» y el selector «Actuar como» solo existen con `'mock'`.

## 4. Generación de tipos desde OpenAPI

El proyecto no genera clientes. Cuando Backend publique la spec real (springdoc, `/api/v1/api-docs`):

1. `npx openapi-typescript <url-o-archivo> -o src/app/uad/contratos/uad-api.generated.ts`. Es una dependencia de desarrollo; agregarla solo con aprobación.
2. `uad-api.types.ts` pasa a reexportar alias de los tipos generados. El puerto y los componentes no cambian.
3. Se compara la spec generada con `openapi-uad.yaml` y cada diferencia se registra en `DECISIONES_PENDIENTES_UAD.md`.

## 5. Pruebas

```powershell
npm run test:ci                      # suite completa
npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/uad/**/*.spec.ts'
npm run lint
npm run a11y:audit
```

Qué cubren:
- `dominio/*.spec.ts`: competencia y reglas de la decisión.
- `infraestructura/mock/uad-mock.adapter.spec.ts`: visibilidad por equipo, NDA, coordinación en solo lectura, ADMIN con ambos equipos, `estadoGestion`, identificadores, decisiones y su registro, remisión a la Ruta, 409, reclasificación e historial append-only.
- `infraestructura/uad-http.adapter.spec.ts`: rutas, verbos, parámetros (`sort`, `fase`, `estadoGestion`) y traducción de errores contra el contrato, incluidos `GET /uad/contexto` y `Retry-After`.
- `uad.providers.spec.ts`: un adaptador por puerto, flag `uadBandejas` y protección de rutas.
- `dominio/contexto-uad.spec.ts` y `dominio/remision-ruta.spec.ts`: lectura del contexto y reglas de la remisión a la Ruta.
- Páginas: bandeja, evaluación, casos, queja anónima y «Mis reportes» (listado y detalle).
- `dominio/mis-reportes.spec.ts` e `infraestructura/uad-mis-reportes.adapters.spec.ts`: reglas de la respuesta, textos para la persona usuaria, rutas HTTP y reglas del mock (dueño, 404, doble respuesta).
- `services/auth.service.spec.ts`: roles UAD.

**Pruebas del servidor:** el filtro por equipo, fase y recurso se prueba en el backend (`UadIntegrationTest`, que requiere Docker): por ejemplo, Equipo 4 pide `GET /uad/noticias/{id}` de una NDI docente y recibe 404. Ocultar algo en el frontend no es un control de seguridad.

**Pendiente:** prueba de punta a punta del frontend con `'http'` contra un servidor con el módulo UAD. Las pruebas de `uad-http.adapter.spec.ts` validan el contrato escrito, no el servidor.

## 6. Campos de fecha

Los campos de fecha del módulo usan el calendario de Material (`matDatepicker`), que se abre al hacer clic en el campo o en su ícono. Quien navega con teclado puede escribir la fecha como `dd/mm/aaaa`.

| Campo | Página | Límite |
|---|---|---|
| Recibida desde / Recibida hasta | `bandeja-noticias` | Cada uno acota al otro. |
| Fecha límite para responder | `evaluacion-noticia` (Solicitar información) | Desde mañana. |
| Fecha de remisión | `evaluacion-noticia` y `gestionar-caso` | Hasta hoy. |

- El calendario entrega un `Date`. `fechaContrato()` (`dominio/decision-evaluacion.ts`) lo convierte al `YYYY-MM-DD` local del contrato, sin corrimiento de zona horaria. Los límites salen de `inicioDelDia()`.
- El formato visible (`dd/mm/aaaa`) y el idioma vienen de `CustomDateAdapter` y `MAT_DATE_LOCALE`, provistos en `app.config.ts`. Las pruebas de página usan `provideNativeDateAdapter()`.
- El módulo UAD no tiene campos de hora. Si se agrega uno, usar `mat-timepicker` de Material con el mismo patrón.
## 7. Plan de las siguientes entregas

**Entregas 1 a 3:** hechas en el frontend y en el backend (`main`). **Entrega 4:** hecha en la rama `feat/12/023/casilda/uad-integracion` de los dos repositorios.

Orden para retirar los mocks en QA (diagnóstico del 2026-12-15, sección 7), cada flujo con su interruptor:
1. Bandejas y evaluación (`bandejas`, `uadBandejas`).
2. Casos (mismo puerto).
3. «Mis reportes disciplinarios» y la respuesta a la subsanación (`misReportes`, `uadMisReportes`).
4. Queja anónima NDA (`radicacion`, `uadQuejaAnonima`), al final porque es pública y depende del límite de envíos y de la política de IP en el proxy.

**Pendiente:** prueba de punta a punta en QA con una cuenta de cada rol; recepción de las remisiones a la Ruta en Equipo de Atención, Línea Alma y Seguridad; carga de evidencias (D-UAD-09); pregunta de vinculación de 10 opciones en el formulario general (D-UAD-05); servicio de notificaciones (D-UAD-10).
