import { ActorRuta, RemisionRutaRequest } from '../contratos/uad-api.types';

/**
 * Reglas de la remisión de un caso UAD a otro actor de la Ruta Violeta (decisión P5 del 2026-12-15,
 * `POST /uad/casos/{casoUadId}/remisiones-ruta`). Las comparten «Gestionar caso» y el mock; el servidor
 * valida lo mismo. La remisión no cierra el caso institucional ni la gestión UAD.
 */

export const ACTORES_RUTA: readonly ActorRuta[] = ['EQUIPO_ATENCION', 'LINEA_ALMA', 'SEGURIDAD'];

export const MOTIVO_REMISION_RUTA_MINIMO = 10;
export const MOTIVO_REMISION_RUTA_MAXIMO = 2000;

/** Errores por campo, con las claves de `validationErrors` del backend (`actorDestino`, `motivo`). */
export function validarRemisionRuta(cuerpo: Partial<RemisionRutaRequest>): Record<string, string> {
  const errores: Record<string, string> = {};
  if (!cuerpo.actorDestino || !ACTORES_RUTA.includes(cuerpo.actorDestino)) {
    errores['actorDestino'] = 'Seleccione el actor de la Ruta al que remite el caso.';
  }
  // El servidor cuenta sin espacios al inicio y al final.
  const largo = (cuerpo.motivo ?? '').trim().length;
  if (largo < MOTIVO_REMISION_RUTA_MINIMO) {
    errores['motivo'] = `Escriba el motivo de la remisión (mínimo ${MOTIVO_REMISION_RUTA_MINIMO} caracteres).`;
  } else if (largo > MOTIVO_REMISION_RUTA_MAXIMO) {
    errores['motivo'] = `Máximo ${MOTIVO_REMISION_RUTA_MAXIMO} caracteres.`;
  }
  return errores;
}
