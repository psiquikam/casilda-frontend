import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, tap, throwError } from 'rxjs';
import { AlmaApiClient } from '../../shared/http/alma-api.client';
import { ErrorAlma } from '../../shared/http/alma-error';
import {
  DetalleResolucionRecontactoDto,
  RecontactoDto,
  ResolucionRecontactoRequestDto,
  ResolucionRecontactoRespuestaDto
} from '../../shared/types/alma-psicologia-dto';

/** J-1.7 — `/psicologia/recontactos` (frontera F2, RN-ALMA-06). */
@Injectable({ providedIn: 'root' })
export class RecontactosPsicologiaService {
  private readonly api = inject(AlmaApiClient);
  /**
   * Resoluciones ya consultadas en esta sesión, por `idAtencion`; `null` es «no tiene». La novedad
   * no indica si existe una resolución, así que sin esta memoria habría que preguntarlo en cada
   * recarga (toma, intento, 409). Se consulta una sola vez por novedad.
   */
  private readonly resoluciones = new Map<string, DetalleResolucionRecontactoDto | null>();

  listar(): Observable<RecontactoDto[]> {
    return this.api.get<RecontactoDto[]>('/psicologia/recontactos');
  }

  /** La decisión es exclusiva de Psicología, pide confirmación y queda auditada en el servidor. */
  resolver(idAtencion: string, cuerpo: ResolucionRecontactoRequestDto): Observable<ResolucionRecontactoRespuestaDto> {
    return this.api
      .post<ResolucionRecontactoRespuestaDto>(`/psicologia/recontactos/${idAtencion}/resolucion`, cuerpo)
      .pipe(tap(() => this.olvidarResolucion(idAtencion)));
  }

  /**
   * Decisión ya tomada sobre el recontacto de una novedad, o `null` si no tiene
   * (`404 RESOLUCION_NO_ENCONTRADA`). Cualquier otro error se propaga y no se guarda.
   */
  resolucionDe(idAtencion: string): Observable<DetalleResolucionRecontactoDto | null> {
    if (this.resoluciones.has(idAtencion)) return of(this.resoluciones.get(idAtencion) ?? null);
    return this.api.get<DetalleResolucionRecontactoDto>(`/psicologia/recontactos/${idAtencion}/resolucion`).pipe(
      catchError((e: ErrorAlma) => (e.codigo === 'RESOLUCION_NO_ENCONTRADA' ? of(null) : throwError(() => e))),
      tap((resolucion) => this.resoluciones.set(idAtencion, resolucion))
    );
  }

  /** Descarta lo recordado de una novedad: su recontacto está pendiente o se acaba de resolver. */
  olvidarResolucion(idAtencion: string): void {
    this.resoluciones.delete(idAtencion);
  }
}
