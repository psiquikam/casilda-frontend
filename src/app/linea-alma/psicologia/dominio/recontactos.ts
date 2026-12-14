import { CasoRecontactoDto, EstadoTrasContencion, ResolucionRecontactoRequestDto } from '../../shared/types/alma-psicologia-dto';
import { DecisionRecontacto } from '../../shared/types/alma.types';

/**
 * Reglas puras de la resolución de un recontacto (J-1.7, `RN-ALMA-06`), las mismas que valida el
 * servidor (`RecontactoPsicologiaService.resolver`):
 *
 * - `estadoAtencion` es obligatorio en la contención puntual y no se admite en las otras decisiones.
 * - Vincular una atención a un caso **cerrado** lo reabre: exige `reabrirCaso: true`. Con un caso
 *   activo, o con caso nuevo, enviarlo es un `400`.
 * - La contención puntual sobre un caso cerrado no lo reabre.
 */

/** La decisión necesita que la profesional indique cómo queda la atención nueva. */
export function pideEstadoAtencion(decision: DecisionRecontacto | ''): boolean {
  return decision === 'CONTENCION_PUNTUAL';
}

/** La decisión reabre el caso elegido: hay que confirmarlo de forma explícita. */
export function pideReapertura(decision: DecisionRecontacto | '', caso: Pick<CasoRecontactoDto, 'estado'> | null): boolean {
  return decision === 'VINCULAR_A_CASO' && caso?.estado === 'CERRADO';
}

export interface DatosResolucion {
  readonly version: number;
  readonly decision: DecisionRecontacto;
  /** Caso elegido; no aplica en `CASO_NUEVO`. */
  readonly caso: Pick<CasoRecontactoDto, 'numeroCaso' | 'estado'> | null;
  readonly nota: string;
  /** Solo se lee en la contención puntual. */
  readonly estadoAtencion: EstadoTrasContencion | '';
  /** La profesional confirmó en pantalla que el caso cerrado se reabre. */
  readonly reaperturaConfirmada: boolean;
}

/**
 * Cuerpo de `POST /psicologia/recontactos/{id}/resolucion`. Cada campo condicional viaja solo cuando
 * la decisión lo pide; devuelve `null` si falta un dato que el servidor rechazaría.
 */
export function construirResolucion(datos: DatosResolucion): ResolucionRecontactoRequestDto | null {
  const { version, decision, nota } = datos;
  if (decision === 'CASO_NUEVO') return { version, decision, numeroCaso: null, nota };
  if (!datos.caso) return null;
  const base = { version, decision, numeroCaso: datos.caso.numeroCaso, nota };
  if (pideEstadoAtencion(decision)) {
    return datos.estadoAtencion ? { ...base, estadoAtencion: datos.estadoAtencion } : null;
  }
  if (pideReapertura(decision, datos.caso)) {
    return datos.reaperturaConfirmada ? { ...base, reabrirCaso: true } : null;
  }
  return base;
}
