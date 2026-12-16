import { ContextoUsuarioUad } from '../contratos/uad-api.types';

/**
 * Lectura del contexto del usuario (`GET /uad/contexto`) para decidir qué se **muestra**. No es autorización:
 * el servidor responde 403 `SIN_PERMISO` a toda escritura de quien solo consulta, y las acciones de cada
 * noticia o caso siguen saliendo de `accionesDisponibles` y del catálogo de actuaciones.
 *
 * Contrato v1.1 del backend (2026-12-15): `UAD_COORDINACION` recibe `LECTURA_GLOBAL` y ninguna capacidad de
 * escritura; ADMIN recibe `equipos: [EQUIPO_3, EQUIPO_4]` y todas las de escritura, sin `LECTURA_GLOBAL`, aunque
 * en el servidor también ve los casos finalizados.
 */

/** Ve todo el módulo, casos finalizados incluidos: coordinación, o quien actúa con ambos equipos (ADMIN). */
export function tieneLecturaGlobal(ctx: ContextoUsuarioUad | null): boolean {
  if (!ctx) return false;
  return ctx.capacidades.includes('LECTURA_GLOBAL') || (ctx.equipos.includes('EQUIPO_3') && ctx.equipos.includes('EQUIPO_4'));
}

/** Solo consulta: lectura global sin ninguna capacidad de escritura (coordinación sin rol de equipo). */
export function esSoloConsulta(ctx: ContextoUsuarioUad | null): boolean {
  if (!ctx) return false;
  return tieneLecturaGlobal(ctx) && !ctx.capacidades.includes('EVALUAR_NOTICIA') && !ctx.capacidades.includes('GESTIONAR_CASO');
}

/** Puede abrir las bandejas: tiene equipo o lectura global. */
export function puedeVerBandejas(ctx: ContextoUsuarioUad | null): boolean {
  return !!ctx && (ctx.equipos.length > 0 || tieneLecturaGlobal(ctx));
}
