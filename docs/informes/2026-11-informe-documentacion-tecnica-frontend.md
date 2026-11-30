# INFORME DE DOCUMENTACIÓN TÉCNICA FRONT-END

**Proyecto:** Sistema CASILDA  
**Responsable de las actividades documentadas:** **Hinara Pastora Sánchez Mata**  
**Período:** **1 al 29 de noviembre de 2026**  
**Repositorio:** `psiquikam/casilda-frontend`  
**Stack verificado:** Angular 21.2.25, Angular Material 21.2.14, TypeScript 5.9.3, RxJS 7.8, Node.js 24.18.0 y npm 11.16.0  

---

## 1. Objetivo y alcance

Este informe documenta exclusivamente los cambios técnicos realizados por Hinara durante noviembre de 2026: módulos, componentes, servicios, contratos, configuración, herramientas y procedimientos de verificación. Las funcionalidades desarrolladas exclusivamente por otros integrantes no se presentan como autoría de Hinara.

---

## 2. Arquitectura intervenida

Se conservó la arquitectura Angular existente: componentes standalone, carga diferida por ruta, Angular Material, formularios reactivos, servicios con `HttpClient`, RxJS y configuración centralizada por ambiente. Los dos módulos nuevos se organizaron como carpetas de dominio independientes.

```text
src/app/
├── linea-alma/
│   ├── aph/                     Páginas, componentes y servicios de APH
│   ├── psicologia/              Ajustes sobre el submódulo existente
│   ├── shared/                  Tipos, permisos, HTTP, catálogos y componentes comunes
│   └── mocks/                   Servidor simulado
├── seguridad-personas-bienes/
│   ├── pages/                   Analista, Central, vigilancia y registro de solicitud
│   ├── components/              Ventanas de gestión e insignias
│   ├── services/                Cliente de API y servicios por dominio
│   ├── models/                  Modelos, DTO y catálogos
│   ├── shared/                  Validadores, directivas y aviso de demostración
│   └── mocks/                   Servidor simulado
└── core/forms/documento-identidad.ts   Reglas de documento compartidas
```

---

## 3. Reporte de casos e identidad

El commit `d2740c3` centralizó las reglas del documento de identidad en `core/forms/documento-identidad.ts`: longitud máxima según el tipo e impedimento de tarjeta de identidad en mayores de edad. Se agregaron fecha de nacimiento y ruta de activación al reporte, se igualó el paso «El caso» con la solicitud de acompañamiento y se normalizaron los textos visibles.

---

## 4. Línea Alma

### Rutas APH

| Ruta | Pantalla | Permiso |
|---|---|---|
| `/linea-alma/aph/nueva` | Registrar nueva atención | `alma.aph.crear` |
| `/linea-alma/aph/remisiones` | Remisiones recibidas | `alma.aph.bandeja` |
| `/linea-alma/aph/atenciones/:idAtencion` | Detalle de atención | `alma.aph.consultar` |

### Piezas principales

| Pieza | Función |
|---|---|
| `almaPermisoGuard` y matriz de permisos | Control de acceso por rol. |
| `AlmaApiClient` e `interpretarErrorAlma` | Acceso HTTP y mensajes de error no revictimizantes. |
| Servicios APH | Personas, atenciones, derivaciones, bandeja, contenciones y auditoría. |
| `PanelDerivaciones` | Rutas internas y externas, con novedades y cierre. |
| `EvidenciasAdjuntasComponent` y `EtiquetaCampoComponent` | Adjuntos y etiquetado uniforme de campos. |
| `almaContratoInterceptor` | Convierte nombres al formato del backend y retira campos que aún no admite. |

### Configuración

- `environment.lineaAlma.mocks`: interruptor por grupo de servicios; todos en `false` en producción.
- `environment.lineaAlma.extensiones`: `true` en desarrollo y demostración, `false` en producción; oculta los campos sin soporte en backend.

---

## 5. Seguridad a Personas y Bienes

### Rutas y acceso

| Ruta | Pantalla | Roles |
|---|---|---|
| `/seguridad/bandeja` | Consola del analista | ADMIN, SPB_ANALISTA, SPB_COORDINACION |
| `/seguridad/detalle/:id` | Detalle de actuación | ADMIN, SPB_ANALISTA, SPB_COORDINACION, SPB_CENTRAL |
| `/seguridad/central` | Central de monitoreo | ADMIN, COORDINADOR, SPB_CENTRAL, SPB_COORDINACION, SPB_ANALISTA |
| `/seguridad/reportar` | Reporte de vigilancia | ADMIN, SPB_VIGILANTE, SPB_CENTRAL, SPB_ANALISTA, SPB_COORDINACION |
| `/seguridad/registro-solicitud` | Registro de solicitud | SPB_ANALISTA, SPB_CENTRAL, SPB_COORDINACION y ADMIN |
| `/seguridad/indicadores` | Indicadores | ADMIN, SPB_ANALISTA, SPB_COORDINACION |
| `/seguridad/orden/:tokenAcceso` | Ejecución de orden por enlace | Acceso restringido por enlace |

