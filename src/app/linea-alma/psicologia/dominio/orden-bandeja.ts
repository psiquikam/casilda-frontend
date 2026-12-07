/**
 * Orden de «Pendientes atención por psicología» (ajustes post-revisión, punto 1). Regla pura que
 * comparte el servidor simulado; el servicio real debe ordenar igual.
 *
 * 1. Pendientes **en plazo**, del más próximo a vencer al menos próximo.
 * 2. Pendientes **ya vencidos**, del que venció hace menos al que venció hace más.
 * 3. Cerrados, por fecha límite.
 */
export interface ClaveOrdenBandeja {
  /** El ítem ya no está pendiente. */
  cerrado: boolean;
  /** Fecha límite en milisegundos: vencimiento del plazo de primer contacto o fecha del control programado. */
  limiteMs: number;
}

function grupo(clave: ClaveOrdenBandeja, ahoraMs: number): number {
  if (clave.cerrado) return 2;
  return clave.limiteMs > ahoraMs ? 0 : 1;
}

export function compararBandeja(a: ClaveOrdenBandeja, b: ClaveOrdenBandeja, ahoraMs: number): number {
  const ga = grupo(a, ahoraMs);
  const gb = grupo(b, ahoraMs);
  if (ga !== gb) return ga - gb;
  // Entre vencidos va primero el que venció hace menos.
  return ga === 1 ? b.limiteMs - a.limiteMs : a.limiteMs - b.limiteMs;
}
