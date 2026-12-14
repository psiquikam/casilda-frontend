import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { SpybApiClient } from './spyb-api.client';

/** Quién registró la solicitud: se muestra en la bandeja (revisión del 4 de diciembre). */
export type ActorSolicitudSpyb = 'ANALISTA' | 'CENTRAL' | 'COORDINACION' | 'ADMIN';

export const ETIQUETA_ACTOR_SOLICITUD: Readonly<Record<ActorSolicitudSpyb, string>> = {
  ANALISTA: 'Analista de riesgos',
  CENTRAL: 'Central de monitoreo',
  COORDINACION: 'Coordinación SPyB',
  ADMIN: 'Administración'
};

/** A quién se reparte la solicitud para que la atienda. */
export interface AsignacionSolicitudSpyb {
  nombreCompleto: string;
  cargo: string;
  correo: string;
  celular: string;
  asignadoPor: ActorSolicitudSpyb;
  fecha: string;
}

export interface SolicitudAcompanamientoSpyb {
  id: number;
  codigo: string;
  tipo: 'Directa' | 'Indirecta';
  medio: 'Presencial' | 'Virtual';
  solicitante: string;
  documento: string;
  fechaRegistro: string;
  actor: ActorSolicitudSpyb;
  asignacion: AsignacionSolicitudSpyb | null;
}

export type NuevaSolicitudSpyb = Omit<SolicitudAcompanamientoSpyb, 'id' | 'fechaRegistro' | 'actor' | 'asignacion'>;

/**
 * Solicitudes de acompañamiento registradas desde SPyB (analista **y** Central de monitoreo).
 *
 * Todas llegan a la misma lista: el analista ve las de la Central y la Central las del analista, y cada una
 * dice quién la registró. Con `environment.seguridadPyB.mocks.solicitudes` vive en memoria (demostración);
 * sin él lee `GET /seguridad/solicitudes-acompanamiento` y reparte con `PATCH .../{id}/asignacion`.
 */
@Injectable({ providedIn: 'root' })
export class SpybSolicitudesAcompanamientoStore {
  private readonly auth = inject(AuthService);
  private readonly api = inject(SpybApiClient);
  private contador = 2;
  private readonly _lista = signal<SolicitudAcompanamientoSpyb[]>(environment.seguridadPyB.mocks.solicitudes ? sembrar() : []);

  readonly lista = this._lista.asReadonly();
  readonly sinAsignar = computed(() => this._lista().filter((s) => !s.asignacion).length);

  /** Quién es la persona con sesión, según su rol de SPyB. */
  actorActual(): ActorSolicitudSpyb {
    if (this.auth.isSpbCentral()) return 'CENTRAL';
    if (this.auth.isSpbAnalista()) return 'ANALISTA';
    if (this.auth.isSpbCoordinacion()) return 'COORDINACION';
    return 'ADMIN';
  }

  agregar(nueva: NuevaSolicitudSpyb): SolicitudAcompanamientoSpyb {
    this.contador += 1;
    const solicitud: SolicitudAcompanamientoSpyb = {
      ...nueva,
      id: this.contador,
      fechaRegistro: new Date().toISOString(),
      actor: this.actorActual(),
      asignacion: null
    };
    this._lista.update((l) => [solicitud, ...l]);
    return solicitud;
  }

  get simulado(): boolean {
    return environment.seguridadPyB.mocks.solicitudes;
  }

  /** Lee la lista del servidor; en la demostración no hace nada (la lista ya está en memoria). */
  cargar(): Observable<SolicitudAcompanamientoSpyb[]> {
    if (this.simulado) return of(this._lista());
    return this.api.get<{ items: SolicitudAcompanamientoSpyb[] }>('/solicitudes-acompanamiento', { page: 0, size: 100 }).pipe(
      tap((r) => this._lista.set(r.items)),
      map((r) => r.items)
    );
  }

  asignar(id: number, datos: Omit<AsignacionSolicitudSpyb, 'asignadoPor' | 'fecha'>): Observable<void> {
    if (!this.simulado) {
      return this.api.patch<SolicitudAcompanamientoSpyb>(`/solicitudes-acompanamiento/${id}/asignacion`, datos).pipe(
        tap((actualizada) => this._lista.update((l) => l.map((s) => (s.id === id ? actualizada : s)))),
        // El resultado ya quedó en la lista; quien llama solo necesita saber que terminó.
        map(() => undefined)
      );
    }
    const asignacion: AsignacionSolicitudSpyb = { ...datos, asignadoPor: this.actorActual(), fecha: new Date().toISOString() };
    this._lista.update((l) => l.map((s) => (s.id === id ? { ...s, asignacion } : s)));
    return of(undefined);
  }
}

function sembrar(): SolicitudAcompanamientoSpyb[] {
  const ahora = Date.now();
  return [
    {
      id: 2, codigo: 'SOL-EJEMPLO-B', tipo: 'Directa', medio: 'Virtual', solicitante: 'Persona De Prueba Dos', documento: '1000000002',
      fechaRegistro: new Date(ahora - 3_600_000).toISOString(), actor: 'ANALISTA', asignacion: null
    },
    {
      id: 1, codigo: 'SOL-EJEMPLO-A', tipo: 'Indirecta', medio: 'Presencial', solicitante: 'Persona De Prueba Uno', documento: '1000000001',
      fechaRegistro: new Date(ahora - 7_200_000).toISOString(), actor: 'CENTRAL',
      asignacion: {
        nombreCompleto: 'Vigilante De Prueba', cargo: 'Supervisor de turno', correo: 'vigilante@ejemplo.invalid', celular: '3000000000',
        asignadoPor: 'CENTRAL', fecha: new Date(ahora - 3_000_000).toISOString()
      }
    }
  ];
}
