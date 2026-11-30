/**
 * Reglas puras de `SelectorFechaComponent`: la fecha se elige en un calendario y la hora en una
 * lista, sin digitar. El valor del control sigue siendo el texto que ya usaban los formularios:
 * `YYYY-MM-DD` (solo fecha) o `YYYY-MM-DDTHH:mm` (fecha y hora), siempre en **hora local**.
 */

/** Paso de la lista de horas, en minutos. */
export const PASO_MINUTOS = 5;

export interface OpcionHora {
  /** `HH:mm` en 24 horas. */
  readonly valor: string;
  /** Texto visible, en 12 horas: «10:35 a. m.». */
  readonly etiqueta: string;
}

const PATRON_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const PATRON_VALOR = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/;

const dos = (n: number): string => String(n).padStart(2, '0');

export function esHoraValida(hora: string | null | undefined): hora is string {
  return typeof hora === 'string' && PATRON_HORA.test(hora);
}

export function etiquetaHora(hora: string): string {
  const [h, m] = hora.split(':').map(Number);
  return `${h % 12 || 12}:${dos(m)} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/**
 * Horas del día cada `paso` minutos. Si `extra` es una hora válida que no cae en el paso (un valor
 * guardado antes, un borrador), se intercala para mostrarla sin alterarla.
 */
export function opcionesDeHora(paso: number = PASO_MINUTOS, extra: string | null = null): OpcionHora[] {
  const valores: string[] = [];
  for (let minutos = 0; minutos < 24 * 60; minutos += paso) {
    valores.push(`${dos(Math.floor(minutos / 60))}:${dos(minutos % 60)}`);
  }
  if (esHoraValida(extra) && !valores.includes(extra)) {
    valores.push(extra);
    valores.sort();
  }
  return valores.map((valor) => ({ valor, etiqueta: etiquetaHora(valor) }));
}

/** `YYYY-MM-DD` en hora local; cadena vacía si la fecha no es válida. */
export function diaDe(fecha: Date | null | undefined): string {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return '';
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/** Separa el valor del control en la fecha (medianoche local) y la hora `HH:mm`. */
export function partirValor(valor: string | null | undefined): { fecha: Date | null; hora: string } {
  const partes = PATRON_VALOR.exec(valor ?? '');
  if (!partes) return { fecha: null, hora: '' };
  const fecha = new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
  const valida = fecha.getMonth() === Number(partes[2]) - 1 && fecha.getDate() === Number(partes[3]);
  return { fecha: valida ? fecha : null, hora: valida && esHoraValida(partes[4]) ? partes[4] : '' };
}

/** Arma el valor del control. Vacío mientras falte la fecha, o la hora cuando se pide. */
export function unirValor(fecha: Date | null, hora: string, conHora: boolean): string {
  const dia = diaDe(fecha);
  if (!dia) return '';
  if (!conHora) return dia;
  return esHoraValida(hora) ? `${dia}T${hora}` : '';
}

/**
 * Momento dado, redondeado **hacia abajo** al paso de la lista, como valor `YYYY-MM-DDTHH:mm`.
 * Hacia abajo para que «ahora» nunca quede en el futuro (10:37 queda 10:35).
 */
export function momentoRedondeado(momento: Date = new Date(), paso: number = PASO_MINUTOS): string {
  const minutos = Math.floor(momento.getMinutes() / paso) * paso;
  return `${diaDe(momento)}T${dos(momento.getHours())}:${dos(minutos)}`;
}
