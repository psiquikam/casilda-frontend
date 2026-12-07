import { CasoDto, RegistroControlDto, ValoracionRiesgoDto } from '../../shared/types/alma-psicologia-dto';

/**
 * Reglas puras de los controles de seguimiento con Formulario Violeta (ajustes post-revisión, punto 7).
 *
 * Cada control abre el formulario **precargado con lo último registrado** y guarda su propia foto:
 * editar un control nunca cambia el registro del primer contacto ni el de los controles anteriores.
 */

/** Punto de partida de un control: igual al registro, pero la valoración puede faltar en casos antiguos. */
export type RegistroBaseControl = Omit<RegistroControlDto, 'valoracionRiesgo'> & { valoracionRiesgo: ValoracionRiesgoDto | null };

/**
 * Número del control que se va a registrar. El primer contacto efectivo es el control 1, así que el
 * primer seguimiento es el control 2.
 */
export function numeroControlSiguiente(caso: Pick<CasoDto, 'numeroSeguimientos'>): number {
  return caso.numeroSeguimientos + 2;
}

/** Número de control de un seguimiento ya registrado (el primer contacto es el 1). */
export function numeroControlDe(numeroSeguimiento: number): number {
  return numeroSeguimiento + 1;
}

/**
 * Registro del que parte el próximo control: el del último control que guardó uno; si ninguno lo
 * tiene, el del primer contacto; y en casos anteriores al Formulario Violeta, lo que el expediente
 * conserva (persona, valoración, componentes y presunto ofensor).
 */
export function registroBaseParaControl(caso: CasoDto): RegistroBaseControl {
  const conRegistro = [...caso.seguimientos].sort((a, b) => b.numeroSeguimiento - a.numeroSeguimiento).find((s) => !!s.registro);
  if (conRegistro?.registro) return conRegistro.registro;

  const primero = caso.primerContacto;
  if (primero) {
    return {
      persona: primero.persona,
      valoracionRiesgo: primero.valoracionRiesgo,
      dimensiones: primero.dimensiones,
      presuntoAgresor: primero.presuntoAgresor,
      ...(typeof primero.relacionadaConViolencias === 'boolean'
        ? { relacionadaConViolencias: primero.relacionadaConViolencias, tipologiaViolencias: primero.tipologiaViolencias ?? [], contextoHechos: primero.contextoHechos ?? null }
        : {}),
      ...(primero.evaluacion !== undefined ? { evaluacion: primero.evaluacion } : {})
    };
  }
  return {
    persona: caso.persona,
    valoracionRiesgo: caso.valoracionRiesgo,
    dimensiones: caso.dimensiones,
    presuntoAgresor: caso.presuntoAgresor
  };
}
