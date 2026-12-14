import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AlmaApiClient } from '../../shared/http/alma-api.client';
import { PersonaAtencionDto } from '../../shared/types/alma-dto';
import {
  IntentoContactoCrearDto,
  NovedadPsicologiaDto,
  PrimerContactoRequestDto,
  PrimerContactoRespuestaDto,
  ReservaCasoDto
} from '../../shared/types/alma-psicologia-dto';
import { ResumenIntentos, maximoIntentosContacto, resumenIntentos } from '../dominio/protocolo-intentos';

/** Novedad lista para la vista: el DTO más lo que las pantallas preguntan a cada rato. */
export type NovedadPsicologia = NovedadPsicologiaDto & {
  readonly nombreCompleto: string;
  /** Sigue en la cola: admite tomar, intentos y primer contacto. */
  readonly pendiente: boolean;
  readonly intentosResumen: ResumenIntentos;
  /** Cerrada por «No contacto» tras agotar el protocolo. */
  readonly cerradaPorNoContacto: boolean;
};

export function aNovedad(dto: NovedadPsicologiaDto): NovedadPsicologia {
  return {
    ...dto,
    nombreCompleto: [dto.persona.nombres, dto.persona.apellidos].filter(Boolean).join(' ') || 'Sin nombre registrado',
    pendiente: dto.estado === 'PENDIENTE_PSICOLOGIA',
    // El tope lo fija el servidor; sin el dato rige el del front (los dos valen 5).
    intentosResumen: resumenIntentos(dto.intentos, dto.maximoIntentos ?? maximoIntentosContacto()),
    // El motivo «No contacto» también existe para cerrar un caso: si el cierre trae `numeroCaso`, lo heredó del caso.
    cerradaPorNoContacto: dto.estado === 'CERRADO' && dto.cierre?.motivo === 'NO_CONTACTO' && !dto.cierre.numeroCaso
  };
}

/** J-1.2, J-1.3 y J-1.4 — `/psicologia/novedades/{idAtencion}` y acciones de la bandeja. */
@Injectable({ providedIn: 'root' })
export class NovedadesPsicologiaService {
  private readonly api = inject(AlmaApiClient);

  obtener(idAtencion: string): Observable<NovedadPsicologia> {
    return this.api.get<NovedadPsicologiaDto>(`/psicologia/novedades/${idAtencion}`).pipe(map(aNovedad));
  }

  /** `POST /bandeja/psicologia/{id}/tomar` con la `version` leída; 409 `NOVEDAD_YA_TOMADA` si otra profesional se adelantó. */
  tomar(idAtencion: string, version: number): Observable<NovedadPsicologia> {
    return this.api.post<NovedadPsicologiaDto>(`/bandeja/psicologia/${idAtencion}/tomar`, { version }).pipe(map(aNovedad));
  }

  liberar(idAtencion: string, version: number): Observable<NovedadPsicologia> {
    return this.api.post<NovedadPsicologiaDto>(`/bandeja/psicologia/${idAtencion}/liberar`, { version }).pipe(map(aNovedad));
  }

  /** Registra un intento. Devuelve la novedad completa: con el último del protocolo sin éxito el servidor la cierra por «No contacto». */
  registrarIntento(idAtencion: string, cuerpo: IntentoContactoCrearDto): Observable<NovedadPsicologia> {
    return this.api.post<NovedadPsicologiaDto>(`/psicologia/novedades/${idAtencion}/intentos`, cuerpo).pipe(map(aNovedad));
  }

  /**
   * `PATCH /psicologia/novedades/{id}/persona`: completa o corrige los datos de la persona. El servidor
   * ignora nombres, apellidos y documento: identifican a la persona y no se editan aquí.
   */
  actualizarPersona(idAtencion: string, version: number, persona: Partial<PersonaAtencionDto>): Observable<NovedadPsicologia> {
    return this.api.patch<NovedadPsicologiaDto>(`/psicologia/novedades/${idAtencion}/persona`, { version, persona }).pipe(map(aNovedad));
  }

  /** La atención concertada comienza: habilita el primer contacto y las derivaciones (bandera `contactoEfectivo`). */
  iniciarAtencion(idAtencion: string, version: number): Observable<NovedadPsicologia> {
    return this.api.post<NovedadPsicologiaDto>(`/psicologia/novedades/${idAtencion}/iniciar-atencion`, { version }).pipe(map(aNovedad));
  }

  /** Reserva el código del caso al documentar violencias (bandera `reservaCaso`). Repetirla devuelve el mismo código. */
  reservarCaso(idAtencion: string): Observable<ReservaCasoDto> {
    return this.api.post<ReservaCasoDto>(`/psicologia/novedades/${idAtencion}/reserva-caso`, {});
  }

  /** Primer contacto efectivo: consolida el caso y devuelve el `CAS-…` (RF-ALMA-PSI-003). */
  registrarPrimerContacto(idAtencion: string, cuerpo: PrimerContactoRequestDto): Observable<PrimerContactoRespuestaDto> {
    return this.api.post<PrimerContactoRespuestaDto>(`/psicologia/novedades/${idAtencion}/primer-contacto`, cuerpo);
  }
}
