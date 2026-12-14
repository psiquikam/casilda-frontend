import { RolAlma } from '../shared/permisos/alma-permisos';

/**
 * Roles que ven y entran al submódulo Psicología en el front.
 *
 * Decisión del Tech Lead (2026-12-14): `ADMIN` y `ALMA_PSICOLOGIA` editan; `ALMA_COORDINACION` y
 * `REVISOR` consultan. Qué puede hacer cada uno dentro lo decide la matriz
 * (`shared/permisos/alma-permisos.ts`); esta lista solo abre la puerta, y permite cerrarla a un rol
 * sin tocar la matriz. Menú, catálogo de navegación y guard la leen. El Backend sigue siendo la
 * autoridad (403).
 */
export const ROLES_HABILITADOS_PSICOLOGIA: readonly RolAlma[] = ['ADMIN', 'ALMA_PSICOLOGIA', 'ALMA_COORDINACION', 'REVISOR'];

export function psicologiaHabilitadaPara(roles: readonly string[]): boolean {
  return roles.some((rol) => (ROLES_HABILITADOS_PSICOLOGIA as readonly string[]).includes(rol));
}
