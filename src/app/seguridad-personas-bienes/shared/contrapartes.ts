import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ContrapartePersonaSpyb, ContrapartesSpyb } from '../models/spyb.models';
import { RolPersonaReportada } from '../models/spyb-catalogos';
import { validadoresNombre, validadoresTelefono } from './spyb-validadores';

export type ContraparteControl = 'victima' | 'presuntoAgresor';

/**
 * Qué datos de la contraparte se piden según el rol de la persona atendida (revisión del 4 de dic.):
 * - Víctima → se piden los del presunto agresor.
 * - Presunto agresor / persona señalada → los de la víctima.
 * - Otro interviniente o testigo → ambos.
 */
export function contrapartesPedidas(rol: RolPersonaReportada | string | null | undefined): ContraparteControl[] {
  if (rol === 'VICTIMA') return ['presuntoAgresor'];
  if (rol === 'PRESUNTO_AGRESOR') return ['victima'];
  if (rol === 'OTRO_INTERVINIENTE') return ['victima', 'presuntoAgresor'];
  return [];
}

export const ETIQUETA_CONTRAPARTE: Readonly<Record<ContraparteControl, string>> = {
  victima: 'víctima / persona afectada',
  presuntoAgresor: 'presunto agresor / persona señalada'
};

function grupoContraparte(): FormGroup {
  return new FormGroup({
    encontrada: new FormControl<'SI' | 'NO' | ''>('', { nonNullable: true }),
    capturados: new FormControl<'SI' | 'NO' | ''>('', { nonNullable: true }),
    tipoIdentificacionId: new FormControl<number | null>(null),
    numeroDocumento: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(20), Validators.pattern('^[0-9A-Za-z]*$')] }),
    primerNombre: new FormControl('', { nonNullable: true, validators: validadoresNombre(false) }),
    segundoNombre: new FormControl('', { nonNullable: true, validators: validadoresNombre(false) }),
    primerApellido: new FormControl('', { nonNullable: true, validators: validadoresNombre(false) }),
    segundoApellido: new FormControl('', { nonNullable: true, validators: validadoresNombre(false) }),
    telefono: new FormControl('', { nonNullable: true, validators: validadoresTelefono })
  });
}

/** Grupo con los dos bloques; todo es opcional («solo los datos que sean posibles»). */
export function crearGrupoContrapartes(): FormGroup {
  return new FormGroup({ victima: grupoContraparte(), presuntoAgresor: grupoContraparte() });
}

function aContraparte(valor: Record<string, unknown>): ContrapartePersonaSpyb {
  const encontrada = valor['encontrada'] === 'SI' ? true : valor['encontrada'] === 'NO' ? false : null;
  const capturados = encontrada ? (valor['capturados'] === 'SI' ? true : valor['capturados'] === 'NO' ? false : null) : null;
  const resultado: ContrapartePersonaSpyb = { encontradaEnLugar: encontrada, datosCapturados: capturados };
  if (capturados) {
    const t = (clave: string): string | undefined => {
      const texto = String(valor[clave] ?? '').trim();
      return texto || undefined;
    };
    const partes = ['primerNombre', 'segundoNombre', 'primerApellido', 'segundoApellido'].map((c) => t(c)).filter(Boolean);
    resultado.persona = {
      tipoIdentificacionId: (valor['tipoIdentificacionId'] as number | null) ?? undefined,
      numeroDocumento: t('numeroDocumento'),
      primerNombre: t('primerNombre'),
      segundoNombre: t('segundoNombre'),
      primerApellido: t('primerApellido'),
      segundoApellido: t('segundoApellido'),
      nombreCompleto: partes.join(' '),
      telefono: t('telefono')
    };
  }
  return resultado;
}

/** Valor del grupo → lo que se envía. Solo viajan los bloques que el rol pide y que se contestaron. */
export function construirContrapartes(valor: Record<string, Record<string, unknown>>, rol: string | null | undefined): ContrapartesSpyb | undefined {
  const salida: ContrapartesSpyb = {};
  for (const bloque of contrapartesPedidas(rol)) {
    const contraparte = aContraparte(valor[bloque] ?? {});
    if (contraparte.encontradaEnLugar !== null) salida[bloque] = contraparte;
  }
  return Object.keys(salida).length ? salida : undefined;
}
