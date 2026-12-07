import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SpybApiClient } from './spyb-api.client';
import {
  ConteosBandejaAnalista,
  IndicadoresSpyb,
  RegistroSeguridad
} from '../models/spyb.models';
import {
  CrearCasoDesdeRegistroRequest,
  SugerenciaCasoDto,
  VincularCasoRequest
} from '../models/spyb-dtos';

@Injectable({ providedIn: 'root' })
export class SpybAnalistaService {
  private readonly api = inject(SpybApiClient);

  obtenerConteos(): Observable<ConteosBandejaAnalista> {
    return this.api.get<ConteosBandejaAnalista>('/analista/conteos');
  }

  obtenerBandeja(pestana: string, page = 0, size = 10): Observable<{ items: RegistroSeguridad[]; total: number }> {
    return this.api.get<{ items: RegistroSeguridad[]; total: number }>('/analista/bandeja', { pestana, page, size });
  }

  obtenerSugerenciasCasos(numeroDocumento: string): Observable<SugerenciaCasoDto[]> {
    return this.api.get<SugerenciaCasoDto[]>('/casos/sugerencias-vinculacion', { numeroDocumento });
  }

  vincularCaso(idRegistro: number, idCaso: number, criterioJustificacion: string): Observable<RegistroSeguridad> {
    const payload: VincularCasoRequest = { idCaso, criterioJustificacion };
    return this.api.post<RegistroSeguridad>(`/registros/${idRegistro}/vincular-caso`, payload);
  }

  declararIndependiente(idRegistro: number, motivo: string): Observable<RegistroSeguridad> {
    return this.api.post<RegistroSeguridad>(`/registros/${idRegistro}/declarar-independiente`, { motivo });
  }

  solicitarSubsanacion(idRegistro: number, motivoSubsanacion: string): Observable<RegistroSeguridad> {
    return this.api.post<RegistroSeguridad>(`/registros/${idRegistro}/solicitar-subsanacion`, { motivoSubsanacion });
  }

  /** Agrega una observación del analista; las anteriores se conservan. */
  agregarObservacion(idRegistro: number, texto: string, origen: 'ANALISTA' | 'CENTRAL' = 'ANALISTA'): Observable<RegistroSeguridad> {
    return this.api.post<RegistroSeguridad>(`/registros/${idRegistro}/observaciones`, { texto, origen });
  }

  /** El analista clasifica el reporte (¿violencia basada en género?, categorías) y se crea el caso. */
  crearCaso(idRegistro: number, clasificacion: CrearCasoDesdeRegistroRequest): Observable<RegistroSeguridad> {
    return this.api.post<RegistroSeguridad>(`/registros/${idRegistro}/crear-caso`, clasificacion);
  }

  obtenerIndicadores(): Observable<IndicadoresSpyb> {
    return this.api.get<IndicadoresSpyb>('/indicadores/resumen');
  }
}

