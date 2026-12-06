import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../services/auth.service';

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
 * dice quién la registró. **Hoy vive en memoria** (demostración): el backend no tiene endpoint para
 * listarlas ni para repartirlas (ver `docs/contratos/seguridad-personas-bienes/pedidos-backend-revision-2026-12-04.md`).
 */
@Injectable({ providedIn: 'root' })
export class SpybSolicitudesAcompanamientoStore {
  private readonly auth = inject(AuthService);
  private contador = 2;
  private readonly _lista = signal<SolicitudAcompanamientoSpyb[]>(sembrar());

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

  asignar(id: number, datos: Omit<AsignacionSolicitudSpyb, 'asignadoPor' | 'fecha'>): void {
    const asignacion: AsignacionSolicitudSpyb = { ...datos, asignadoPor: this.actorActual(), fecha: new Date().toISOString() };
    this._lista.update((l) => l.map((s) => (s.id === id ? { ...s, asignacion } : s)));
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
