import { environment } from '../../../environments/environment';
import type { FeatureKey } from '../features/feature-capability.guard';

/**
 * Catálogo central de módulos de Casilda: **un solo nombre, ícono y ruta por
 * módulo**, consumido por el menú lateral, el panel de inicio y los títulos de
 * ruta.
 *
 * Antes cada superficie escribía su propio literal y seis módulos acababan con
 * nombres distintos según dónde se miraran («Nueva Solicitud» / «Solicitud de
 * Acompañamiento» / «Ir a Nueva Solicitud»), lo que los hacía parecer módulos
 * diferentes (DSH-04-03).
 *
 * **[PENDIENTE P-07]** Los nombres se tomaron del menú lateral, que es la
 * navegación primaria del sistema (DSH-P4) y por tanto la referencia más
 * autorizada hoy. Falta que el equipo confirme el nombre oficial de cada
 * módulo: cuando lo haga, **solo cambia este archivo**.
 */
export interface ModuloCasilda {
  readonly id: string;
  /** Nombre oficial. Único en toda la interfaz. */
  readonly nombre: string;
  /** Ícono único por módulo: dos módulos distintos nunca comparten ícono (DSH-04-04). */
  readonly icono: string;
  readonly ruta: string;
  /** Roles que pueden acceder. Debe coincidir con `data.roles` de `app.routes.ts`. */
  readonly roles: readonly string[];
  /** Prototipo tras feature flag, si aplica. */
  readonly feature?: FeatureKey;
  /** Agrupación en el menú lateral. */
  readonly seccion: string;
}

