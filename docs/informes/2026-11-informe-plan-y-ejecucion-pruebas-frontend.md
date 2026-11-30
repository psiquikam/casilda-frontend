# INFORME DE PLAN Y EJECUCIÓN DE PRUEBAS FRONT-END

**Proyecto:** Sistema CASILDA  
**Responsable de las actividades reportadas:** **Hinara Pastora Sánchez Mata**  
**Período:** **1 al 29 de noviembre de 2026**  
**Fecha de ejecución consolidada:** 29 de noviembre de 2026  
**Rama y commit probados:** `feature/07/020/casilda/seguridad-personas-y-bienes` (`bc7d4dc`)  
**Entorno:** Windows 11, Angular 21.2.25, Karma, Jasmine, ChromeHeadless 158 y Node.js 24.18.0  

---

## 1. Objetivo y alcance

Este informe registra las pruebas modificadas o incorporadas por Hinara y la ejecución de los controles técnicos sobre la rama de cierre, que contiene `main` más el registro de solicitud de SPyB.

La cifra de 796 pruebas corresponde a la suite completa del proyecto. Se utiliza como evidencia de regresión, pero no implica que Hinara haya escrito la totalidad de la suite.

---

## 2. Plan de pruebas del período

| Nivel | Qué se cubre | Estado |
|---|---|---|
| Unitarias | Reglas puras, permisos, guards, interceptores, componentes y servidor simulado. | Ejecutado. |
| Técnicas | Lint, accesibilidad estática, build y auditoría de dependencias. | Ejecutado. |
| Integración con backend | Flujos de extremo a extremo contra QA. | No ejecutado; faltan servicios. |
| Usabilidad y aceptación | Recorridos con usuarios y equipo QA. | No ejecutado. |

---

## 3. Cambios de pruebas realizados por Hinara

Durante noviembre se intervinieron **21 archivos de pruebas**: 13 nuevos y 8 existentes. En los cambios se agregaron **138 casos** (`it`).

### Archivos nuevos

| Archivo | Casos | Qué verifica |
|---|---:|---|
| `aph.handlers.spec.ts` | 50 | Comportamiento del servidor simulado de APH. |
| `alma-permisos.spec.ts` | 11 | Matriz de permisos por rol. |
| `registro-solicitud-spyb.component.spec.ts` | 11 | Registro de solicitud y canal virtual. |
| `alma-mock.interceptor.spec.ts` | 8 | Interruptor entre simulación y servicio real. |
| `alma-error.spec.ts` | 7 | Traducción de errores a mensajes. |
| `alma-contrato.interceptor.spec.ts` | 6 | Compatibilidad con el contrato del backend. |
| `alerta-seguimiento.component.spec.ts` | 5 | Alerta de seguimiento activo. |
| `paso-derivacion.component.spec.ts` | 5 | Paso de derivación. |
| `notas-timeline.component.spec.ts` | 5 | Línea de tiempo de notas. |
| `alma-permiso.guard.spec.ts` | 5 | Protección de rutas. |
| `documento-identidad.spec.ts` | 4 | Reglas del documento de identidad. |
| `caracterizacion-campos.spec.ts` | 4 | Campos de caracterización. |
| `spyb-aviso-demo.component.spec.ts` | 2 | Aviso de datos de demostración. |

### Archivos actualizados

- `register.component.spec.ts`
- `dashboard-revisor.component.spec.ts`
- `formulario-acompanamiento.component.spec.ts`
- `formulario-anonimo.component.spec.ts`
- `modal-detalle-solicitud.component.spec.ts`
- `dashboard-por-rol.spec.ts`
- `psicologia.handlers.spec.ts`
- `environments.spec.ts`

---

## 4. Ejecución de pruebas unitarias

Comando:

```powershell
npm run test:ci
```

| Indicador del repositorio completo | Valor |
|---|---:|
| Pruebas ejecutadas | 796 |
| Pruebas aprobadas | 796 |
| Pruebas fallidas | 0 |
| Tasa de aprobación | 100 % |
| Cobertura de declaraciones | 63,92 % (5.976/9.349) |
| Cobertura de ramas | 49,63 % (2.496/5.029) |
| Cobertura de funciones | 57,12 % (1.423/2.491) |
| Cobertura de líneas | 64,86 % (5.432/8.374) |

Referencia del informe de octubre: 370 pruebas y 51,75 % de líneas. El crecimiento del repositorio incluye trabajo de todo el equipo.

---

## 5. Controles técnicos ejecutados

| Control | Comando | Resultado |
|---|---|---|
| Linteo | `npm run lint` | 0 errores y 277 advertencias (tope configurado: 299). |
| Accesibilidad estática | `npm run a11y:audit` | Control aprobado. |
| Regla propia de accesibilidad | `npm run a11y:rules` | Pruebas superadas. |
| Build productivo | `npm run build` | Exitoso; 1,16 MB bruto y 264,57 kB estimados. |
| Dependencias productivas | `npm run audit:prod` | 0 vulnerabilidades. |

---

## 6. Auditoría de accesibilidad

| Regla | Resultado del repositorio |
|---|---:|
| Botones de ícono sin nombre | 0 de 101 |
| Íconos sin `aria-hidden` | 43 |
| Filtros sin etiqueta | 0 |
| `outline: none` sin reemplazo | 0 |
| Rutas sin título (según la auditoría) | 0 de 26 |
| `console.error` / `console.warn` | 1 |
| Usos de paleta heredada | 0 |
| Fuentes menores a 14 px | 18 |
| Archivos SCSS con colores literales | 32 de 101 |

De los 43 íconos sin `aria-hidden`, **42 están en cinco plantillas de SPyB** (bandeja del analista 12, detalle 11, Central 8, ejecución de orden 6 y reporte de vigilancia 5) y 1 en la ventana de confirmación. Es deuda introducida o tocada en el período y queda pendiente de corrección. La auditoría no la trata como bloqueante.

---

## 7. Integración continua

El pipeline versionado (`frontend-ci.yml`) se ejecuta en cada PR y en `main`. Las ejecuciones consultadas del 24 al 26 de noviembre finalizaron correctamente, incluida la del PR #45.

---

## 8. Hallazgos y pendientes

1. La cobertura de ramas, 49,63 %, debe seguir aumentando.
2. En SPyB solo el registro de solicitud y el aviso de demostración tienen pruebas unitarias; las demás pantallas y servicios no.
3. Buena parte de las pruebas de APH verifica el servidor simulado; no sustituye la prueba contra el backend real.
4. Permanecen 277 advertencias de ESLint (267 en octubre).
5. Cuatro especificaciones de la suite emiten advertencia por no contener expectativas explícitas.
6. Una prueba de imágenes produce respuestas 404 sobre un recurso ficticio.
7. Quedan los hallazgos de accesibilidad de la sección 6.
8. Las validaciones de usabilidad y aceptación con usuarios requieren actas y no se presentan como ejecutadas.

---

## 9. Conclusión

Los cambios de noviembre quedaron acompañados por pruebas en 21 archivos y fueron validados mediante la suite completa: 796/796 pruebas aprobadas, build exitoso, 0 errores de lint y 0 vulnerabilidades productivas. Los principales pendientes son la cobertura de SPyB, las pruebas de extremo a extremo y las pruebas con usuarios.
