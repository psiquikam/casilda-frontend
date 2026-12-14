import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SpybApiClient, ParametrosSpyb } from './spyb-api.client';
import {
  CrearRegistroSeguridadRequest,
  RegistroSeguridadResponse
} from '../models/spyb-dtos';
import {
  ConsultaMedidaActivaResponse,
  EvidenciaSpyb,
  RegistroSeguridad
} from '../models/spyb.models';

@Injectable({ providedIn: 'root' })
export class SpybRegistroService {
  private readonly api = inject(SpybApiClient);

  crearRegistro(payload: CrearRegistroSeguridadRequest): Observable<RegistroSeguridadResponse> {
    return this.api.post<RegistroSeguridadResponse>('/registros', payload);
  }

  crearRegistroRestringido(payload: CrearRegistroSeguridadRequest): Observable<RegistroSeguridadResponse> {
    return this.api.post<RegistroSeguridadResponse>('/registros/restringido', payload);
  }

  obtenerRegistro(id: number): Observable<RegistroSeguridad> {
    return this.api.get<RegistroSeguridad>(`/registros/${id}`);
  }

  /** Adjunta archivos (parte repetida `archivos`). Solo quien hizo el registro, mientras esté nuevo o en subsanación. */
  adjuntarEvidencias(id: number, archivos: File[]): Observable<EvidenciaSpyb[]> {
    const cuerpo = new FormData();
    archivos.forEach((archivo) => cuerpo.append('archivos', archivo, archivo.name));
    return this.api.post<EvidenciaSpyb[]>(`/registros/${id}/evidencias`, cuerpo);
  }

  descargarEvidencia(id: number, idEvidencia: number): Observable<Blob> {
    return this.api.getBlob(`/registros/${id}/evidencias/${idEvidencia}`);
  }

  consultarMedidaActiva(documento: string): Observable<ConsultaMedidaActivaResponse> {
    return this.api.get<ConsultaMedidaActivaResponse>(`/consultas/medida-activa/${encodeURIComponent(documento)}`);
  }

  listarRegistros(params?: ParametrosSpyb): Observable<{ items: RegistroSeguridad[]; total: number }> {
    return this.api.get<{ items: RegistroSeguridad[]; total: number }>('/registros', params);
  }
}

