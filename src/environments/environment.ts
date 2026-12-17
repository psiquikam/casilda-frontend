export const environment = {
  production: false,
  apiBaseUrl: '/api-casilda',
  /** Destino neutral de la Salida Rápida (componente de seguridad VBG). */
  quickExitUrl: 'https://www.google.com',
  /**
   * Línea oficial de orientación de la UdeA. **Vacía a propósito**: mientras no
   * exista el dato real, la línea no se muestra (ver `esTelefonoPublicable` en
   * `core/security/telefono-crisis.ts`). Nunca usar un número de relleno:
   * en contenido de crisis un número falso impide que alguien reciba ayuda.
   * TODO(negocio): reemplazar por la línea oficial confirmada por el equipo.
   */
  telefonoOrientacion: '',
  /**
   * Teléfono de contacto del pie público. Mismo criterio que
   * `telefonoOrientacion`: vacío mientras no haya dato real confirmado.
   * TODO(negocio): reemplazar por el contacto oficial del pie público.
   */
  telefonoContactoPublico: '',
  /** Correo de contacto de CASILDA: pie público y recuperación de contraseña del login. */
  correoContacto: 'notificacasilda.dbu@udea.edu.co',
  /**
   * Modo de demostración, para probar la interfaz sin backend. Activo:
   * cuentas de prueba (login rápido y selector de rol del encabezado), datos
   * simulados en el panel de inicio, el módulo Equipo de Atención y el home, y
   * una franja visible que lo declara (DSH-12-08). Inactivo: todo sale de
   * `apiBaseUrl` y las zonas sin endpoint en el backend no se muestran.
   * **Nunca `true` en un entorno desplegado**: las cuentas de prueba dan una
   * sesión ADMIN con un clic (pendiente 6 de `CLAUDE.md`).
   */
  datosDemostracion: false,
  /**
   * Datos de ejemplo en las pestañas «Reportes», «De Línea Alma» y «De Seguridad» de la Bandeja de reparto.
   * **Nunca `true` en un entorno desplegado.**
   */
  entradasSimuladas: true,
  /**
   * Módulo Línea Alma (submódulos APH y Psicología): servicios simulados mientras Backend
   * publica los contratos de `docs/contratos/linea-alma/`. Un interruptor por
   * grupo de endpoints (`mocks/alma-mock.interceptor.ts`): al publicarse uno,
   * se pone en `false` **sin tocar componentes** (H-3.4). Los datos son
   * ficticios (Anexo B del plan) y no se mezclan con `datosDemostracion`.
   * **Nunca `true` en un entorno desplegado.**
   */
  lineaAlma: {
    /**
     * Campos y servicios de la revisión de flujos de noviembre de 2026: fecha de nacimiento, identidad de
     * género, vínculo con la universidad y correo institucional de la persona, lugar de ocurrencia,
     * evidencias, correo y «¿Cuál?» del solicitante, novedades y cierre de remisiones, y «Datos de la
     * persona» en Psicología. El backend los admite desde la integración de diciembre de 2026 (F1-13), así
     * que va en `true` en todos los entornos. Con `false` la interfaz los oculta y el interceptor
     * `almaContratoInterceptor` los retira de lo que se envía: sirve para volver atrás si el servidor
     * desplegado es anterior a esa integración.
     */
    extensiones: true,
    /**
     * Bloques del Formulario Violeta en Psicología (plan `plan-formulario-violeta-pendientes-psicologia-2026-12-04.md`).
     * Una bandera por bloque para que Backend los habilite de a uno: con `false` el bloque no se ve y sus
     * campos no viajan (`almaContratoInterceptor`). **Ninguna se enciende en producción** hasta que el
     * servidor valide y devuelva el bloque.
     */
    bloques: {
      caracterizacionAmpliada: true,
      violencias: true,
      evaluacion: true,
      remisionEspecialistas: true,
      // Ajustes post-revisión de producto (2026-12, `contrato-ajustes-post-revision-2026-12.md`).
      /** Intento de contacto efectivo: abre «Datos de la persona» y condiciona derivaciones y primer contacto. */
      contactoEfectivo: true,
      /** El código del caso se reserva al documentar violencias, antes de guardar el primer contacto. */
      reservaCaso: true,
      /** Cada control de seguimiento usa el Formulario Violeta; las remisiones guardan origen y no se duplican. */
      controlesVioleta: true,
      /** Los controles programados aparecen en la bandeja compartida y otra profesional puede tomarlos. */
      seguimientosEnBandeja: true,
      // Ajustes del 2026-12-11 (`pedidos-backend-postrevision-2026-12-11.md`).
      /** La bandeja de Psicología se ordena por columna: envía `sort=columna,direccion` (BE-PP-03). */
      ordenBandeja: true
    },
    mocks: {
      catalogos: true,
      personas: true,
      atencionesAph: true,
      derivaciones: true,
      bandejaAph: true,
      contenciones: true,
      auditoria: true,
      // Psicología (contratos en `docs/contratos/linea-alma/contrato-psicologia-*.md`).
      bandejaPsicologia: true,
      novedades: true,
      casos: true,
      agenda: true,
      recontactos: true
    }
  },
  /**
   * Módulo Seguridad a Personas y Bienes (SPyB). `false` = va al backend (QA); `true` = servidor simulado.
   * Ya existen en el backend `registros`, `bandejaAnalista` y `solicitudes` (`/seguridad/registros`,
   * `/seguridad/analista/*`, `/seguridad/casos/sugerencias-vinculacion` y `/seguridad/solicitudes-acompanamiento`);
   * el resto sigue simulado hasta que Backend lo cree (ver `docs/contratos/seguridad-personas-bienes/README.md`).
   */
  seguridadPyB: {
    mocks: {
      // Sin manejadores propios: los catálogos de SPyB son constantes del front.
      catalogos: false,
      registros: false,
      bandejaAnalista: false,
      medidas: true,
      ordenes: true,
      camaras: true,
      remisiones: true,
      indicadores: true,
      // «Registro de solicitud» (`SpybSolicitudService`) y la lista de solicitudes de SPyB.
      solicitudes: false
    }
  },
  /**
   * Módulo UAD Equipos 3 y 4: un adaptador por puerto (`src/app/uad/uad.providers.ts`), para retirar los
   * datos simulados flujo por flujo. `'mock'`: datos sintéticos en memoria, sin red. `'http'`:
   * `{apiBaseUrl}/...` según `docs/contratos/uad/openapi-uad.yaml`.
   * - `bandejas`: `UadApiPort` (contexto, noticias, evaluación, maestros y casos), ruta `/uad`.
   * - `radicacion`: `UadRadicacionPort` (queja anónima NDA), ruta pública `/uad/queja-anonima`.
   * - `misReportes`: `UadMisReportesPort` («Mis reportes disciplinarios»), ruta `/mis-reportes`.
   * Lo que se ve lo deciden los flags `uadBandejas`, `uadQuejaAnonima` y `uadMisReportes`.
   * **Nunca `'mock'` en un entorno desplegado.**
   */
  uad: {
    adaptadores: {
      bandejas: 'mock' as 'mock' | 'http',
      radicacion: 'mock' as 'mock' | 'http',
      misReportes: 'mock' as 'mock' | 'http'
    }
  },
  features: {
    complaintIntakePrototype: true,
    publicTrackingPrototype: true,
    /** «Seguimiento de trámite» real de la persona usuaria (`GET /reportes/mis-reportes`). Apagado en producción hasta que Backend despliegue y ejecute `update_consulta_reportes_notificaciones.sql`. */
    consultaReportes: true,
    reviewerDashboardPrototype: true,
    assignmentsPrototype: true,
    /** Bandejas de los Equipos 3 y 4 (`/uad`) y su entrada en el menú. */
    uadBandejas: true,
    /** Queja anónima ante la UAD (`/uad/queja-anonima`). El backend ya tiene `POST /uad/noticias-anonimas`; falta probarlo de punta a punta. */
    uadQuejaAnonima: true,
    /** «Mis reportes disciplinarios» (`/mis-reportes`), con datos simulados mientras `uad.adaptadores.misReportes` sea `'mock'`. */
    uadMisReportes: true,
    /** Accesos públicos al reporte anónimo: «Reportar VBG de forma anónima» en la navegación y «Iniciar reporte seguro» en la portada. Ocultos por decisión del equipo; la ruta `/formulario-anonimo` sigue activa. */
    reporteAnonimoPublico: false
  }
};
