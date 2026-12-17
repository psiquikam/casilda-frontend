export const environment = {
  production: true,
  apiBaseUrl: 'https://casildaqa.duckdns.org/api-casilda',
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
  entradasSimuladas: false,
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
     * campos no viajan (`almaContratoInterceptor`). Encendidas en producción el 2026-12-14: Backend confirmó
     * cada una con pruebas en verde (`COORDINACION_FRONT_BACK_LINEA_ALMA.md`, sección 4, 08:23).
     * **Requisitos del despliegue:** el backend de la misma iteración con `update_fase3_formulario_violeta.sql`
     * aplicado y, en el servidor, `APP_ALMA_FASE3_CONTACTO_EFECTIVO`, `APP_ALMA_FASE3_CONTROLES_VIOLETA` y
     * `APP_ALMA_FASE3_SEGUIMIENTOS_EN_BANDEJA` en `true`. Sin esa propiedad, `seguimientosEnBandeja` rompe el
     * filtro «Tipo» de la bandeja (400). Una bandera nueva nace apagada hasta que el servidor la confirme.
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
      catalogos: false,
      personas: false,
      atencionesAph: false,
      derivaciones: false,
      bandejaAph: false,
      contenciones: false,
      auditoria: false,
      // Psicología (contratos en `docs/contratos/linea-alma/contrato-psicologia-*.md`).
      bandejaPsicologia: false,
      novedades: false,
      casos: false,
      agenda: false,
      recontactos: false
    }
  },
  seguridadPyB: {
    mocks: {
      catalogos: false,
      registros: false,
      bandejaAnalista: false,
      medidas: false,
      ordenes: false,
      camaras: false,
      remisiones: false,
      indicadores: false,
      // «Registro de solicitud» (`SpybSolicitudService`): búsqueda, radicación y evidencias.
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
      bandejas: 'http' as 'mock' | 'http',
      radicacion: 'http' as 'mock' | 'http',
      misReportes: 'http' as 'mock' | 'http'
    }
  },
  features: {
    complaintIntakePrototype: false,
    publicTrackingPrototype: false,
    /** «Seguimiento de trámite» real de la persona usuaria (`GET /reportes/mis-reportes`). Apagado en producción hasta que Backend despliegue y ejecute `update_consulta_reportes_notificaciones.sql`. */
    consultaReportes: false,
    reviewerDashboardPrototype: false,
    assignmentsPrototype: true,
    /**
     * Bandejas de los Equipos 3 y 4 (`/uad`: noticias NDI/NDA, evaluación y casos) y su entrada en el menú.
     * Encendida en producción para conservar lo que ya se ve (decisión T8 del 2026-12-15). Apagarla oculta el
     * módulo sin desplegar el backend.
     */
    uadBandejas: true,
    /** Queja anónima NDA (`POST /uad/noticias-anonimas`). Apagada hasta probarla de punta a punta en QA: un formulario público que falla no se publica. */
    uadQuejaAnonima: false,
    /** «Mis reportes disciplinarios» (`GET /mis-reportes`). Apagada hasta probar la Entrega 3 de punta a punta en QA. */
    uadMisReportes: false,
    /** Accesos públicos al reporte anónimo: «Reportar VBG de forma anónima» en la navegación y «Iniciar reporte seguro» en la portada. Ocultos por decisión del equipo; la ruta `/formulario-anonimo` sigue activa. */
    reporteAnonimoPublico: false
  }
};
