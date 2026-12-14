/**
 * Matriz de permisos de Línea Alma aplicada a la interfaz (`RNF-ALMA-002`).
 *
 * Es lógica **pura**: dado el conjunto de roles de la sesión devuelve los permisos. Ocultar una
 * acción aquí **no es control de acceso**: el Backend es la autoridad y responde `403 SIN_PERMISO`
 * a lo que no corresponde. Lo que sí garantiza la interfaz es que ningún botón visible termine en
 * un `403` y que APH no vea por descuido datos clínicos.
 *
 * La matriz sigue la tabla acordada con Backend el 2026-12-14 (`COORDINACION_FRONT_BACK_LINEA_ALMA.md`,
 * sección 1) y las decisiones del Tech Lead:
 *  - `ALMA_APH` opera APH. No entra a Psicología ni ve notas clínicas, PDF ni auditoría.
 *  - `ALMA_PSICOLOGIA` opera Psicología y consulta las atenciones de APH.
 *  - `ALMA_COORDINACION` y `REVISOR` son **solo lectura** de todo el módulo, incluidas remisiones,
 *    notas, la agenda de todo el equipo y la auditoría (Revisión es un rol auditor: decisión del
 *    Tech Lead del 2026-12-14, iteración 2).
 *  - `ADMIN` tiene todo.
 *  - `COORDINADOR` y `PROFESIONAL` (Equipo de Atención) ya no tienen permisos en Línea Alma.
 *
 * Dos puntos donde la interfaz queda más cerrada que el servidor, a propósito:
 *  - `alma.pdf.exportar` (descargar el PDF del caso) solo para quien edita Psicología; el servidor
 *    también lo permite a Coordinación y Revisión.
 *  - La contención post-cierre se ofrece en las pantallas de APH (`alma.aph.editar`); el servidor
 *    también la permite a Psicología.
 */
export const PERMISOS_ALMA = [
  'alma.aph.crear',
  'alma.aph.consultar',
  'alma.aph.editar',
  'alma.aph.cerrar',
  'alma.aph.bandeja',
  'alma.psicologia.crear',
  'alma.psicologia.consultar',
  'alma.psicologia.editar',
  'alma.psicologia.cerrar',
  'alma.notasClinicas.consultar',
  'alma.pdf.consultar',
  'alma.pdf.exportar',
  'alma.alertaSeguimiento.consultar',
  /** `GET /alma/auditoria`: historial de cambios de una atención o de un caso. */
  'alma.auditoria.consultar'
] as const;

export type PermisoAlma = (typeof PERMISOS_ALMA)[number];

export type RolAlma =
  | 'ADMIN'
  | 'ALMA_APH'
  | 'ALMA_PSICOLOGIA'
  | 'ALMA_COORDINACION'
  | 'REVISOR'
  | 'COORDINADOR'
  | 'PROFESIONAL'
  | 'USUARIO'
  | 'GESTOR_CONTENIDO';

/** Todo lo que se puede leer en el módulo, auditoría incluida. Lo comparten Coordinación y Revisión. */
const SOLO_LECTURA: readonly PermisoAlma[] = [
  'alma.aph.consultar',
  'alma.aph.bandeja',
  'alma.psicologia.consultar',
  'alma.notasClinicas.consultar',
  'alma.pdf.consultar',
  'alma.alertaSeguimiento.consultar',
  'alma.auditoria.consultar'
];

const PERMISOS_POR_ROL: Record<RolAlma, readonly PermisoAlma[]> = {
  ADMIN: PERMISOS_ALMA,
  // APH nunca recibe `notasClinicas`, `pdf` ni `auditoria`: solo la alerta informativa de seguimiento.
  ALMA_APH: [
    'alma.aph.crear',
    'alma.aph.consultar',
    'alma.aph.editar',
    'alma.aph.cerrar',
    'alma.aph.bandeja',
    'alma.alertaSeguimiento.consultar'
  ],
  // Psicología consulta las atenciones de APH, pero no su bandeja de remisiones (el servidor responde 403).
  ALMA_PSICOLOGIA: [
    'alma.aph.consultar',
    'alma.psicologia.crear',
    'alma.psicologia.consultar',
    'alma.psicologia.editar',
    'alma.psicologia.cerrar',
    'alma.notasClinicas.consultar',
    'alma.pdf.consultar',
    'alma.pdf.exportar',
    'alma.alertaSeguimiento.consultar'
  ],
  ALMA_COORDINACION: SOLO_LECTURA,
  REVISOR: SOLO_LECTURA,
  // Roles del Equipo de Atención y de otros módulos: sin acceso a Línea Alma.
  COORDINADOR: [],
  PROFESIONAL: [],
  USUARIO: [],
  GESTOR_CONTENIDO: []
};

/** Permisos efectivos para uno o varios roles (unión). Un rol desconocido no aporta nada. */
export function permisosDeRoles(roles: readonly string[]): ReadonlySet<PermisoAlma> {
  const resultado = new Set<PermisoAlma>();
  for (const rol of roles) {
    for (const permiso of PERMISOS_POR_ROL[rol as RolAlma] ?? []) {
      resultado.add(permiso);
    }
  }
  return resultado;
}

export function rolesConPermiso(permiso: PermisoAlma): readonly RolAlma[] {
  return (Object.keys(PERMISOS_POR_ROL) as RolAlma[]).filter((rol) => PERMISOS_POR_ROL[rol].includes(permiso));
}
