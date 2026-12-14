# Línea Alma Psicología: contrato del Formulario Violeta (front con mocks)

> **Vigencia (2026-12-14):** propuesta para la fase 3 (banderas apagadas en producción). Tres correcciones: el código de «no acepta» vuelve a ser `SIN_DECISION` en ambos lados (lo que dice la sección de diferencias sobre `NO_ACEPTA_NO_DECIDE` ya no aplica); la discapacidad es el arreglo `persona.discapacidades` (BE-PP-01); y los vínculos del agresor son 15 en el código de ambos lados, no 18, sin que producto haya resuelto la diferencia. Índice de vigencia y contrato vigente: `README.md`, sección 0.

**Fecha:** 4 de diciembre de 2026
**Rama:** `fix/07/21/casilda/ajustes-form-psicologia`
**Origen:** `plan-formulario-violeta-pendientes-psicologia-2026-12-04.md` (Parte A, fases F0 a F7; Parte B, contrato propuesto).
**Estado:** implementado en el front contra el servidor simulado. El backend no tiene nada de esto. Es una propuesta para que Backend la revise.

## 1. Qué quedó hecho

El primer contacto de Psicología crece de 6 a 9 pasos y el panel de remisiones suma la sección de especialistas. Todo va detrás de cuatro banderas en `environment.lineaAlma.bloques`, encendidas en desarrollo y en la demo y **apagadas en producción**. Con las banderas apagadas la pantalla, el cuerpo enviado y el contrato son los de antes; lo fijan las pruebas de `psicologia.handlers.spec.ts`, que corren sin bloques.

| Bandera | Qué enciende | Fase |
|---|---|---|
| `caracterizacionAmpliada` | 16 campos nuevos de la persona, solo en Psicología | F2 |
| `violencias` | Pregunta de entrada, tipología, contexto de los hechos, vínculos del presunto ofensor y el nombre «Componentes de atención» | F3 |
| `evaluacion` | Antecedentes, diagnóstico principal, tipo de diagnóstico y análisis | F4 |
| `remisionEspecialistas` | Especialistas por convenio con Bienestar y «¿cuál?» en la ruta externa | F5 |

Pasos con todas las banderas: Consentimiento, Caracterización, Valoración de riesgo, Componentes de atención, Violencias, Contexto de los hechos, Presunto ofensor, Evaluación, Plan/acuerdos/control. Contexto y Presunto ofensor solo aparecen si la atención está relacionada con violencias.

## 2. Verificación previa (F0)

Hechos comprobados en el código antes de construir:

- La clave real del presunto agresor es `presuntoAgresor` (`PresuntoAgresorDto` en `alma-psicologia-dto.ts` y `ValidacionPrimerContactoPsicologia` en el backend). El plan la daba como provisional.
- El backend valida con lista cerrada (`comprobarObjeto`): un campo desconocido es `400`. Por eso cada bloque viaja solo con su bandera y `almaContratoInterceptor` lo retira como segunda barrera.
- `CaracterizacionFormComponent` lo comparten APH (`nueva-atencion`), `datos-persona` y el primer contacto. No tenía visibilidad por perfil; se agregó (`perfil`, por defecto `APH`).
- `DESTINOS_SIN_DERIVACION` usaba `SIN_DECISION`; el backend usa `NO_ACEPTA_NO_DECIDE`. Se alineó.
- El backend no tiene `/alma/casos/*`. La lectura del registro (F6) funciona solo contra el mock.

## 3. Contrato implementado en el mock

### 3.1 `POST /alma/psicologia/novedades/{id}/primer-contacto`

Forma del cuerpo: la del §6.1 del plan, sin cambios de nombres. Tipos en `alma-psicologia-dto.ts` (`PrimerContactoRequestDto`, `TipologiaViolenciaDto`, `ContextoHechosDto`, `EvaluacionDto`) y `alma-dto.ts` (`PersonaAtencionDto`).

Qué envía el front según la respuesta a la pregunta de entrada:

| `relacionadaConViolencias` | `tipologiaViolencias` | `contextoHechos` | `presuntoAgresor` |
|---|---|---|---|
| `true` | Lista con al menos un tipo | Objeto, o `null` si no se diligenció | Objeto, o `null` si no se diligenció |
| `false` | No se envía | No se envía | `null` |

Reglas que valida el mock (`mocks/violeta.validacion.ts`), todas del §6.2 del plan:

