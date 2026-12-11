import { DerivacionInternaDto, RutaExternaDto } from '../types/alma-dto';
import { DESTINOS_SIN_DERIVACION, PerfilPanelRutas } from '../types/alma.types';

/**
 * Reglas puras de las remisiones (ajustes post-revisión, punto 9). Las comparten el panel y el
 * servidor simulado: cada seguimiento agrega remisiones sin reemplazar las previas, pero **no se abre
 * otra hacia un destino que ya tiene una abierta**, la haya registrado APH o Psicología. Sobre la
 * existente se agregan novedades.
 */

/** Una derivación interna sigue abierta mientras no se cierre ni la rechace el destino. */
export function internaAbierta(derivacion: Pick<DerivacionInternaDto, 'destino' | 'estado'>): boolean {
  return !DESTINOS_SIN_DERIVACION.includes(derivacion.destino) && derivacion.estado !== 'CERRADA' && derivacion.estado !== 'RECHAZADA';
}

export function rutaAbierta(ruta: Pick<RutaExternaDto, 'entidad' | 'estado'>): boolean {
  return !DESTINOS_SIN_DERIVACION.includes(ruta.entidad) && ruta.estado !== 'CERRADA';
}

/** Remisión interna abierta hacia `destino`, si la hay. «No acepta» y «No aplica» nunca entran en conflicto. */
export function internaAbiertaHacia<T extends Pick<DerivacionInternaDto, 'destino' | 'estado'>>(derivaciones: readonly T[], destino: string): T | null {
  if (DESTINOS_SIN_DERIVACION.includes(destino)) return null;
  return derivaciones.find((d) => d.destino === destino && internaAbierta(d)) ?? null;
}

/** Ruta externa abierta hacia `entidad`. «Otra» se distingue por su texto: dos entidades distintas no chocan. */
export function rutaAbiertaHacia<T extends Pick<RutaExternaDto, 'entidad' | 'estado' | 'entidadOtra'>>(
  rutas: readonly T[],
  entidad: string,
  entidadOtra: string | null = null
): T | null {
  if (DESTINOS_SIN_DERIVACION.includes(entidad)) return null;
  const normalizar = (valor: string | null | undefined): string => (valor ?? '').trim().toLowerCase();
  return rutas.find((r) => r.entidad === entidad && rutaAbierta(r) && normalizar(r.entidadOtra) === normalizar(entidadOtra)) ?? null;
}

export interface OrigenRemision {
  perfilOrigen?: PerfilPanelRutas | null;
  numeroControl?: number | null;
}

/**
 * Remisiones que abrió un perfil. Una remisión **sin origen** cuenta como de APH: el origen solo
 * viaja con las banderas `contactoEfectivo` o `controlesVioleta`, y las anteriores a ellas las
 * registró APH o no se sabe quién. Sin `perfil` devuelve la lista completa.
 */
export function remisionesDeOrigen<T extends OrigenRemision>(remisiones: readonly T[], perfil: PerfilPanelRutas | null): T[] {
  if (!perfil) return [...remisiones];
  return remisiones.filter((r) => (r.perfilOrigen ?? 'APH') === perfil);
}

/** Texto del origen de una remisión: quién la abrió y en qué control. `null` si el servidor no lo informa. */
export function etiquetaOrigenRemision(origen: OrigenRemision): string | null {
  if (origen.perfilOrigen === 'APH') return 'Abierta por APH';
  if (origen.perfilOrigen !== 'PSICOLOGIA') return null;
  if (origen.numeroControl === 1) return 'Psicología · primer contacto';
  if (origen.numeroControl && origen.numeroControl > 1) return `Psicología · control ${origen.numeroControl}`;
  return 'Abierta por Psicología';
}
