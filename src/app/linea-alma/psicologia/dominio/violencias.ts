import { ItemCatalogo } from '../../shared/types/alma.types';
import { TipologiaViolenciaDto } from '../../shared/types/alma-psicologia-dto';

/**
 * Reglas puras de la tipología de violencias del Formulario Violeta (plan 2026-12-04, §4.2 y §6.2).
 * Las comparten el componente `tipologia-violencias` y el servidor simulado, para que la pantalla y
 * el mock no validen cosas distintas.
 */

/** Subtipo que excluye a los demás de su tipo. */
export const SUBTIPO_NO_APLICA = 'NO_APLICA';
/** Grupo de los subtipos «facilitados por nuevas tecnologías» (Anexo A.4). */
export const GRUPO_NUEVAS_TECNOLOGIAS = 'NUEVAS_TECNOLOGIAS';

/** Lo que captura el componente: la pregunta de entrada y los tipos marcados en «sí». */
export interface ValorTipologia {
  /** `null` = todavía no se respondió. */
  readonly relacionada: boolean | null;
  readonly tipos: readonly TipologiaViolenciaDto[];
}

export const TIPOLOGIA_VACIA: ValorTipologia = { relacionada: null, tipos: [] };

export function tipoMarcado(valor: ValorTipologia, tipo: string): boolean {
  return valor.tipos.some((t) => t.tipo === tipo);
}

export function subtiposDe(valor: ValorTipologia, tipo: string): readonly string[] {
  return valor.tipos.find((t) => t.tipo === tipo)?.subtipos ?? [];
}

/** Responder «no» borra los tipos: lo que no aplica no se guarda ni se envía. */
export function responderEntrada(valor: ValorTipologia, relacionada: boolean): ValorTipologia {
  return relacionada ? { relacionada, tipos: valor.tipos } : { relacionada, tipos: [] };
}

/** Marca o desmarca un tipo. Al desmarcarlo se pierden sus subtipos: no puede quedar un subtipo de un tipo en «no». */
export function alternarTipo(valor: ValorTipologia, tipo: string, marcado: boolean): ValorTipologia {
  if (marcado === tipoMarcado(valor, tipo)) return valor;
  const tipos = marcado ? [...valor.tipos, { tipo, subtipos: [] }] : valor.tipos.filter((t) => t.tipo !== tipo);
  return { ...valor, tipos };
}

/** Marca o desmarca un subtipo de un tipo ya marcado. «No aplica» queda solo; cualquier otro lo quita. */
export function alternarSubtipo(valor: ValorTipologia, tipo: string, subtipo: string, marcado: boolean): ValorTipologia {
  if (!tipoMarcado(valor, tipo)) return valor;
  const tipos = valor.tipos.map((t) => {
    if (t.tipo !== tipo) return t;
    const sinEste = t.subtipos.filter((s) => s !== subtipo);
    if (!marcado) return { ...t, subtipos: sinEste };
    if (subtipo === SUBTIPO_NO_APLICA) return { ...t, subtipos: [SUBTIPO_NO_APLICA] };
    return { ...t, subtipos: [...sinEste.filter((s) => s !== SUBTIPO_NO_APLICA), subtipo] };
  });
  return { ...valor, tipos };
}

/** Subtipos de un tipo, separados en generales y «facilitados por nuevas tecnologías», filtrados por texto. */
export function agruparSubtipos(subtipos: readonly ItemCatalogo[], tipo: string, filtro = ''): { generales: ItemCatalogo[]; tecnologias: ItemCatalogo[] } {
  const sinTildes = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const buscado = sinTildes(filtro.trim());
  const delTipo = subtipos.filter((s) => s.padre === tipo && (!buscado || sinTildes(s.etiqueta).includes(buscado)));
  return {
    generales: delTipo.filter((s) => s.grupo !== GRUPO_NUEVAS_TECNOLOGIAS),
    tecnologias: delTipo.filter((s) => s.grupo === GRUPO_NUEVAS_TECNOLOGIAS)
  };
}

export type ErrorTipologia = 'relacionada' | 'tipos';

/** Qué falta para poder guardar: responder la pregunta de entrada y, con «sí», marcar al menos un tipo. */
export function errorTipologia(valor: ValorTipologia): ErrorTipologia | null {
  if (valor.relacionada === null) return 'relacionada';
  if (valor.relacionada && valor.tipos.length === 0) return 'tipos';
  return null;
}

/**
 * Valida la tipología contra los catálogos (regla del §6.2). Devuelve el mensaje del primer problema o `null`.
 * La usa el servidor simulado; la pantalla no deja llegar a estos casos.
 */
export function validarTipologiaContraCatalogo(
  tipologia: readonly TipologiaViolenciaDto[],
  tipos: readonly ItemCatalogo[],
  subtipos: readonly ItemCatalogo[]
): string | null {
  const vistos = new Set<string>();
  for (const entrada of tipologia) {
    if (!entrada || typeof entrada.tipo !== 'string' || !Array.isArray(entrada.subtipos)) return 'La tipología de violencias no tiene el formato esperado.';
    if (!tipos.some((t) => t.codigo === entrada.tipo)) return 'Hay un tipo de violencia que no existe en el catálogo.';
    if (vistos.has(entrada.tipo)) return 'Hay un tipo de violencia repetido.';
    vistos.add(entrada.tipo);
    if (new Set(entrada.subtipos).size !== entrada.subtipos.length) return 'Hay un subtipo de violencia repetido.';
    if (entrada.subtipos.some((codigo) => !subtipos.some((s) => s.codigo === codigo && s.padre === entrada.tipo))) {
      return 'Hay un subtipo que no pertenece al tipo de violencia marcado.';
    }
    if (entrada.subtipos.includes(SUBTIPO_NO_APLICA) && entrada.subtipos.length > 1) return '«No aplica» no se puede combinar con otros subtipos.';
  }
  return null;
}
