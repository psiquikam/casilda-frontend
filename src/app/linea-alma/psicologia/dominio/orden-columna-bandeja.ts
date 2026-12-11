import { BandejaPsicologiaItemDto } from '../../shared/types/alma-psicologia-dto';
import { ETIQUETA_CANAL_INGRESO, ETIQUETA_ESTADO_ATENCION, Triaje } from '../../shared/types/alma.types';

/**
 * Orden por columna de la bandeja de Psicología (bandera `ordenBandeja`, pedido BE-PP-03).
 *
 * La bandeja pagina en el servidor, así que el orden también es del servidor: la pantalla solo envía
 * `sort=columna,direccion`. Estas reglas son puras y las comparte el servidor simulado, de modo que
 * documentan qué se espera de cada columna. Sin `sort` rige el orden de siempre (`compararBandeja`).
 */
export const COLUMNAS_ORDEN_BANDEJA = ['codigo', 'tipo', 'persona', 'triaje', 'canal', 'derivada', 'plazo', 'estado', 'aCargo'] as const;
export type ColumnaOrdenBandeja = (typeof COLUMNAS_ORDEN_BANDEJA)[number];

export type DireccionOrden = 'asc' | 'desc';

export interface OrdenBandeja {
  readonly columna: ColumnaOrdenBandeja;
  readonly direccion: DireccionOrden;
}

/** Un clic ordena de menor a mayor, el segundo invierte y el tercero vuelve al orden por defecto (`null`). */
export function siguienteOrden(actual: OrdenBandeja | null, columna: ColumnaOrdenBandeja): OrdenBandeja | null {
  if (actual?.columna !== columna) return { columna, direccion: 'asc' };
  return actual.direccion === 'asc' ? { columna, direccion: 'desc' } : null;
}

/** Valor del parámetro `sort`; `undefined` (no se envía) con el orden por defecto. */
export function aParametroSort(orden: OrdenBandeja | null): string | undefined {
  return orden ? `${orden.columna},${orden.direccion}` : undefined;
}

/** Lee `sort`. Vacío es el orden por defecto (`null`); un valor que no se entiende es `'invalido'`. */
export function leerParametroSort(texto: string | null | undefined): OrdenBandeja | null | 'invalido' {
  if (!texto) return null;
  const [columna, direccion = 'asc', ...resto] = texto.split(',');
  if (resto.length || !COLUMNAS_ORDEN_BANDEJA.includes(columna as ColumnaOrdenBandeja) || (direccion !== 'asc' && direccion !== 'desc')) return 'invalido';
  return { columna: columna as ColumnaOrdenBandeja, direccion };
}

/** Valor de `aria-sort` del encabezado de una columna. */
export function ariaSortDe(orden: OrdenBandeja | null, columna: ColumnaOrdenBandeja): 'ascending' | 'descending' | 'none' {
  if (orden?.columna !== columna) return 'none';
  return orden.direccion === 'asc' ? 'ascending' : 'descending';
}

const PESO_TRIAJE: Readonly<Record<Triaje, number>> = { BAJO: 0, MEDIO: 1, ALTO: 2 };

const esControl = (item: BandejaPsicologiaItemDto): boolean => item.tipo === 'SEGUIMIENTO' && !!item.control;
const codigoDe = (item: BandejaPsicologiaItemDto): string => (esControl(item) ? item.control!.numeroCaso : item.idAtencion);
const texto = (a: string, b: string): number => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });

/** Lo que se compara en cada columna: lo mismo que la persona lee en la celda. */
function comparar(a: BandejaPsicologiaItemDto, b: BandejaPsicologiaItemDto, columna: ColumnaOrdenBandeja): number {
  switch (columna) {
    case 'codigo':
      return texto(codigoDe(a), codigoDe(b));
    case 'tipo':
      // Novedades antes que controles; entre controles, por su número.
      return Number(esControl(a)) - Number(esControl(b)) || (a.control?.numeroControl ?? 0) - (b.control?.numeroControl ?? 0);
    case 'persona':
      return texto(a.persona.nombreCompleto ?? '', b.persona.nombreCompleto ?? '');
    case 'triaje':
      return PESO_TRIAJE[a.triaje] - PESO_TRIAJE[b.triaje];
    case 'canal':
      // Un control no tiene canal: queda al inicio en orden ascendente.
      return texto(esControl(a) ? '' : ETIQUETA_CANAL_INGRESO[a.canalIngreso], esControl(b) ? '' : ETIQUETA_CANAL_INGRESO[b.canalIngreso]);
    case 'derivada':
      return Date.parse(a.fechaDerivacion) - Date.parse(b.fechaDerivacion);
    case 'plazo':
      return Date.parse(a.sla.venceEn) - Date.parse(b.sla.venceEn);
    case 'estado':
      return texto(esControl(a) ? 'En seguimiento' : ETIQUETA_ESTADO_ATENCION[a.estado], esControl(b) ? 'En seguimiento' : ETIQUETA_ESTADO_ATENCION[b.estado]);
    case 'aCargo':
      return texto(a.tomadaPor ?? '', b.tomadaPor ?? '');
  }
}

/** Compara dos filas por la columna pedida. Los empates se resuelven por código, para que el orden sea estable entre páginas. */
export function compararPorColumna(a: BandejaPsicologiaItemDto, b: BandejaPsicologiaItemDto, orden: OrdenBandeja): number {
  const resultado = comparar(a, b, orden.columna);
  if (resultado !== 0) return orden.direccion === 'asc' ? resultado : -resultado;
  return texto(codigoDe(a), codigoDe(b));
}
