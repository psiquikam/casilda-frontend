/**
 * Piezas de una dirección urbana tal como las captura `ModalDireccionComponent`
 * (vía, número, letra, cruce, placa, barrio y complemento).
 */
export interface PartesDireccion {
  viaPrincipal: string;
  numeroVia: string;
  letraVia?: string | null;
  numeroCruce: string;
  placa: string;
  barrio?: string | null;
  complemento?: string | null;
}

export interface OpcionesDireccion {
  /**
   * Con `false` el barrio no entra en el texto: es para los módulos que lo guardan en un campo
   * aparte (Línea Alma). Por defecto se incluye, como en Equipo de Atención.
   */
  incluirBarrio?: boolean;
}

/**
 * Texto único de una dirección a partir de sus piezas: «Calle 45 A Sur #72-10, Barrio El Poblado, Apto 301».
 *
 * Es el mismo formato que arma Equipo de Atención en `registro-caso`, `registro-atencion` y
 * `atencion-pr` (cada uno todavía con su copia). Función pura: no valida que las piezas
 * obligatorias estén; eso lo hace el formulario del modal.
 */
export function construirDireccion(partes: PartesDireccion, opciones: OpcionesDireccion = {}): string {
  const limpio = (valor: string | null | undefined): string => (valor ?? '').trim();
  const letra = limpio(partes.letraVia) ? ` ${limpio(partes.letraVia)}` : '';
  const barrio = opciones.incluirBarrio !== false && limpio(partes.barrio) ? `, Barrio ${limpio(partes.barrio)}` : '';
  const complemento = limpio(partes.complemento) ? `, ${limpio(partes.complemento)}` : '';
  const direccion = `${limpio(partes.viaPrincipal)} ${limpio(partes.numeroVia)}${letra} #${limpio(partes.numeroCruce)}-${limpio(partes.placa)}${barrio}${complemento}`;
  return direccion.replace(/\s+/g, ' ').trim();
}