| Campo | Regla | Respuesta |
|---|---|---|
| Cualquier clave desconocida, en el cuerpo, `persona`, `presuntoAgresor`, `contextoHechos` o `evaluacion` | Lista cerrada | `400`, «Campo no permitido.» |
| Bloque con su bandera apagada | Sus claves son desconocidas | `400` |
| `relacionadaConViolencias` | Obligatorio (booleano) con la bandera `violencias` | `400` |
| `tipologiaViolencias` | Con `true`, al menos un tipo; tipo del catálogo y sin repetir; cada subtipo pertenece al tipo; `NO_APLICA` va solo | `400` |
| `tipologiaViolencias`, `contextoHechos`, `presuntoAgresor` | Con `false` no pueden llegar | `400` |
| `contextoHechos.actividadMisional` | Obligatorio solo si `enActividadMisional` es `true`; si no, no puede llegar | `400` |
| `presuntoAgresor.vinculoOtro` | Obligatorio (3 a 100) solo si `vinculo` es `OTRO` | `400` |
| `persona.telefonoAdicional` | `^\+?\d{7,15}$` | `400` |
| `persona.direccion`, `persona.barrio` | Máximo 150 y 80 | `400` |
| `persona.municipio`, `persona.programa` | Pertenecen a `departamento` y a `unidadAcademica` | `400` |
| `persona.sede`, `unidadAcademica`, `programa` | No llegan si el vínculo es `EXTERNO` o `SIN_VINCULO` | `400` |
| `persona.discapacidades` | **Desde el 2026-12-11 es una lista** (`string[]`, reemplaza a `persona.discapacidad`): códigos del catálogo, sin repetir, y `SIN_DISCAPACIDAD` va solo. Ver BE-PP-01 en `pedidos-backend-postrevision-2026-12-11.md` | `400` |
| `persona.discapacidadOtra` | Obligatorio (3 a 100) solo si `discapacidades` incluye `OTRA` | `400` |
| `persona.correoInstitucional` | Clave válida de `persona` (el front la envía siempre, con `null` si está vacía). Máximo 150 y dominio `udea.edu.co`. Ver BE-PP-02 | `400` |
| Campos codificados | Código activo de su catálogo | `400` |
| `dimensiones` | Códigos del catálogo, sin repetidos | `400` |
| `evaluacion.antecedentes`, `evaluacion.analisis` | 10 a 4000 si llegan | `400` |
| `evaluacion.diagnosticoPrincipal` | Código del catálogo CIE-10 | `400` |
| `evaluacion.tipoDiagnostico` | Obligatorio solo si hay diagnóstico; sin diagnóstico no puede llegar | `400` |

La edad se calcula en pantalla y no se envía.

### 3.2 `GET /alma/diagnosticos?q=&limite=` (nuevo, propuesto)

Búsqueda por código o nombre, sin distinguir tildes ni mayúsculas. `q` de al menos 2 caracteres (`400` si no). `limite` entre 1 y 50, por defecto 10. Responde `[{ "codigo": "Z733", "nombre": "..." }]`. El mock sirve 8 códigos de demostración; no es el catálogo oficial.

### 3.3 Catálogos

Todos por `GET /alma/catalogos/{nombre}`. `ItemCatalogo` gana dos atributos opcionales: `padre` (municipio de un departamento, programa de una unidad, subtipo de un tipo) y `grupo`.

| Catálogo | Fuente | Uso |
|---|---|---|
| `discapacidades` (15), `tipos-violencia` (6), `subtipos-violencia` (27), `vinculos-agresor-udea` (14) | Anexo A del plan | Definitivos según el formulario |
| `dimensiones-salud-mental` | 18 componentes de atención (A.5) | Reemplaza «Dimensión 1…15» |
| `vinculos-agresor` | 18 opciones (A.7), con los códigos del backend donde ya existen | |
| `destinos-internos` | 7 instancias + 5 especialistas con `grupo: CONVENIO_BIENESTAR` | |
| `sexos`, `orientaciones-sexuales`, `estados-civiles`, `escolaridades`, `regimenes-salud`, `eps`, `departamentos`, `municipios`, `sedes`, `unidades-academicas`, `programas`, `ambitos-hecho`, `lugares-ocurrencia`, `actividades-misionales`, `tipos-diagnostico` | **Provisionales** (A.11: el formulario no trae la lista) | Valores de demostración; las EPS, unidades y programas son ficticios |

De los 27 subtipos de violencia psicológica, 8 llevan `grupo: NUEVAS_TECNOLOGIAS` y se muestran bajo un subtítulo. Los otros cinco tipos no tienen subtipos: el componente los mostrará cuando el catálogo los traiga.

### 3.4 Remisiones

- **Especialistas por convenio:** remisión interna normal (`POST /alma/derivaciones/internas`) con un destino del grupo `CONVENIO_BIENESTAR`. Elegir varios crea una remisión por cada uno. Sin la bandera, el mock responde `400`.
- **Ruta externa:** `POST /alma/rutas-externas` admite `entidadOtra` (3 a 100), obligatorio solo si `entidad` es `OTRA`. Con otra entidad no puede llegar. Sin la bandera es campo desconocido (`400`). La respuesta lo devuelve.