### Servicios

`spyb-api.client`, `spyb-registro`, `spyb-analista`, `spyb-acompanamiento`, `spyb-camaras`, `spyb-remisiones` y `spyb-solicitud`.

### Decisiones técnicas

- `RegistroSolicitudSpybComponent` es una copia deliberada del formulario de acompañamiento, que no se modifica; los arreglos en uno no se propagan al otro.
- El servidor simulado se controla con `environment.seguridadPyB.mocks`; en producción no se simula.

---

## 6. Contratos y documentos técnicos

| Documento | Contenido |
|---|---|
| `docs/contratos/contrato-reportar-caso.md` | Creación de reportes de caso. |
| `docs/contratos/linea-alma/` | Atenciones APH, derivaciones, bandeja, contención, revisión de flujos y contraste con backend. |
| `docs/contratos/seguridad-personas-bienes/` | Diseño técnico, modelo de datos, endpoints, roles y registro con canal virtual. |
| `docs/levantamiento-requerimientos-linea-alma.md` | Requerimientos de Línea Alma. |
| `docs/plan-implementacion-front-linea-alma.md` | Plan por fases de Línea Alma. |
| `docs/plan-implementacion-front-seguridad-personas-bienes.md` | Plan por fases de SPyB. |
| `docs/evidencias/fase2/` | Evaluación de avance y plan de dos semanas. |
| `docs/manual-usuario-linea-alma-aph.md` y `.pdf` | Manual de usuario de Línea Alma, con capturas en `docs/manual-linea-alma/img/`. |
| `docs/manual-usuario-seguridad-personas-y-bienes.md`, `.html` y `.pdf` | Manual de usuario de SPyB, con capturas en `docs/manual-seguridad-personas-bienes/img/`. |

---

## 7. Herramientas creadas

| Herramienta | Uso |
|---|---|
| `tools/capturar-pantallas-spyb.mjs` | Capturas numeradas del manual de SPyB. |
| `tools/capturar-pantallas-alma.mjs` | Capturas numeradas del manual de Línea Alma. |
| `tools/compilar-manual-pdf.py` | Genera el PDF de cada manual. |

---

## 8. Compatibilidad con backend

La revisión del 24 de noviembre fue estática: se comparó el código de backend con el front-end, sin ejecutar pruebas contra QA. Quedaron identificados:

- carga pendiente del texto de consentimiento, necesario para derivar a Psicología;
- campos nuevos que backend rechaza y catálogos que aún no publica;
- endpoints de evidencias, novedades y cierre de remisiones sin implementar;
- ausencia de servicios de SPyB;
- permisos, canal virtual y evidencias para el registro de solicitud.

La verificación de compatibilidad con servidores institucionales no se ha realizado.

---

## 9. Instalación y verificación

Requisitos: Node.js 24.18.0 y npm 11.16.0.

```powershell
npm ci
npm start            # http://localhost:4200
npm run lint
npm run a11y:audit
npm run test:ci
npm run build
npm run audit:prod
```

---

## 10. Trazabilidad técnica

| Commit | Alcance técnico |
|---|---|
| `d2740c3` | Reglas de documento y reporte de casos. |
| `ad968de` | Evaluación Fase 2 y contrato de reporte. |
| `56c9a2f` | Submódulo APH, permisos, HTTP, simulación y contratos. |
| `f75679e` | Manual APH y contratos. |
| `e632547` | Diseño técnico y plan de SPyB. |
| `adf64d2` | Módulo SPyB, validadores, herramientas y manual. |
| `3c32f5c` | Unificación de flujos e interceptor de contrato. |
| `0ab424e` | Compilador de manuales por módulo. |
| `70f0e4c` | Registro de solicitud SPyB y configuración de demostración. |

---

## 11. Pendientes

1. Integrar el PR #45.
2. Publicar en backend los servicios de SPyB y los pendientes de Línea Alma, y apagar la simulación.
3. Probar de extremo a extremo y verificar compatibilidad en servidores institucionales.
4. Agregar pruebas unitarias a las pantallas de SPyB.
5. Corregir los hallazgos de accesibilidad y reducir advertencias de ESLint.
6. Adjuntar actas y evidencias externas de despliegue y validación.

---

## 12. Conclusión

La documentación técnica de noviembre acredita el trabajo directo de Hinara en el reporte de casos, Línea Alma y Seguridad a Personas y Bienes, respaldado por contratos, planes, manuales, herramientas y controles de calidad ejecutados sobre la rama de cierre.
