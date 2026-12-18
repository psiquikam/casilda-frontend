import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SpybSolicitudesAcompanamientoStore } from './spyb-solicitudes-acompanamiento.store';
import {
  PersonaSearchDto,
  SolicitudAcompanamientoRequest,
  SolicitudAcompanamientoResponse,
  SolicitudService
} from '../../services/solicitud.service';

/** **[PENDIENTE Backend]** el DTO del servidor aún no declara estos tres campos. */
export interface SolicitudSpybRequest extends Omit<SolicitudAcompanamientoRequest, 'datosRemitente'> {
  /** Quien reporta: `cargoId` ya no se pide (lo reemplaza el vínculo o rol institucional). */
  datosRemitente?: (Omit<NonNullable<SolicitudAcompanamientoRequest['datosRemitente']>, 'cargoId'> & {
    cargoId?: number | null;
    vinculoRolInstitucional: string;
    vinculoRolInstitucionalOtro: string | null;
    relacionesConLaSituacion: string[];
    correo?: string | null;
    telefono?: string | null;
  }) | null;
  /** Marca la solicitud como radicada desde Seguridad cuando quien radica es ADMIN. */
  radicadaDesdeSeguridad?: boolean;
  canalVirtual?: 'CORREO' | 'WHATSAPP' | null;
  contactoVirtualCorreo?: string | null;
  contactoVirtualTelefono?: string | null;
}

const LATENCIA_MS = 300;

/** Documento ficticio que la búsqueda simulada sí encuentra. */
export const DOCUMENTO_SIMULADO = '1000000000';

/**
 * Radicación desde «Registro de solicitud» de SPyB. Con `environment.seguridadPyB.mocks.solicitudes`
 * simula la búsqueda, la creación y las evidencias **sin enviar nada**, mientras Backend no atienda el
 * contrato `docs/contratos/seguridad-personas-bienes/contrato-registro-solicitud-canal-virtual.md`.
 *
 * No usa un interceptor porque la ruta (`/solicitudes/acompanamiento`) es la misma del Equipo de
 * Atención, que sí va al backend real.
 */
@Injectable({ providedIn: 'root' })
export class SpybSolicitudService {
  private readonly solicitudes = inject(SolicitudService);
  private readonly bandeja = inject(SpybSolicitudesAcompanamientoStore);
  private consecutivo = 0;

  get simulado(): boolean {
    return environment.seguridadPyB.mocks.solicitudes;
  }

  buscarPersonaPorDocumento(tipoDocumentoId: number, documento: string): Observable<PersonaSearchDto> {
    if (!this.simulado) return this.solicitudes.buscarPersonaPorDocumento(tipoDocumentoId, documento);

    if (documento !== DOCUMENTO_SIMULADO) {
      return throwError(() => new HttpErrorResponse({
        status: 404,
        error: { message: `No se encontró la persona. En la demostración use el documento ${DOCUMENTO_SIMULADO}.` }
      })).pipe(delay(LATENCIA_MS));
    }
    return of<PersonaSearchDto>({
      tipoDocumentoId,
      numeroDocumento: documento,
      fechaNacimiento: '2000-01-15',
      primerNombre: 'Persona',
      segundoNombre: null,
      primerApellido: 'De Prueba',
      segundoApellido: null,
      correos: [{ tipoId: 1, tipo: 'Personal', correo: 'persona@ejemplo.invalid' }],
      telefonos: [{ tipoId: 1, tipo: 'Celular', telefono: '3000000000' }]
    }).pipe(delay(LATENCIA_MS));
  }

  crearAcompanamiento(request: SolicitudSpybRequest): Observable<SolicitudAcompanamientoResponse> {
    if (!this.simulado) {
      return this.solicitudes.crearAcompanamiento({ ...request, radicadaDesdeSeguridad: true } as unknown as SolicitudAcompanamientoRequest);
    }

    this.consecutivo += 1;
    // La solicitud llega a la bandeja del analista y a la de la Central, con quien la registró.
    const s = request.datosSolicitante;
    const codigo = `SOL-DEMO-${this.consecutivo}`;
    this.bandeja.agregar({
      codigo,
      tipo: request.tipoSolicitudId === 1 ? 'Directa' : 'Indirecta',
      medio: request.medioSolicitudId === 1 ? 'Presencial' : 'Virtual',
      solicitante: [s?.primerNombre, s?.segundoNombre, s?.primerApellido, s?.segundoApellido].filter(Boolean).join(' '),
      documento: s?.numeroDocumento ?? ''
    });
    return of({
      id: this.consecutivo,
      codigo,
      tipoSolicitud: request.tipoSolicitudId === 1 ? 'Directa' : 'Indirecta',
      estado: 'Sin asignar',
      fechaCreacion: new Date().toISOString()
    } as SolicitudAcompanamientoResponse).pipe(delay(LATENCIA_MS));
  }

  subirEvidencias(id: number, archivos: File[]): Observable<unknown[]> {
    if (!this.simulado) return this.solicitudes.subirEvidencias(id, archivos);
    return of(archivos.map((archivo) => ({ nombre: archivo.name }))).pipe(delay(LATENCIA_MS));
  }
}