### 3.5 Lectura: `GET /alma/casos/{numeroCaso}`

Devuelve además `primerContacto`: la misma forma del envío sin `version` ni `vincularA`, más `fechaRegistro`, `autor` y `diagnosticoPrincipalNombre`. El expediente lo muestra en «Registro del primer contacto», solo lectura, solo los bloques diligenciados y solo con el permiso `alma.notasClinicas.consultar`. El PDF de demostración incluye los mismos bloques.

## 4. Diferencias frente al plan

Decisiones tomadas al implementar. Ninguna cambia nombres de campos del §6.

1. **Tres campos de `extensiones`.** El plan pedía pasarlos a `caracterizacionAmpliada`. Se dejaron visibles si `extensiones` está encendida **o** si es Psicología con `caracterizacionAmpliada`. Pasarlos del todo le quitaba a APH tres campos que producto pidió en la revisión de flujos.
2. **Rutas externas: 16 opciones, no 15.** Se conservó `PROCURADURIA`, que APH usa y no está en A.10. Falta que producto diga si sale.
3. **Códigos de las líneas 123.** Se conservaron los del front para no romper `DESTINOS_PELIGRO_INMINENTE`. Hay que confirmarlos contra el catálogo del backend.
4. **Teléfono adicional.** El formulario valida 7 a 12 dígitos, como el teléfono principal de hoy. El plan dice `^\+?\d{7,15}$`, que es lo que valida el mock. Es más estricto el front; no produce rechazos.
5. **`GET /alma/diagnosticos`.** El plan dejaba el servicio «listo para un endpoint»; se propuso la ruta y la forma del §3.2.
6. **Lectura.** Se agregaron `fechaRegistro`, `autor` y `diagnosticoPrincipalNombre` a `primerContacto` para no hacer otra consulta.
7. **`entidadOtra`** quedó bajo la bandera `remisionEspecialistas`. El plan no le asignaba bandera.
8. **Aviso de bandeja.** El texto «La remisión llega a la bandeja del módulo…» cambió para todos, sin bandera, porque prometía algo que el servidor no hace: «… tiene módulo en Casilda. La remisión queda registrada aquí; confirme con ese equipo que la recibió.» Aplica solo a Equipo de Atención, SPyB y UAD 3-4, como antes.
9. **Tipos con sí o no.** Se resolvió con una casilla por tipo: marcada es «sí», sin marcar es «no».
10. **Responder «No»** borra de la pantalla el contexto y el presunto ofensor ya escritos, además de no enviarlos.
11. **Un solo branch** con un commit por fase, en lugar de un PR por fase. La nota de F0 es el §2 de este documento.
12. **Campos de gestión por remisión:** no se construyeron, como indica el plan.

## 5. Para Backend

Además de la Parte C del plan (B-01 a B-16):

| Tema | Necesidad |
|---|---|
| Privacidad | La caracterización ampliada no debe volver en la atención de APH ni en `/alma/atenciones-aph/*`. El mock la guarda solo en el caso. |
| Privacidad | `primerContacto` en `GET /alma/casos/{n}` solo para quien tenga `alma.notasClinicas.consultar`. El mock no distingue roles; hoy lo controla la pantalla. |
| Diagnósticos | Endpoint de búsqueda del §3.2 y el catálogo CIE-10 vigente. |
| Catálogos | Atributos `padre` y `grupo` en los ítems. Listas oficiales de los 15 catálogos provisionales. |
| Persona | Con `caracterizacionAmpliada`, admitir también `fechaNacimiento`, `identidadGenero` y `vinculoUniversidad` en el primer contacto. |
| Vinculación | Si el primer contacto se vincula a un caso existente, definir qué pasa con el registro nuevo. El mock conserva el del caso. |
| Especialistas | Confirmar que exigen consentimiento como cualquier remisión interna. El front lo pide. |

## 6. Lo que no se verificó

- Nada se probó contra QA: el backend no tiene estos campos ni `/alma/casos/*`.
- No se hizo recorrido manual en el navegador. Hay pruebas unitarias del dominio, del mock, del interceptor y de la caracterización; no hay pruebas de componente del primer contacto ni del panel.
- Los catálogos provisionales y los textos de ayuda no están validados con el equipo de atención.
- El insumo `Formulario_VioletaTeOrienta.docx` no se usó ni entró al repositorio. La fuente fue el Anexo A del plan. Todos los datos de mock y de prueba son ficticios.
