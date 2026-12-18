import { HttpErrorResponse } from '@angular/common/http';

/**
 * Motivo por el que el servidor rechazó la petición (validación o permiso), para mostrarlo tal cual.
 * Ante fallos de red o del servidor (5xx) devuelve solo el texto de respaldo.
 */
export function mensajeDelServidor(error: unknown, respaldo: string): string {
  if (!(error instanceof HttpErrorResponse) || error.status < 400 || error.status >= 500) return respaldo;
  const cuerpo = error.error as { validationErrors?: Record<string, string>; mensaje?: string; message?: string } | null;
  const detalle = Object.values(cuerpo?.validationErrors ?? {}).join(' ') || cuerpo?.mensaje || cuerpo?.message;
  return detalle ? `${respaldo} ${detalle}` : respaldo;
}
