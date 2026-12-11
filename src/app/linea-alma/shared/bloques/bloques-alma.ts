import { environment } from '../../../../environments/environment';

/**
 * Bloques del Formulario Violeta que se construyen por fases en Psicología (plan
 * `docs/contratos/linea-alma/plan-formulario-violeta-pendientes-psicologia-2026-12-04.md`, §4.3).
 *
 * Cada bloque tiene su bandera en `environment.lineaAlma.bloques`. Con la bandera apagada el bloque
 * no se ve y sus campos no viajan: el backend valida con lista cerrada y responde `400` a un campo
 * desconocido, así que ningún bloque se enciende en producción antes de que el servidor lo admita.
 */
export type BloqueAlma = keyof typeof environment.lineaAlma.bloques;

export type BloquesAlma = Readonly<Record<BloqueAlma, boolean>>;

export const BLOQUES_ALMA: BloquesAlma = environment.lineaAlma.bloques;

export function bloqueActivo(bloque: BloqueAlma): boolean {
  return BLOQUES_ALMA[bloque] === true;
}

/** Claves de `persona` que solo existen con `caracterizacionAmpliada` (contrato §6.1 del plan). */
export const PERSONA_AMPLIADA = [
  'telefonoAdicional',
  'departamento',
  'municipio',
  'direccion',
  'barrio',
  'sexo',
  'orientacionSexual',
  'estadoCivil',
  'escolaridad',
  'regimenSalud',
  'eps',
  'sede',
  'unidadAcademica',
  'programa',
  'discapacidades',
  'discapacidadOtra'
] as const;

/** Claves de `persona` que ya existían detrás de `extensiones` y que el bloque ampliado también habilita. */
export const PERSONA_EXTENSIONES = ['fechaNacimiento', 'identidadGenero', 'vinculoUniversidad'] as const;

/** Claves de primer nivel del primer contacto que aporta cada bloque. */
export const CAMPOS_PRIMER_CONTACTO_POR_BLOQUE: Readonly<Record<'violencias' | 'evaluacion', readonly string[]>> = {
  violencias: ['relacionadaConViolencias', 'tipologiaViolencias', 'contextoHechos'],
  evaluacion: ['evaluacion']
};

/**
 * Claves de primer nivel que aportan los ajustes post-revisión (2026-12). `perfilOrigen` de las
 * remisiones lo habilita cualquiera de las dos banderas y se trata aparte en el interceptor.
 */
export const CAMPOS_AJUSTES_POR_BLOQUE: Readonly<Record<'contactoEfectivo' | 'controlesVioleta', readonly string[]>> = {
  contactoEfectivo: ['inicioAtencion', 'fechaConcertada'],
  controlesVioleta: ['numeroControl', 'registro']
};

/** Claves de `presuntoAgresor` que aporta el bloque de violencias. */
export const AGRESOR_VIOLENCIAS = ['vinculoOtro', 'vinculoUdea'] as const;

/** Todos los bloques apagados: el contrato de siempre. Es lo que rige en producción hasta que el backend los admita. */
export const SIN_BLOQUES: BloquesAlma = Object.fromEntries(Object.keys(environment.lineaAlma.bloques).map((bloque) => [bloque, false])) as BloquesAlma;

/** Solo los cuatro bloques del Formulario Violeta original (2026-12-04), sin los ajustes post-revisión. */
export const BLOQUES_FORMULARIO_VIOLETA: BloquesAlma = {
  ...SIN_BLOQUES,
  caracterizacionAmpliada: true,
  violencias: true,
  evaluacion: true,
  remisionEspecialistas: true
};

/** Todos los bloques encendidos (desarrollo y demostración). */
export const TODOS_LOS_BLOQUES: BloquesAlma = Object.fromEntries(Object.keys(environment.lineaAlma.bloques).map((bloque) => [bloque, true])) as BloquesAlma;