export const CATALOGO_MODULOS: readonly ModuloCasilda[] = [
  // --- Mis solicitudes (rol Usuario) ---
  {
    id: 'reportar-caso',
    nombre: 'Reportar caso',
    icono: 'post_add',
    ruta: '/reportar-caso',
    roles: ['USUARIO'],
    seccion: 'Mis solicitudes'
  },
  {
    id: 'seguimiento',
    nombre: 'Seguimiento de trámite',
    icono: 'track_changes',
    ruta: '/seguimiento',
    roles: ['USUARIO'],
    feature: 'consultaReportes',
    seccion: 'Mis solicitudes'
  },
  // «Mis reportes disciplinarios» (UAD) convive con «Seguimiento de trámite», que lista todos los reportes
  // (decisión P1 del 2026-12-15). Van en este orden en todos los menús.
  {
    id: 'mis-reportes',
    nombre: 'Mis reportes disciplinarios',
    icono: 'fact_check',
    ruta: '/mis-reportes',
    roles: ['USUARIO'],
    feature: 'uadMisReportes',
    seccion: 'Mis solicitudes'
  },
  {
    id: 'queja-uad',
    nombre: 'Queja disciplinaria (UAD)',
    icono: 'gavel',
    ruta: '/nueva-queja',
    roles: ['ADMIN', 'COORDINADOR', 'PROFESIONAL', 'REVISOR', 'USUARIO'],
    feature: 'complaintIntakePrototype',
    seccion: 'Mis solicitudes'
  },

  // --- Administración ---
  {
    id: 'usuarios',
    nombre: 'Usuarios',
    icono: 'manage_accounts',
    ruta: '/gestion-usuarios',
    roles: ['ADMIN'],
    seccion: 'Administración'
  },
  {
    id: 'maestros',
    nombre: 'Maestros del sistema',
    icono: 'tune',
    ruta: '/gestion-sistema',
    roles: ['ADMIN'],
    seccion: 'Administración'
  },

  // --- Gestión de contenidos (GESTOR_CONTENIDO; Admin por la regla general) ---
  {
    id: 'contenidos-home',
    nombre: 'Contenidos del inicio',
    icono: 'web',
    ruta: '/gestion-contenidos',
    roles: ['GESTOR_CONTENIDO'],
    seccion: 'Gestión de contenidos'
  },

  // --- Equipo de atención ---
  {
    id: 'nueva-solicitud',
    nombre: 'Nueva solicitud',
    icono: 'add_circle_outline',
    ruta: '/solicitud-acompanamiento',
    roles: ['ADMIN', 'COORDINADOR', 'PROFESIONAL', 'REVISOR'],
    seccion: 'Equipo de atención'
  },
  {
    id: 'consulta',
    nombre: 'Bandeja de reparto',
    icono: 'move_to_inbox',
    ruta: '/consulta',
    roles: ['ADMIN', 'COORDINADOR'],
    seccion: 'Equipo de atención'
  },
  {
    id: 'reportes-recibidos',
    nombre: 'Reportes recibidos',
    icono: 'campaign',
    ruta: '/reportes-recibidos',
    roles: ['ADMIN', 'COORDINADOR'],
    seccion: 'Equipo de atención'
  },
  {
    id: 'derivaciones-linea-alma',
    nombre: 'Derivaciones de Línea Alma',
    icono: 'call_received',
    ruta: '/derivaciones-linea-alma',
    roles: ['ADMIN'],
    seccion: 'Equipo de atención'
  },
  {
    id: 'mis-asignaciones',
    nombre: 'Bandeja de contacto',
    icono: 'assignment_ind',
    ruta: '/mis-asignaciones',
    roles: ['ADMIN', 'COORDINADOR', 'PROFESIONAL'],
    feature: 'assignmentsPrototype',
    seccion: 'Equipo de atención'
  },
  {
    id: 'citas',
    nombre: 'Citas y agendamiento',
    icono: 'calendar_month',
    ruta: '/cita',
    roles: ['ADMIN', 'COORDINADOR', 'PROFESIONAL', 'REVISOR'],
    seccion: 'Equipo de atención'
  },
  {
    id: 'registro-atencion',
    nombre: 'Casos',
    icono: 'folder_open',
    ruta: '/registro-atencion',
    roles: ['ADMIN', 'COORDINADOR', 'PROFESIONAL', 'REVISOR'],
    seccion: 'Equipo de atención'
  },

  // --- Líneas especiales ---
  {
    id: 'alma-aph-nueva',
    nombre: 'Registrar nueva atención',
    icono: 'add_ic_call',
    ruta: '/linea-alma/aph/nueva',
    roles: ['ALMA_APH'],
    seccion: 'Línea Alma'
  },
  {
    id: 'alma-aph-remisiones',
    nombre: 'Remisiones recibidas',
    icono: 'forward_to_inbox',
    ruta: '/linea-alma/aph/remisiones',
    roles: ['ALMA_APH', 'ALMA_COORDINACION', 'REVISOR'],
    seccion: 'Línea Alma'
  },
  // Psicología (Línea Alma). Los roles deben coincidir con `ROLES_HABILITADOS_PSICOLOGIA`
  // (`linea-alma/psicologia/psicologia-habilitacion.ts`); ADMIN ve todos los módulos sin estar en la lista.
  {
    id: 'alma-psicologia-bandeja',
    nombre: 'Pendientes atención por psicología',
    icono: 'psychology',
    ruta: '/linea-alma/psicologia/bandeja',
    roles: ['ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
    seccion: 'Línea Alma'
  },
  {
    id: 'alma-psicologia-recontactos',
    nombre: 'Recontactos',
    icono: 'event_repeat',
    ruta: '/linea-alma/psicologia/recontactos',
    roles: ['ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
    seccion: 'Línea Alma'
  },
  {
    id: 'alma-psicologia-agenda',
    nombre: 'Mi agenda',
    icono: 'event_note',
    ruta: '/linea-alma/psicologia/agenda',
    roles: ['ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'],
    seccion: 'Línea Alma'
  },

  // --- Seguridad a Personas y Bienes (SPyB) ---
  {
    id: 'spyb-solicitud',
    nombre: 'Registro de solicitud',
    icono: 'support_agent',
    ruta: '/seguridad/registro-solicitud',
    roles: ['ADMIN', 'SPB_ANALISTA', 'SPB_CENTRAL', 'SPB_COORDINACION'],
    seccion: 'Seguridad (SPyB)'
  },
  {
    id: 'spyb-bandeja',
    nombre: 'Bandeja de seguridad',
    icono: 'shield',
    ruta: '/seguridad/bandeja',
    roles: ['ADMIN', 'SPB_ANALISTA', 'SPB_COORDINACION'],
    seccion: 'Seguridad (SPyB)'
  },
  {
    id: 'spyb-central',
    nombre: 'Central de monitoreo',
    icono: 'sensors',
    ruta: '/seguridad/central',
    roles: ['ADMIN', 'COORDINADOR', 'SPB_CENTRAL', 'SPB_COORDINACION', 'SPB_ANALISTA'],
    seccion: 'Seguridad (SPyB)'
  },
  {
    id: 'spyb-reportar',
    nombre: 'Reportar novedad SPyB',
    icono: 'notification_important',
    ruta: '/seguridad/reportar',
    roles: ['ADMIN', 'SPB_VIGILANTE', 'SPB_CENTRAL', 'SPB_ANALISTA', 'SPB_COORDINACION'],
    seccion: 'Seguridad (SPyB)'
  },
  {
    id: 'spyb-indicadores',
    nombre: 'Indicadores SPyB',
    icono: 'query_stats',
    ruta: '/seguridad/indicadores',
    roles: ['ADMIN', 'SPB_ANALISTA', 'SPB_COORDINACION'],
    seccion: 'Seguridad (SPyB)'
  },

  // --- Reportes y métricas ---
  {
    id: 'indicadores',
    nombre: 'Panel de indicadores',
    icono: 'insights',
    ruta: '/dashboard-revisor',
    roles: ['ADMIN', 'COORDINADOR', 'REVISOR'],
    feature: 'reviewerDashboardPrototype',
    seccion: 'Reportes y métricas'
  }
];

/** Módulo por id. `undefined` si el id no existe en el catálogo. */
export function moduloPorId(id: string): ModuloCasilda | undefined {
  return CATALOGO_MODULOS.find((modulo) => modulo.id === id);
}

/**
 * Módulos visibles para un rol: cruza los permisos del catálogo con los feature
 * flags del entorno.
 *
 * Ocultar un módulo aquí **no es control de acceso** (DSH-P2): la autorización
 * la imponen `roleGuard` y `featureCapabilityGuard`, y deberá imponerla también
 * el backend cuando exista.
 */
export function modulosVisiblesPara(rol: string, esAdmin = false): readonly ModuloCasilda[] {
  return CATALOGO_MODULOS.filter((modulo) => {
    if (modulo.feature && !environment.features[modulo.feature]) return false;
    return esAdmin || modulo.roles.includes(rol);
  });
}
